<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// GET : les réglages du compte. POST : les enregistre (un objet JSON libre).

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
$userId = (int) requireUser()['id'];
session_write_close();
if($isPost)verrouCompte($userId);

if ($isPost) {
    $settings = $body['reglages'] ?? null;
    $json = is_array($settings) ? json_encode((object) $settings) : false;
    if ($json === false || strlen($json) > 20000) {
        respond(422, ['error' => 'invalid_settings']);
    }
    db()->prepare('UPDATE users SET settings = ? WHERE id = ?')->execute([$json, $userId]);
    respond(200);
}

$q = db()->prepare('SELECT settings FROM users WHERE id = ?');
$q->execute([$userId]);
respond(200, ['reglages' => json_decode((string) $q->fetchColumn()) ?? new stdClass()]);
