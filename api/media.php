<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// Photos et documents. Les fichiers sont dans genea-private/media, jamais
// servis directement : tout passe par ici, qui vérifie le droit de les voir.
//   GET  ?p=media/xxx.jpg                  le fichier
//   POST multipart : path, file            l'ajouter
//   POST JSON : {"supprimer": "media/x"}   l'effacer

const MAX_FICHIER = 10 * 1024 * 1024;
const MAX_PAR_ARBRE = 500 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

/** L'arbre du compte connecté, ou 0 s'il n'en a pas encore. */
function monArbre(int $userId): int
{
    $q = db()->prepare('SELECT id FROM trees WHERE user_id = ?');
    $q->execute([$userId]);
    return (int) $q->fetchColumn();
}

function envoyer(): never
{
    $user = currentUser();
    $treeId = $user ? monArbre((int) $user['id']) : (int) (arbrePartage()['id'] ?? 0);
    session_write_close();

    $q = db()->prepare('SELECT stored_name, mime, size FROM media WHERE tree_id = ? AND path = ?');
    $q->execute([$treeId, (string) ($_GET['p'] ?? '')]);
    $m = $q->fetch();
    $file = $m ? mediaDir() . '/' . $m['stored_name'] : '';
    if (!$m || !is_file($file)) {
        respond(404, ['error' => 'not_found']);
    }
    header('Content-Type: ' . $m['mime']);
    header('Content-Length: ' . $m['size']);
    header('Content-Disposition: inline');
    header('X-Content-Type-Options: nosniff');
    // private : jamais dans un cache partagé ; une heure dans le navigateur
    header('Cache-Control: private, max-age=3600');
    readfile($file);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    envoyer();
}

// Même garde que postBody(), qui ne lit que le JSON.
if (($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') !== 'genea') {
    respond(403, ['error' => 'forbidden']);
}
$userId = (int) requireUser()['id'];
session_write_close();
$treeId = monArbre($userId);
if ($treeId === 0) {
    respond(409, ['error' => 'no_tree']);
}

if (!isset($_FILES['file'])) {
    $path = field(postBody(), 'supprimer');
    $q = db()->prepare('SELECT stored_name FROM media WHERE tree_id = ? AND path = ?');
    $q->execute([$treeId, $path]);
    foreach ($q->fetchAll() as $m) {
        @unlink(mediaDir() . '/' . $m['stored_name']);
    }
    db()->prepare('DELETE FROM media WHERE tree_id = ? AND path = ?')->execute([$treeId, $path]);
    respond(200);
}

$upload = $_FILES['file'];
$path = is_string($_POST['path'] ?? null) ? $_POST['path'] : '';
if (!preg_match('~^media/[A-Za-z0-9._-]{1,100}$~', $path)) {
    respond(422, ['error' => 'invalid_path']);
}
if (!is_int($upload['error']) || $upload['error'] !== UPLOAD_ERR_OK || $upload['size'] > MAX_FICHIER) {
    respond(413, ['error' => 'file_too_big']);
}
// le type vient du contenu, pas du nom ni de ce qu'annonce le navigateur
$mime = (string) (new finfo(FILEINFO_MIME_TYPE))->file($upload['tmp_name']);
if (!in_array($mime, TYPES, true)) {
    respond(415, ['error' => 'bad_type']);
}

$q = db()->prepare('SELECT COALESCE(SUM(size), 0) FROM media WHERE tree_id = ?');
$q->execute([$treeId]);
if ((int) $q->fetchColumn() + $upload['size'] > MAX_PAR_ARBRE) {
    respond(413, ['error' => 'quota']);
}
$q = db()->prepare('SELECT 1 FROM media WHERE tree_id = ? AND path = ?');
$q->execute([$treeId, $path]);
if ($q->fetchColumn()) {
    respond(409, ['error' => 'conflict']);
}

$stored = bin2hex(random_bytes(16));
if (!is_dir(mediaDir())) {
    mkdir(mediaDir(), 0700, true);
}
if (!move_uploaded_file($upload['tmp_name'], mediaDir() . '/' . $stored)) {
    throw new RuntimeException('écriture impossible dans ' . mediaDir());
}
db()->prepare('INSERT INTO media (tree_id, path, stored_name, mime, size) VALUES (?, ?, ?, ?, ?)')
    ->execute([$treeId, $path, $stored, $mime, $upload['size']]);
respond(201);
