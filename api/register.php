<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

$body     = postBody();
$email    = strtolower(trim(field($body, 'email')));
$password = field($body, 'password');

throttle('register', 5);

$code = (string) (config()['access_code'] ?? '');
if ($code === '' || !hash_equals($code, trim(field($body, 'access_code')))) {
    respond(403, ['error' => 'bad_access_code']);
}

if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, ['error' => 'invalid_email']);
}
// 72 octets : au-delà, bcrypt ignore la suite
if (mb_strlen($password) < 10 || strlen($password) > 72) {
    respond(422, ['error' => 'invalid_password']);
}

try {
    db()->prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
        ->execute([$email, password_hash($password, PASSWORD_DEFAULT)]);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        respond(409, ['error' => 'email_taken']);
    }
    throw $e;
}

logIn((int) db()->lastInsertId());
respond(201, ['email' => $email]);
