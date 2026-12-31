<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// Les vues de l'arbre : lesquelles sont proposées, et sous quel nom. Pour tout
// le site, visiteurs compris. GET : les réglages. POST : réservé à l'admin.

const VUES = ['epure', 'arbre', 'arbre3', 'temps', 'force', '3d', 'parente'];
const MAX_NOM = 20;

function fichierVues(): string
{
    return privateDir() . '/vues.json';
}

/** @return array<string, array{nom: string, actif: bool}> ce qui s'écarte du réglage d'origine */
function lireVues(): array
{
    $f = fichierVues();
    return is_file($f) ? (json_decode((string) file_get_contents($f), true) ?: []) : [];
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = postBody();
    if (!isAdmin(requireUser()['email'])) {
        respond(403, ['error' => 'forbidden']);
    }
    if(!is_array($body['vues']??null))respond(422,['error'=>'invalid_request']);
    $vues = [];
    foreach (VUES as $id) {
        $v = is_array($body['vues'][$id] ?? null) ? $body['vues'][$id] : [];
        $nom = trim(field($v, 'nom'));
        if (mb_strlen($nom) > MAX_NOM) {
            respond(422, ['error' => 'invalid_name']);
        }
        $vues[$id] = ['nom' => $nom, 'actif' => ($v['actif'] ?? true) !== false];
    }
    if (!array_filter($vues, fn(array $v) => $v['actif'])) {
        respond(422, ['error' => 'no_view']);
    }
    if (file_put_contents(fichierVues(), json_encode($vues, JSON_UNESCAPED_UNICODE), LOCK_EX) === false) {
        throw new RuntimeException('écriture des vues impossible');
    }
}

respond(200, ['vues' => (object) lireVues()]);
