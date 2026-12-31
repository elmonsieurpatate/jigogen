<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// Première installation. GET : où en est-on. POST : écrit la configuration,
// crée les tables et le compte administrateur. Sans effet une fois installé.

$config = privateDir() . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    $manque = array_values(array_filter(['pdo_mysql', 'mbstring', 'fileinfo', 'zip','dom'], fn($e) => !extension_loaded($e)));
    if (PHP_VERSION_ID < 80100) {
        $manque[] = 'PHP 8.1 ou plus';
    }
    respond(200, ['installe' => is_file($config), 'manque' => $manque]);
}

$body = postBody();
if (is_file($config)) {
    respond(409, ['error' => 'installed', 'message' => 'Déjà installé.']);
}
// Préparer un jeton secret depuis l'hébergement, jamais dans le dépôt public.
$jeton=getenv('GENEA_INSTALL_TOKEN');
$fichierJeton=privateDir().'/install-token.txt';
if(($jeton===false||$jeton==='') && is_file($fichierJeton))$jeton=trim((string)file_get_contents($fichierJeton));
if(!is_string($jeton)||strlen($jeton)<16||!hash_equals($jeton,field($body,'install_token')))respond(403,['error'=>'forbidden','message'=>'Jeton d’installation requis (16 caractères au moins). Voir INSTALL.md.']);
$refus = fn(string $message) => respond(422, ['error' => 'refused', 'message' => $message]);
$email = strtolower(trim(field($body, 'admin_email')));
$passe = field($body, 'admin_password');
$mot = trim(field($body, 'access_code'));
$hote = trim(field($body, 'db_host')) ?: 'localhost';
$base = trim(field($body, 'db_name'));
if (!preg_match('~^[A-Za-z0-9._-]+$~', $hote) || !preg_match('~^[A-Za-z0-9_$-]+$~', $base)) {
    $refus('Serveur ou nom de base invalide.');
}
if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $refus('Adresse e-mail invalide.');
}
if (mb_strlen($passe) < 10 || strlen($passe) > 72) {
    $refus('Mot de passe : 10 caractères au moins.');
}
if (mb_strlen($mot) < 6 || mb_strlen($mot) > 100) {
    $refus('Mot d’accès : 6 caractères au moins.');
}

$valeurs = [
    'db_dsn' => "mysql:host=$hote;dbname=$base;charset=utf8mb4",
    'db_user' => field($body, 'db_user'),
    'db_password' => field($body, 'db_password'),
    'access_code' => $mot,
    'admin_email' => $email,
];
try {
    $pdo = new PDO($valeurs['db_dsn'], $valeurs['db_user'], $valeurs['db_password'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
} catch (PDOException) {
    $refus('Connexion à la base impossible : vérifiez serveur, nom, utilisateur et mot de passe.');
}
if ($pdo->query("SHOW TABLES LIKE 'users'")->fetch()) {
    $refus('Cette base contient déjà des tables. Choisissez une base vide.');
}
$dossier = privateDir();
if (!is_dir($dossier) && !@mkdir($dossier, 0700, true)) {
    $refus('Impossible de créer le dossier privé : vérifiez ses permissions.');
}
// Recontrôle sous verrou : deux installations ne doivent pas initialiser deux bases.
$lock=fopen($dossier.'/installation.lock','c');
if(!$lock||!flock($lock,LOCK_EX))throw new RuntimeException('verrou installation inaccessible');
if(is_file($config))respond(409,['error'=>'installed']);
if($pdo->query("SHOW TABLES LIKE 'users'")->fetch())$refus('La base contient déjà des tables.');
$sql = preg_replace('~^--.*$~m', '', (string) file_get_contents(__DIR__ . '/../db/schema.sql'));
foreach (array_filter(array_map('trim', explode(';', $sql))) as $requete) {
    $pdo->exec($requete);
}
$pdo->prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')->execute([$email, password_hash($passe, PASSWORD_DEFAULT)]);
// « x » : n'écrase jamais une configuration posée entre-temps
$f = @fopen($config, 'x') ?: $refus('Écriture de la configuration impossible.');
fwrite($f, "<?php\nreturn " . var_export($valeurs, true) . ";\n");
fclose($f);
chmod($config, 0600);
@unlink($fichierJeton);
respond(201);
