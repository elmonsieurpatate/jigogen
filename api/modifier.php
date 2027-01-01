<?php
declare(strict_types=1);
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/arbres.php';
require __DIR__ . '/dot_ops.php';
require_once __DIR__ . '/entourage_lib.php';

// Le propriétaire modifie son arbre par opérations : le même moteur que
// l'assistant, plus la suppression. POST {"version": 12, "operations": [...]}.
// Une copie de l'arbre d'avant est gardée à chaque enregistrement.

$body = postBody();
$userId = (int) requireEspace()['id'];
session_write_close();
verrouCompte($userId);
if (($body['user'] ?? null) !== $userId) {
    respond(401, ['error' => 'not_logged_in', 'message' => 'Le compte a changé. Rechargez la page avant toute modification.']);
}
if (!is_array($body['operations'] ?? null) || !is_int($body['version'] ?? null)) {
    respond(422, ['error' => 'invalid_request']);
}

$mutation = $body['mutation'] ?? null;
if ($mutation !== null && (!is_string($mutation) || !preg_match('~^[0-9a-f]{32}$~D',$mutation))) {
    respond(422,['error'=>'invalid_request','message'=>'Identifiant d’envoi invalide.']);
}
$empreinte = hash('sha256',json_encode([$body['version'],$body['operations']],JSON_THROW_ON_ERROR));
entourageTable();
db()->beginTransaction();
$arbre = arbreDe($userId, true) ?? respond(409, ['error' => 'no_tree']);
if ($mutation !== null) {
    $q=db()->prepare('SELECT payload_hash,response_json FROM tree_mutations WHERE tree_id=? AND mutation_id=?');
    $q->execute([$arbre['id'],$mutation]);
    if ($ancien=$q->fetch()) {
        db()->commit();
        if (!hash_equals($ancien['payload_hash'],$empreinte)) respond(409,['error'=>'conflict','message'=>'Cet identifiant désigne déjà un autre envoi.']);
        $resultat=json_decode($ancien['response_json'],true,512,JSON_THROW_ON_ERROR);
        $resultat['ids']=(object)$resultat['ids'];
        respond(200,$resultat);
    }
}
$repondre = function(array $resultat) use ($mutation,$empreinte,$arbre):never {
    if($mutation!==null) {
        db()->prepare('INSERT INTO tree_mutations (tree_id,mutation_id,payload_hash,response_json) VALUES (?,?,?,?)')->execute([$arbre['id'],$mutation,$empreinte,json_encode($resultat,JSON_THROW_ON_ERROR)]);
        db()->prepare('DELETE FROM tree_mutations WHERE tree_id=? AND created_at < NOW() - INTERVAL 7 DAY')->execute([$arbre['id']]);
    }
    db()->commit();
    respond(200,$resultat);
};
if ((int) $arbre['version'] !== $body['version']) {
    respond(409, ['error' => 'conflict', 'message' => 'L’arbre a changé ailleurs. Rechargez la page.']);
}
$o = new Operations(new Gedcom($arbre['gedcom']), true, referenceDuCompte($userId));
try {
    $refs = $o->appliquer($body['operations']);
} catch (OpErreur $e) {
    respond(422, ['error' => 'refused', 'message' => $e->getMessage()]);
}
if ($o->resume === []) {
    $repondre(['version' => (int) $arbre['version'], 'resume' => [], 'ids' => (object) $refs]);
}
$neuf = $o->g->texte();
if (strlen($neuf) > MAX_GEDCOM) {
    respond(413, ['error' => 'tree_too_big', 'message' => 'Arbre trop gros.']);
}
entourageDetacher($userId,$o->g);
garderVersion((int) $arbre['id'], $arbre['gedcom']);
db()->prepare('UPDATE trees SET gedcom = ?, version = version + 1 WHERE id = ?')->execute([$neuf, $arbre['id']]);
$repondre(['version' => (int) $arbre['version'] + 1, 'resume' => $o->resume, 'ids' => (object) $refs]);
