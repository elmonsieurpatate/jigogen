<?php
declare(strict_types=1);
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/arbres.php';
require __DIR__ . '/partage.php';

// Le partage de son arbre, pour le propriétaire.
//   GET                                       {lien, masquer}
//   POST {"action": "creer", "mot": "…"}      un nouveau lien, l'ancien tombe
//   POST {"action": "supprimer"}
//   POST {"action": "masquer", "masquer": b}  protéger les vivants ou non

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
$userId = (int) requireEspace(true)['id'];
session_write_close();
$arbre = arbreDe($userId) ?? respond(409, ['error' => 'no_tree', 'message' => 'Importez d’abord un arbre.']);

if ($isPost) {
    $action = field($body, 'action');
    if ($action === 'creer') {
        $mot = field($body, 'mot');
        if (mb_strlen($mot) < 6 || strlen($mot) > 72) {
            respond(422, ['error' => 'refused', 'message' => 'Mot de passe du lien : 6 caractères au moins.']);
        }
        db()->prepare('UPDATE trees SET share_token = ?, share_password = ? WHERE id = ?')
            ->execute([bin2hex(random_bytes(16)), password_hash($mot, PASSWORD_DEFAULT), $arbre['id']]);
    } elseif ($action === 'supprimer') {
        db()->prepare('UPDATE trees SET share_token = NULL, share_password = NULL WHERE id = ?')->execute([$arbre['id']]);
    } elseif ($action === 'masquer' && is_bool($body['masquer'] ?? null)) {
        db()->prepare('UPDATE trees SET hide_living = ? WHERE id = ?')->execute([(int) $body['masquer'], $arbre['id']]);
    } else {
        respond(422, ['error' => 'unknown_action']);
    }
}

$q = db()->prepare('SELECT share_token, hide_living FROM trees WHERE id = ?');
$q->execute([$arbre['id']]);
$row = $q->fetch();
respond(200, ['lien' => $row['share_token'], 'masquer' => (bool) $row['hide_living']]);
