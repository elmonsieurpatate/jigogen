<?php
declare(strict_types=1);

// Socle commun à tous les points d'entrée de l'API.

require_once __DIR__ . '/migrations.php';

ini_set('display_errors', '0');
set_exception_handler(function (Throwable $e): void {
    error_log((string) $e);
    respond(500, ['error' => 'server_error']);
});

function respond(int $status, array $data = []): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode((object) $data);
    exit;
}

/** Dossier privé : "genea-private", à côté de public_html. Jamais déployé. */
function privateDir(): string
{
    $fromEnv = getenv('GENEA_PRIVATE');   // pour les tests en local
    if ($fromEnv !== false) {
        return $fromEnv;
    }
    for ($dir = __DIR__; $dir !== dirname($dir); $dir = dirname($dir)) {
        if (basename($dir) === 'public_html') {
            return dirname($dir) . '/genea-private';
        }
    }
    // ailleurs que chez Hostinger : à côté de la racine web, jamais dedans
    $racine = rtrim((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''), '/');
    if ($racine !== '') {
        return dirname($racine) . '/genea-private';
    }
    throw new RuntimeException('dossier privé introuvable');
}

function config(): array
{
    static $config = null;
    return $config ??= require privateDir() . '/config.php';
}

function isAdmin(string $email): bool
{
    $admin = strtolower(trim((string) (config()['admin_email'] ?? '')));
    return $admin !== '' && $admin === strtolower($email);
}

/** Seul un compte validé agit ; l'administrateur ne peut pas s'enfermer dehors. */
function compteActif(array $compte): bool
{
    return $compte['status'] === 'active' || isAdmin($compte['email']);
}

/** Le mot d'accès changé depuis l'admin est dans un fichier privé ; tant qu'il
 *  n'existe pas, c'est celui de config.php qui vaut. */
function accessCodeFile(): string
{
    return privateDir() . '/access_code.txt';
}

function accessCode(): string
{
    $file = accessCodeFile();
    return trim(is_file($file)
        ? (string) file_get_contents($file)
        : (string) (config()['access_code'] ?? ''));
}

/** Ce visiteur a-t-il donné le mot d'accès ? Changer le mot referme la porte. */
function aLeMot(): bool
{
    startSession();
    $code = accessCode();
    return $code !== '' && hash_equals(hash('sha256', $code), (string) ($_SESSION['acces'] ?? ''));
}

function backupDir(int $userId): string
{
    return privateDir() . '/backups/' . $userId;
}

function mediaDir(): string
{
    return privateDir() . '/media';
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $config = config();
        $pdo = new PDO($config['db_dsn'], $config['db_user'], $config['db_password'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        migrer($pdo);
    }
    return $pdo;
}

/** Session de 30 jours, fichiers rangés chez nous : sur un mutualisé, le
 *  dossier par défaut est purgé au bout de quelques minutes. */
function startSession(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $lifetime = 30 * 24 * 3600;
    $dir = privateDir() . '/sessions';
    if (!is_dir($dir)) {
        mkdir($dir, 0700, true);
    }
    session_save_path($dir);
    ini_set('session.gc_maxlifetime', (string) $lifetime);
    ini_set('session.gc_probability', '1');
    ini_set('session.gc_divisor', '100');
    ini_set('session.use_strict_mode', '1');
    session_name('genea');
    session_set_cookie_params([
        'lifetime' => $lifetime,
        // limité au dossier de l'appli : /sous-dossier/api/x.php -> /sous-dossier/
        // l'adresse demandée, pas le chemin du script : la racine du site est
        // réécrite vers le sous-dossier de l'appli.
        'path'     => rtrim(dirname((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), 2), '/') . '/',
        'secure'   => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

/** En tête de toute écriture. L'en-tête maison bloque le CSRF : un autre site
 *  ne peut pas l'ajouter sans autorisation CORS, et on n'en donne aucune. */
function exigerMarque(): void
{
    if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'genea') {
        respond(403, ['error' => 'forbidden', 'message' => 'En-tête « X-Requested-With: genea » manquant.']);
    }
}

/** Le corps JSON d'un POST. */
function postBody(): array
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        respond(405, ['error' => 'method_not_allowed']);
    }
    exigerMarque();
    $body = json_decode((string) file_get_contents('php://input'), true);
    return is_array($body) ? $body : [];
}

/** Une valeur texte du corps JSON ; tout autre type vaut ''. */
function field(array $body, string $name): string
{
    return is_string($body[$name] ?? null) ? $body[$name] : '';
}

/** Au plus $max appels par IP et par heure pour cette action. */
function throttle(string $action, int $max): void
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    db()->exec('DELETE FROM attempts WHERE created_at < NOW() - INTERVAL 1 HOUR');
    $count = db()->prepare('SELECT COUNT(*) FROM attempts WHERE ip = ? AND action = ?');
    $count->execute([$ip, $action]);
    if ((int) $count->fetchColumn() >= $max) {
        respond(429, ['error' => 'too_many_attempts']);
    }
    db()->prepare('INSERT INTO attempts (ip, action) VALUES (?, ?)')->execute([$ip, $action]);
}

function logIn(int $userId): void
{
    startSession();
    session_regenerate_id(true);
    $_SESSION['user_id'] = $userId;
}

function logOut(): void
{
    startSession();
    $_SESSION = [];
    $p = session_get_cookie_params();
    unset($p['lifetime']);
    setcookie(session_name(), '', ['expires' => 1] + $p);
    session_destroy();
}

/** L'utilisateur connecté, ou null. Un compte supprimé ou suspendu est
 *  déconnecté ici, dès sa requête suivante. */
function currentUser(): ?array
{
    startSession();
    if (isset($_SESSION['user_id'])) {
        $q = db()->prepare('SELECT id, email, password_hash, status FROM users WHERE id = ?');
        $q->execute([$_SESSION['user_id']]);
        if (($user = $q->fetch()) && compteActif($user)) {
            return $user;
        }
        logOut();
    }
    return null;
}

/** L'utilisateur connecté, ou réponse 401. */
function requireUser(): array
{
    $user = currentUser() ?? respond(401, ['error' => 'not_logged_in']);
    $attendu = $_SERVER['HTTP_X_GENEA_USER'] ?? null;
    if ($_SERVER['REQUEST_METHOD'] === 'POST' && $attendu !== null && $attendu !== (string)$user['id']) {
        respond(401,['error'=>'not_logged_in','message'=>'Le compte a changé : rechargez la page.']);
    }
    return $user;
}
