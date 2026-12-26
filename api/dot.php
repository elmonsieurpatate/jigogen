<?php
declare(strict_types=1);
require __DIR__ . '/dot_lib.php';
require __DIR__ . '/dot_ops.php';

// L'API de l'assistant. Mode d'emploi : README_DOT.md.
//   GET  ?action=personnes&q=   |  fiche&id=  |  sources  |  export  |  media&p=  |  historique
//   POST {"action":"connexion", "identifiant", "mot_de_passe"}  |  {"action":"deconnexion"}
//   POST {"operations":[...], "verifier":true|false}
//   POST multipart : file, cible, titre, description

const MAX_GEDCOM = 10 * 1024 * 1024;
const MAX_FICHIER = 10 * 1024 * 1024;
const MAX_PAR_ARBRE = 500 * 1024 * 1024;
const TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif', 'application/pdf' => 'pdf'];
const COPIES_GARDEES = 20;
const JOURNAL_GARDE = 100;

$methode = $_SERVER['REQUEST_METHOD'];
$multipart = isset($_FILES['file']);
$corps = $methode === 'POST' && !$multipart ? (json_decode((string) file_get_contents('php://input'), true) ?: []) : [];
// sans clé, c'est le cookie qui authentifie : l'en-tête maison bloque le CSRF
if ($methode === 'POST' && dotCle() === '' && ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'genea') {
    respond(403, ['error' => 'forbidden', 'message' => 'En-tête « X-Requested-With: genea » manquant.']);
}
dotTables();

if (($corps['action'] ?? '') === 'connexion') {
    throttle('dot-connexion', 10);
    $q = db()->prepare('SELECT * FROM assistants WHERE login = ? AND enabled = 1');
    $q->execute([field($corps, 'identifiant')]);
    $a = $q->fetch();
    if (!$a || !password_verify(field($corps, 'mot_de_passe'), $a['password_hash'])) {
        respond(401, ['error' => 'bad_credentials', 'message' => 'Identifiant ou mot de passe incorrect.']);
    }
    startSession();
    session_regenerate_id(true);
    $_SESSION = ['dot' => (int) $a['owner_id'], 'dot_empreinte' => hash('sha256', $a['password_hash'])];
    respond(200);
}
if (($corps['action'] ?? '') === 'deconnexion') {
    logOut();
    respond(200);
}

$dot = requireAssistant();
$q = db()->prepare('SELECT id, gedcom, version FROM trees WHERE user_id = ?');
$q->execute([$dot['owner_id']]);
$arbre = $q->fetch() ?: respond(409, ['error' => 'no_tree', 'message' => 'Aucun arbre enregistré.']);

if ($methode !== 'POST') {
    lire($arbre);
}
if ($multipart) {
    deposer($dot, $arbre);
}
if (!isset($corps['operations']) || !is_array($corps['operations'])) {
    respond(422, ['error' => 'no_operations', 'message' => 'Il manque « operations ».']);
}
ecrire($dot, $corps['operations'], !empty($corps['verifier']), json_encode($corps['operations'], JSON_UNESCAPED_UNICODE));

// ── Lecture ──────────────────────────────────────────────────────────────

function resume(Operations $o, string $id): array
{
    return ['id' => $id] + array_filter($o->champs($id), fn($v) => $v !== '');
}

function liens(Gedcom $g, string $id, string $tag): array
{
    $l = $g->lignes($id);
    return array_map(fn($b) => Gedcom::valeur($l[$b[0]]), Gedcom::blocs($l, 1, $tag));
}

