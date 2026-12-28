<?php
declare(strict_types=1);
require __DIR__ . '/arbres.php';
require __DIR__ . '/partage.php';
require_once __DIR__ . '/marques.php';

// GET  : l'arbre du compte connecté. Avec ?lien=…, ou sans compte mais avec le
//        mot d'accès : l'arbre visité (voir partage.php).
// POST : l'enregistre, si la version envoyée est encore la bonne.

function repondreVisite(string $jeton): never
{
    $v = visite($jeton);
    respond(200, $v
        ? ['public' => true, 'filename' => 'arbre.ged', 'gedcom' => $v['gedcom'], 'centre' => $v['centre'], 'marque' => $v['marque']]
        : ['public' => true, 'gedcom' => null]);
}

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
$jeton  = is_string($_GET['lien'] ?? null) ? $_GET['lien'] : '';
if (!$isPost && ($jeton !== '' || currentUser() === null)) {
    repondreVisite($jeton);
}
$userId = (int) requireUser()['id'];
session_write_close();   // ne pas bloquer les autres requêtes du même navigateur

$tree = arbreDe($userId);

if (!$isPost) {
    respond(200, [
        'user'     => $userId,
        'filename' => $tree['filename'] ?? '',
        'gedcom'   => $tree['gedcom'] ?? null,
        'version'  => (int) ($tree['version'] ?? 0),
        'marque'   => marqueDe($userId),
    ]);
}

// Un autre compte s'est connecté dans ce navigateur depuis le chargement :
// surtout ne pas écrire l'arbre de l'un chez l'autre.
if (($body['user'] ?? null) !== $userId) {
    respond(401, ['error' => 'not_logged_in']);
}

$gedcom   = field($body, 'gedcom');
$filename = mb_substr(field($body, 'filename'), 0, 255);
$version  = $body['version'] ?? null;

if ($gedcom === '' || !is_int($version)) {
    respond(422, ['error' => 'invalid_tree']);
}
if (strlen($gedcom) > MAX_GEDCOM) {
    respond(413, ['error' => 'tree_too_big']);
}
if ($version !== (int) ($tree['version'] ?? 0)) {
    respond(409, ['error' => 'conflict']);
}

if ($tree === null) {
    try {
        db()->prepare('INSERT INTO trees (user_id, filename, gedcom) VALUES (?, ?, ?)')
            ->execute([$userId, $filename, $gedcom]);
    } catch (PDOException $e) {
        if ($e->getCode() === '23000') {
            respond(409, ['error' => 'conflict']);
        }
        throw $e;
    }
    respond(200, ['version' => 1]);
}

db()->beginTransaction();

$update = db()->prepare('UPDATE trees SET filename = ?, gedcom = ?, version = version + 1
                         WHERE id = ? AND version = ?');
$update->execute([$filename, $gedcom, $tree['id'], $version]);
if ($update->rowCount() === 0) {
    db()->rollBack();
    respond(409, ['error' => 'conflict']);
}

// Copie de secours de l'ancien contenu : au plus une par tranche de 10 minutes,
// et toujours quand un autre fichier remplace l'arbre.
$last = db()->prepare('SELECT TIMESTAMPDIFF(SECOND, MAX(created_at), NOW())
                       FROM tree_versions WHERE tree_id = ?');
$last->execute([$tree['id']]);
$since = $last->fetchColumn();

if ($since === null || $since >= 600 || $filename !== $tree['filename']) {
    garderVersion((int) $tree['id'], $tree['gedcom']);
}

db()->commit();
respond(200, ['version' => $version + 1]);
