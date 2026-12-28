<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

$body     = postBody();
$email    = strtolower(trim(field($body, 'email')));
$password = field($body, 'password');

throttle('register', 5);

if (strlen($email) > 190 || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(422, ['error' => 'invalid_email']);
}
// 72 octets : au-delà, bcrypt ignore la suite
if (mb_strlen($password) < 10 || strlen($password) > 72) {
    respond(422, ['error' => 'invalid_password']);
}
// une file d'attente bornée : un robot ne remplit pas la base
if ((int) db()->query("SELECT COUNT(*) FROM users WHERE status = 'pending'")->fetchColumn() >= 100) {
    respond(429, ['error' => 'too_many_attempts']);
}

// l'adresse de l'administrateur ne se réclame pas : l'installation la crée
// (à la main, sur une base vide, c'est le premier compte)
if (isAdmin($email) && (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn() > 0) {
    respond(409, ['error' => 'email_taken']);
}

try {
    db()->prepare("INSERT INTO users (email, password_hash, status) VALUES (?, ?, 'pending')")
        ->execute([$email, password_hash($password, PASSWORD_DEFAULT)]);
} catch (PDOException $e) {
    if ($e->getCode() === '23000') {
        respond(409, ['error' => 'email_taken']);
    }
    throw $e;
}

// pas de connexion : l'administrateur doit d'abord accepter. Lui seul, premier
// compte d'une installation à la main, n'a personne à attendre.
respond(202, ['attente' => !isAdmin($email)]);