function lire(array $arbre): never
{
    $g = new Gedcom($arbre['gedcom']);
    $o = new Operations($g);
    switch ($_GET['action'] ?? '') {
        case 'personnes':
            $sans = fn(string $s) => mb_strtolower(function_exists('transliterator_transliterate')
                ? transliterator_transliterate('Any-Latin; Latin-ASCII', $s) : $s);
            $mots = preg_split('~\s+~', $sans((string) ($_GET['q'] ?? '')), -1, PREG_SPLIT_NO_EMPTY);
            $liste = [];
            foreach ($g->ids('INDI') as $id) {
                $p = resume($o, $id);
                $foin = $sans(implode(' ', $p));
                if (array_filter($mots, fn($m) => !str_contains($foin, $m)) === []) {
                    $liste[] = $p;
                }
            }
            respond(200, ['total' => count($liste), 'personnes' => $liste]);

        case 'fiche':
            $id = (string) ($_GET['id'] ?? '');
            if (!preg_match('~^@[^@]+@$~', $id) || !$g->existe($id)) {
                respond(404, ['error' => 'not_found', 'message' => 'Identifiant inconnu.']);
            }
            $fiche = ['id' => $id, 'lignes' => $g->lignes($id)];
            if ($g->existe($id, 'INDI')) {
                $fiche['champs'] = $o->champs($id);
                foreach (['FAMC' => 'familles_parents', 'FAMS' => 'familles_couple'] as $tag => $cle) {
                    $fiche[$cle] = array_map(fn($f) => [
                        'id' => $f,
                        'mari' => array_map(fn($p) => resume($o, $p), liens($g, $f, 'HUSB'))[0] ?? null,
                        'femme' => array_map(fn($p) => resume($o, $p), liens($g, $f, 'WIFE'))[0] ?? null,
                        'enfants' => array_map(fn($p) => resume($o, $p), liens($g, $f, 'CHIL')),
                        'lignes' => $g->lignes($f),
                    ], liens($g, $id, $tag));
                }
            }
            $refs = [];
            preg_match_all('~^\d (?:SOUR|OBJE) (@[^@]+@)$~m', implode("\n", $g->lignes($id)), $m);
            foreach (array_unique($m[1]) as $ref) {
                $refs[$ref] = $g->lignes($ref);
            }
            $fiche['references'] = (object) $refs;
            respond(200, $fiche);

        case 'sources':
            respond(200, ['sources' => array_map(fn($s) => ['id' => $s, 'lignes' => $g->lignes($s)], $g->ids('SOUR'))]);

        case 'export':
            header('Content-Type: text/plain; charset=utf-8');
            header('Content-Disposition: attachment; filename="arbre.ged"');
            header('Cache-Control: no-store');
            echo $arbre['gedcom'];
            exit;

        case 'media':
            $q = db()->prepare('SELECT stored_name, mime FROM media WHERE tree_id = ? AND path = ?');
            $q->execute([$arbre['id'], (string) ($_GET['p'] ?? '')]);
            $m = $q->fetch();
            if (!$m || !is_file(mediaDir() . '/' . $m['stored_name'])) {
                respond(404, ['error' => 'not_found']);
            }
            header('Content-Type: ' . $m['mime']);
            header('X-Content-Type-Options: nosniff');
            header('Cache-Control: no-store');
            readfile(mediaDir() . '/' . $m['stored_name']);
            exit;

        case 'historique':
            $q = db()->prepare('SELECT id, created_at, resume, annule_at FROM dot_journal WHERE tree_id = ? ORDER BY id DESC');
            $q->execute([$arbre['id']]);
            respond(200, ['historique' => array_map(fn($j) => ['resume' => explode("\n", $j['resume'])] + $j, $q->fetchAll())]);

        default:
            respond(200, ['personnes' => count($g->ids('INDI')), 'familles' => count($g->ids('FAM')),
                'sources' => count($g->ids('SOUR')), 'version' => (int) $arbre['version']]);
    }
}

// ── Écriture ─────────────────────────────────────────────────────────────

/** Une copie datée, visible dans GEDCOM > Sauvegardes de l'application. */
function copieDeSecours(int $userId, string $gedcom): void
{
    $dir = backupDir($userId);
    if (!is_dir($dir) && !mkdir($dir, 0700, true)) {
        throw new RuntimeException("impossible de créer $dir");
    }
    $nom = (new DateTime('now', new DateTimeZone('Europe/Paris')))->format('Y-m-d_H-i-s') . '_avant-dot.ged';
    if (!is_file("$dir/$nom") && file_put_contents("$dir/$nom", $gedcom) === false) {
        throw new RuntimeException("écriture impossible dans $dir");
    }
    $copies = glob("$dir/*_avant-dot.ged") ?: [];
    foreach (array_slice($copies, 0, max(0, count($copies) - COPIES_GARDEES)) as $vieille) {
        @unlink($vieille);
    }
}

/**
 * Relit l'arbre en le verrouillant, applique $modifier, puis enregistre et
 * note au journal. Tout ou rien.
 * @param callable(Operations):array $modifier rend ce qu'on ajoute à la réponse
 */
