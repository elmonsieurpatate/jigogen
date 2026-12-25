<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

$body  = postBody();
$email = strtolower(trim(field($body, 'email')));

throttle('login', 10);

$q = db()->prepare('SELECT id, password_hash FROM users WHERE email = ?');
$q->execute([$email]);
$user = $q->fetch();

if (!$user || !password_verify(field($body, 'password'), $user['password_hash'])) {
    respond(401, ['error' => 'bad_credentials']);
}

logIn((int) $user['id']);
respond(200, ['email' => $email, 'admin' => isAdmin($email)]);
