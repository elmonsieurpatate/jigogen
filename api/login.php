<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

$body  = postBody();
$email = strtolower(trim(field($body, 'email')));

throttle('login', 10);

$q = db()->prepare('SELECT id, email, password_hash, status, session_generation FROM users WHERE email = ?');
$q->execute([$email]);
$user = $q->fetch();

if (!$user || !password_verify(field($body, 'password'), $user['password_hash'])) {
    respond(401, ['error' => 'bad_credentials']);
}
// seulement après le bon mot de passe : l'état d'un compte ne se devine pas
if (!compteActif($user)) {
    respond(403, ['error' => 'account_' . $user['status']]);
}

logIn((int) $user['id'], $user['password_hash'], $user['session_generation']);
respond(200, ['email' => $email, 'admin' => isAdmin($email)]);
