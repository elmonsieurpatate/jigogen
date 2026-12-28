<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// L'entrée des visiteurs : le mot d'accès, ou le mot de passe d'un lien.
// GET [?lien=…] : déjà donné ? POST {mot, lien?} : on vérifie et on s'en souvient.
require __DIR__ . '/partage.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    $jeton = is_string($_GET['lien'] ?? null) ? $_GET['lien'] : '';
    respond(200, ['ok' => $jeton !== '' ? lienOuvert($jeton) !== null : aLeMot()]);
}

$body = postBody();
throttle('acces', 20);

$jeton = field($body, 'lien');
if ($jeton !== '') {
    respond(...(ouvrirLien($jeton, field($body, 'mot')) ? [200] : [403, ['error' => 'bad_link_password']]));
}

$code = accessCode();
if ($code === '' || !hash_equals($code, trim(field($body, 'mot')))) {
    respond(403, ['error' => 'bad_access_code']);
}
startSession();
session_regenerate_id(true);
$_SESSION['acces'] = hash('sha256', $code);
respond(200);
