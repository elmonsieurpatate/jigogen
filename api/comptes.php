<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';
require __DIR__ . '/menage.php';
require __DIR__ . '/bilans.php';

// Les comptes, pour l'administrateur général seulement.
//   GET                                     la liste
//   POST {"id": 3, "action": "accepter"}    accepter | refuser | suspendre | reactiver
//   POST {"id": 3, "action": "motdepasse"}  un mot de passe neuf, montré une seule fois
//   POST {"id": 3, "action": "supprimer", "confirmation": "son@adresse"}

/** action => [états de départ permis, état d'arrivée] */
const ACTIONS = [
    'accepter'  => [['pending', 'refused'], 'active'],
    'refuser'   => [['pending'], 'refused'],
    'suspendre' => [['active'], 'suspended'],
    'reactiver' => [['suspended'], 'active'],
];

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
if (!isAdmin(requireUser()['email'])) {
    respond(403, ['error' => 'forbidden']);
}
session_write_close();

$neuf = null;
if ($isPost) {
    $id = is_int($body['id'] ?? null) ? $body['id'] : 0;
    $action = field($body, 'action');
    $q = db()->prepare("SELECT email, status FROM users WHERE id = ? AND status <> 'space'");
    $q->execute([$id]);
    $compte = $q->fetch() ?: respond(404, ['error' => 'not_found']);
    // le compte administrateur ne se touche pas d'ici : on s'enfermerait dehors
    if (isAdmin($compte['email'])) {
        respond(409, ['error' => 'admin_account']);
    }
    if ($action === 'supprimer') {
        if (strtolower(trim(field($body, 'confirmation'))) !== strtolower($compte['email'])) {
            respond(422, ['error' => 'bad_confirmation']);
        }
        supprimerCompte($id);
    } elseif ($action === 'motdepasse') {
        $neuf = rtrim(strtr(base64_encode(random_bytes(12)), '+/', '-_'), '=');
        db()->prepare('UPDATE users SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($neuf, PASSWORD_DEFAULT), $id]);
    } else {
        [$depuis, $vers] = ACTIONS[$action] ?? respond(422, ['error' => 'unknown_action']);
        if (!in_array($compte['status'], $depuis, true)) {
            respond(409, ['error' => 'conflict']);
        }
        db()->prepare('UPDATE users SET status = ?, session_generation = ? WHERE id = ? AND status = ?')->execute([$vers, bin2hex(random_bytes(16)), $id, $compte['status']]);
    }
}

// « comptes » : sans l'administrateur, qui ne se gère pas lui-même
respond(200, [
    'comptes'    => array_values(array_filter(bilanComptes(), fn($c) => !$c['admin'])),
    'motdepasse' => $neuf,
]);
