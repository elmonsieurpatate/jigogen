<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/masque.php';

// GET  : l'arbre du compte connecté ; sans compte, l'arbre public, masqué.
// POST : l'enregistre, si la version envoyée est encore la bonne.

const MAX_GEDCOM = 10 * 1024 * 1024;
const KEPT_VERSIONS = 30;

/** Le public voit l'arbre de l'administrateur, sauf s'il l'a mis en privé. */
function arbrePublic(): never
{
    $q = db()->prepare('SELECT u.settings, t.gedcom, t.filename
                        FROM users u JOIN trees t ON t.user_id = u.id
                        WHERE u.email = ?');
    $q->execute([(string) (config()['admin_email'] ?? '')]);
    $row = $q->fetch();
    $reglages = $row ? (json_decode((string) $row['settings'], true) ?: []) : [];
    if (!$row || ($reglages['visibilite'] ?? 'public') !== 'public') {
        respond(200, ['public' => true, 'gedcom' => null]);
    }
    unset($reglages['theme'], $reglages['visibilite']);
    $reglages['personneCentrale'] ??= centreDuFichier($row['gedcom']);
    respond(200, [
        'public'   => true,
        'filename' => 'arbre.ged',
        'gedcom'   => masquer($row['gedcom']),
        'reglages' => (object) $reglages,
    ]);
}

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
if (!$isPost && currentUser() === null) {
    arbrePublic();
}
$userId = (int) requireUser()['id'];
session_write_close();   // ne pas bloquer les autres requêtes du même navigateur

$q = db()->prepare('SELECT id, filename, gedcom, version
                    FROM trees WHERE user_id = ?');
$q->execute([$userId]);
$tree = $q->fetch() ?: null;

if (!$isPost) {
    respond(200, [
        'user'     => $userId,
        'filename' => $tree['filename'] ?? '',
        'gedcom'   => $tree['gedcom'] ?? null,
        'version'  => (int) ($tree['version'] ?? 0),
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
    db()->prepare('INSERT INTO tree_versions (tree_id, gedcom) VALUES (?, ?)')
        ->execute([$tree['id'], $tree['gedcom']]);
    db()->prepare('DELETE FROM tree_versions WHERE tree_id = ? AND id NOT IN (
                       SELECT id FROM (SELECT id FROM tree_versions WHERE tree_id = ?
                                       ORDER BY id DESC LIMIT ' . KEPT_VERSIONS . ') AS kept)')
        ->execute([$tree['id'], $tree['id']]);
}

db()->commit();
respond(200, ['version' => $version + 1]);
