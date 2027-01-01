<?php
declare(strict_types=1);
require __DIR__ . '/dot_lib.php';
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/fichiers.php';
require_once __DIR__ . '/entourage_lib.php';

// Gestion de l'accès de Dot, réservée à l'administrateur.
//   GET                               état de l'accès et historique
//   POST {"action":"generer"}         identifiant, mot de passe et clé neufs (montrés une seule fois)
//   POST {"action":"activer"|"desactiver"}
//   POST {"action":"annuler","id":n}  défaire une mise à jour

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
$user   = requireUser();
if (!isAdmin($user['email'])) {
    respond(403, ['error' => 'forbidden']);
}
$userId = (int) $user['id'];
session_write_close();
if($isPost)verrouCompte($userId);
dotTables();

$secrets = [];
$action = field($body, 'action');
$scope=espaceDemande($userId);
if((droitEspace($userId,$scope)['role']??'')!=='owner')$scope=$userId;

if ($action === 'generer') {
    $mot = rtrim(strtr(base64_encode(random_bytes(18)), '+/', '-_'), '=');
    $cle = 'dot_' . bin2hex(random_bytes(24));
    db()->prepare('REPLACE INTO assistants (owner_id, login, password_hash, token_hash, enabled) VALUES (?, ?, ?, ?, 1)')
        ->execute([$userId, 'dot', password_hash($mot, PASSWORD_DEFAULT), hash('sha256', $cle)]);
    $secrets = ['identifiant' => 'dot', 'mot_de_passe' => $mot, 'cle' => $cle];
} elseif ($action === 'activer' || $action === 'desactiver') {
    db()->prepare('UPDATE assistants SET enabled = ? WHERE owner_id = ?')->execute([(int) ($action === 'activer'), $userId]);
} elseif ($action === 'annuler') {
    if((droitEspace($userId,espaceDemande($userId))['role']??'')!=='owner')respond(403,['error'=>'forbidden']);
    verrouCompte($scope);
    entourageTable();
    db()->beginTransaction();
    $q = db()->prepare('SELECT j.id, j.avant, j.apres_hash, j.medias, t.id AS tree_id, t.gedcom
                        FROM dot_journal j JOIN trees t ON t.id = j.tree_id
                        WHERE j.id = ? AND t.user_id = ? AND j.annule_at IS NULL FOR UPDATE');
    $q->execute([(int) ($body['id'] ?? 0), $scope]);
    $j = $q->fetch() ?: respond(404, ['error' => 'not_found']);
    // modifié depuis (par toi ou par Dot) : on n'écrase rien
    if (!hash_equals($j['apres_hash'], hash('sha256', $j['gedcom']))) {
        respond(409, ['error' => 'changed_since']);
    }
    entourageDetacher($scope,new Gedcom($j['avant']));
    db()->prepare('UPDATE trees SET gedcom = ?, version = version + 1 WHERE id = ?')->execute([$j['avant'], $j['tree_id']]);
    db()->prepare('UPDATE dot_journal SET annule_at = NOW() WHERE id = ?')->execute([$j['id']]);
    $fichiers = [];
    foreach (json_decode($j['medias'], true) ?: [] as $chemin) {
        $fichiers[] = retirerMedia((int) $j['tree_id'], $chemin);
    }
    db()->commit();
    foreach (array_filter($fichiers) as $nom) {
        effacerFichier($nom);
    }
}

$q = db()->prepare('SELECT login, enabled, last_used_at FROM assistants WHERE owner_id = ?');
$q->execute([$userId]);
$acces = $q->fetch() ?: null;
$q = db()->prepare('SELECT j.id, j.created_at, j.resume, j.annule_at FROM dot_journal j
                    JOIN trees t ON t.id = j.tree_id WHERE t.user_id = ? ORDER BY j.id DESC LIMIT 50');
$q->execute([$scope]);
respond(200, ['acces' => $acces, 'secrets' => $secrets ?: null, 'journal' => $q->fetchAll()]);
