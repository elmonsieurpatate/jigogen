<?php
declare(strict_types=1);
require __DIR__ . '/arbres.php';
require __DIR__ . '/dot_ops.php';

// Le propriétaire modifie son arbre par opérations : le même moteur que
// l'assistant, plus la suppression. POST {"version": 12, "operations": [...]}.
// Une copie de l'arbre d'avant est gardée à chaque enregistrement.

$body = postBody();
$userId = (int) requireUser()['id'];
session_write_close();
if (($body['user'] ?? null) !== $userId) {
    respond(401, ['error' => 'not_logged_in', 'message' => 'Le compte a changé. Rechargez la page avant toute modification.']);
}
if (!is_array($body['operations'] ?? null) || !is_int($body['version'] ?? null)) {
    respond(422, ['error' => 'invalid_request']);
}

db()->beginTransaction();
$arbre = arbreDe($userId, true) ?? respond(409, ['error' => 'no_tree']);
if ((int) $arbre['version'] !== $body['version']) {
    respond(409, ['error' => 'conflict', 'message' => 'L’arbre a changé ailleurs. Rechargez la page.']);
}
$o = new Operations(new Gedcom($arbre['gedcom']), true);
try {
    $refs = $o->appliquer($body['operations']);
} catch (OpErreur $e) {
    respond(422, ['error' => 'refused', 'message' => $e->getMessage()]);
}
if ($o->resume === []) {
    respond(200, ['version' => (int) $arbre['version'], 'resume' => [], 'ids' => (object) $refs]);
}
$neuf = $o->g->texte();
if (strlen($neuf) > MAX_GEDCOM) {
    respond(413, ['error' => 'tree_too_big', 'message' => 'Arbre trop gros.']);
}
garderVersion((int) $arbre['id'], $arbre['gedcom']);
db()->prepare('UPDATE trees SET gedcom = ?, version = version + 1 WHERE id = ?')->execute([$neuf, $arbre['id']]);
db()->commit();
respond(200, ['version' => (int) $arbre['version'] + 1, 'resume' => $o->resume, 'ids' => (object) $refs]);
