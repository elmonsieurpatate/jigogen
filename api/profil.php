<?php
declare(strict_types=1);
require __DIR__ . '/marques.php';
require_once __DIR__ . '/espaces_lib.php';

// Ce qu'un compte règle pour lui-même.
//   POST {"action":"marque","titre":"…","logo":"data:image/…"}   logo absent : inchangé, "" : retiré
//   POST {"action":"motdepasse","ancien":"…","nouveau":"…"}

$body = postBody();
$user = requireUser();
$userId = (int) $user['id'];
$action = field($body, 'action');

if ($action === 'marque') {
    $userId=espacePour($user,true,true)['id'];
    $titre = trim(field($body, 'titre'));
    if (mb_strlen($titre) > 40) {
        respond(422, ['error' => 'invalid_title']);
    }
    if (isset($body['logo'])) {
        $logo = field($body, 'logo');
        if ($logo !== '' && (strlen($logo) > MAX_LOGO || !preg_match(LOGO_PERMIS, $logo))) {
            respond(422, ['error' => 'invalid_logo']);
        }
        db()->prepare('UPDATE users SET site_title = ?, logo = ? WHERE id = ?')->execute([$titre ?: null, $logo ?: null, $userId]);
    } else {
        db()->prepare('UPDATE users SET site_title = ? WHERE id = ?')->execute([$titre ?: null, $userId]);
    }
    respond(200, ['marque' => marqueDe($userId)]);
}

if ($action === 'motdepasse') {
    throttle('password', 10);
    $nouveau = field($body, 'nouveau');
    if (!password_verify(field($body, 'ancien'), $user['password_hash'])) {
        respond(403, ['error' => 'bad_password']);
    }
    // 72 octets : au-delà, bcrypt ignore la suite
    if (mb_strlen($nouveau) < 10 || strlen($nouveau) > 72) {
        respond(422, ['error' => 'invalid_password']);
    }
    $hash=password_hash($nouveau, PASSWORD_DEFAULT);
    db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([$hash, $userId]);
    // La session qui connaît le mot de passe peut continuer ; toutes les autres sont invalidées.
    logIn($userId,$hash,$user['session_generation']);
    respond(200);
}

respond(422, ['error' => 'unknown_action']);
