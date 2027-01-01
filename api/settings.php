<?php
declare(strict_types=1);
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/arbres.php';
require_once __DIR__ . '/gedcom.php';

// GET : les réglages du compte. POST : les enregistre (un objet JSON libre).

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
$espace=requireEspace();
$userId=$espace['id'];
session_write_close();
if($isPost)verrouCompte($userId);

if ($isPost) {
    $settings = $body['reglages'] ?? null;
    if($espace['role']!=='owner'){
        $q=db()->prepare('SELECT settings FROM users WHERE id=?');$q->execute([$userId]);
        $anciens=json_decode((string)$q->fetchColumn(),true)?:[];
        if(!is_array($settings)||($settings['visibilite']??null)!==($anciens['visibilite']??null))respond(403,['error'=>'forbidden']);
    }
    $json = is_array($settings) ? json_encode((object) $settings) : false;
    if ($json === false || strlen($json) > 20000) {
        respond(422, ['error' => 'invalid_settings']);
    }
    $moi=$settings['moi']??'';
    $arbre=arbreDe($userId);
    if(is_string($moi)&&$moi!==''&&$arbre&&(new Gedcom($arbre['gedcom']))->estEntourage($moi))respond(422,['error'=>'invalid_settings','message'=>'Une personne hors arbre ne peut pas être la référence familiale.']);
    db()->prepare('UPDATE users SET settings = ? WHERE id = ?')->execute([$json, $userId]);
    respond(200);
}

$q = db()->prepare('SELECT settings FROM users WHERE id = ?');
$q->execute([$userId]);
respond(200, ['reglages' => json_decode((string) $q->fetchColumn()) ?? new stdClass()]);
