<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

$body = postBody();
$user = requireUser();

throttle('delete', 10);

if (!password_verify(field($body, 'password'), $user['password_hash'])) {
    respond(403, ['error' => 'bad_password']);
}

// Les fichiers d'abord : une fois les lignes parties, on ne les retrouverait plus.
$q = db()->prepare('SELECT m.stored_name FROM media m JOIN trees t ON t.id = m.tree_id WHERE t.user_id = ?');
$q->execute([$user['id']]);
foreach ($q->fetchAll() as $m) {
    @unlink(mediaDir() . '/' . $m['stored_name']);
}
foreach (glob(backupDir((int) $user['id']) . '/*.ged') ?: [] as $fichier) {
    @unlink($fichier);
}
@rmdir(backupDir((int) $user['id']));
// L'arbre, ses versions et les lignes media partent en cascade.
db()->prepare('DELETE FROM users WHERE id = ?')->execute([$user['id']]);
logOut();
respond(200);
