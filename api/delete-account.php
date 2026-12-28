<?php
declare(strict_types=1);
require __DIR__ . '/menage.php';

$body = postBody();
$user = requireUser();

throttle('delete', 10);

// sans administrateur, plus personne ne valide les comptes
if (isAdmin($user['email'])) {
    respond(403, ['error' => 'admin_account']);
}

if (!password_verify(field($body, 'password'), $user['password_hash'])) {
    respond(403, ['error' => 'bad_password']);
}

supprimerCompte((int) $user['id']);
logOut();
respond(200);
