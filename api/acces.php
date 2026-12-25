<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// Le mot d'accès à l'entrée, pour voir l'arbre sans compte.
// GET : l'a-t-on déjà donné ? POST {mot} : on le vérifie et on s'en souvient.

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(200, ['ok' => aLeMot()]);
}

$body = postBody();
throttle('acces', 20);

$code = accessCode();
if ($code === '' || !hash_equals($code, trim(field($body, 'mot')))) {
    respond(403, ['error' => 'bad_access_code']);
}
startSession();
session_regenerate_id(true);
$_SESSION['acces'] = hash('sha256', $code);
respond(200);
