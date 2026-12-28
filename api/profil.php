<?php
declare(strict_types=1);
require __DIR__ . '/marques.php';

// Ce qu'un compte règle pour lui-même.
//   POST {"action":"marque","titre":"…","logo":"data:image/…"}   logo absent : inchangé, "" : retiré
//   POST {"action":"motdepasse","ancien":"…","nouveau":"…"}

$body = postBody();
$user = requireUser();
$userId = (int) $user['id'];
$action = field($body, 'action');

if ($action === 'marque') {
    $titre = trim(field($body, 'titre'));
    if (mb_strlen($titre) > 40) {
        respond(422, ['error' => 'invalid_title']);
    }
    db()->prepare('UPDATE users SET site_title = ? WHERE id = ?')->execute([$titre ?: null, $userId]);
    if (isset($body['logo'])) {
        $logo = field($body, 'logo');
        if ($logo !== '' && (strlen($logo) > MAX_LOGO || !preg_match(LOGO_PERMIS, $logo))) {
            respond(422, ['error' => 'invalid_logo']);
        }
        db()->prepare('UPDATE users SET logo = ? WHERE id = ?')->execute([$logo ?: null, $userId]);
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
    db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
        ->execute([password_hash($nouveau, PASSWORD_DEFAULT), $userId]);
    respond(200);
}

respond(422, ['error' => 'unknown_action']);