function enregistrer(array $dot, callable $modifier, bool $essai, string $demande, array $medias = []): array
{
    db()->beginTransaction();
    $q = db()->prepare('SELECT id, gedcom, version FROM trees WHERE user_id = ? FOR UPDATE');
    $q->execute([$dot['owner_id']]);
    $arbre = $q->fetch();
    $o = new Operations(new Gedcom($arbre['gedcom']));
    try {
        $reponse = $modifier($o);
    } catch (OpErreur $e) {
        db()->rollBack();
        respond(422, ['error' => 'refused', 'message' => $e->getMessage()]);
    }
    $neuf = $o->g->texte();
    if ($essai || $o->resume === []) {
        db()->rollBack();
        return ['enregistre' => false, 'resume' => $o->resume];
    }
    if (strlen($neuf) > MAX_GEDCOM) {
        db()->rollBack();
        respond(413, ['error' => 'tree_too_big']);
    }
    copieDeSecours((int) $dot['owner_id'], $arbre['gedcom']);
    db()->prepare('UPDATE trees SET gedcom = ?, version = version + 1 WHERE id = ?')->execute([$neuf, $arbre['id']]);
    db()->prepare('INSERT INTO dot_journal (tree_id, resume, demande, avant, apres_hash, medias) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$arbre['id'], implode("\n", $o->resume), $demande, $arbre['gedcom'], hash('sha256', $neuf), json_encode($medias)]);
    $numero = (int) db()->lastInsertId();
    db()->prepare('DELETE FROM dot_journal WHERE tree_id = ? AND id NOT IN (SELECT id FROM (
                       SELECT id FROM dot_journal WHERE tree_id = ? ORDER BY id DESC LIMIT ' . JOURNAL_GARDE . ') AS g)')
        ->execute([$arbre['id'], $arbre['id']]);
    db()->commit();
    return ['enregistre' => true, 'journal' => $numero, 'resume' => $o->resume] + $reponse;
}

function ecrire(array $dot, array $ops, bool $essai, string $demande): never
{
    respond(200, enregistrer($dot, fn(Operations $o) => ['ids' => (object) $o->appliquer($ops)], $essai, $demande));
}

function deposer(array $dot, array $arbre): never
{
    $f = $_FILES['file'];
    if (!is_int($f['error']) || $f['error'] !== UPLOAD_ERR_OK || $f['size'] > MAX_FICHIER) {
        respond(413, ['error' => 'file_too_big', 'message' => '10 Mo au plus par fichier.']);
    }
    // le type vient du contenu, pas du nom
    $mime = (string) (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    $ext = TYPES[$mime] ?? respond(415, ['error' => 'bad_type', 'message' => 'Photo (JPEG, PNG, WebP, GIF) ou PDF.']);
    $q = db()->prepare('SELECT COALESCE(SUM(size), 0) FROM media WHERE tree_id = ?');
    $q->execute([$arbre['id']]);
    if ((int) $q->fetchColumn() + $f['size'] > MAX_PAR_ARBRE) {
        respond(413, ['error' => 'quota', 'message' => 'Plus de place.']);
    }
    $chemin = 'media/dot-' . bin2hex(random_bytes(8)) . ".$ext";
    $stocke = bin2hex(random_bytes(16));
    if (!is_dir(mediaDir())) {
        mkdir(mediaDir(), 0700, true);
    }
    if (!move_uploaded_file($f['tmp_name'], mediaDir() . '/' . $stocke)) {
        throw new RuntimeException('écriture impossible dans ' . mediaDir());
    }
    $champs = array_intersect_key($_POST, ['cible' => 1, 'titre' => 1, 'description' => 1]);
    $ok = false;
    register_shutdown_function(function () use (&$ok, $stocke) {
        if (!$ok) {
            @unlink(mediaDir() . '/' . $stocke);      // refusé : pas de fichier orphelin
        }
    });
    $reponse = enregistrer($dot, function (Operations $o) use ($champs, $chemin, $ext, $arbre, $stocke, $mime, $f) {
        $id = $o->media($champs, $chemin, $ext);
        db()->prepare('INSERT INTO media (tree_id, path, stored_name, mime, size) VALUES (?, ?, ?, ?, ?)')
            ->execute([$arbre['id'], $chemin, $stocke, $mime, $f['size']]);
        return ['media' => $id, 'chemin' => $chemin];
    }, false, json_encode($champs, JSON_UNESCAPED_UNICODE), [$chemin]);
    $ok = true;
    respond(201, $reponse);
}
