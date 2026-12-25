<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

$body = postBody();
$user = requireUser();

throttle('delete', 10);

if (!password_verify(field($body, 'password'), $user['password_hash'])) {
    respond(403, ['error' => 'bad_password']);
}

// L'arbre, ses versions et les lignes media partent en cascade.
// Phase 2 : effacer aussi les fichiers média ici, AVANT ce DELETE.
db()->prepare('DELETE FROM users WHERE id = ?')->execute([$user['id']]);
logOut();
respond(200);
