<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// GET : le mot d'accès actuel. POST : le changer. Réservé à l'admin.

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];

if (!isAdmin(requireUser()['email'])) {
    respond(403, ['error' => 'forbidden']);
}

if ($isPost) {
    if(!is_string($body['access_code']??null))respond(422,['error'=>'invalid_code']);
    $code = trim(field($body, 'access_code'));
    // vide = inscriptions fermées
    if ($code !== '' && (mb_strlen($code) < 6 || mb_strlen($code) > 100)) {
        respond(422, ['error' => 'invalid_code']);
    }
    if (file_put_contents(accessCodeFile(), $code, LOCK_EX) === false) {
        throw new RuntimeException('écriture du mot d\'accès impossible');
    }
}

respond(200, ['access_code' => accessCode()]);
