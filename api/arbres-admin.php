<?php
declare(strict_types=1);
require __DIR__ . '/arbres.php';
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/menage.php';
require __DIR__ . '/bilans.php';

// Les arbres de tous les comptes, pour l'administrateur.
//   GET                                                  la liste
//   GET  ?ged=3                                          télécharger l'arbre du compte 3
//   POST {"id": 3, "confirmation": "son@adresse"}        l'effacer, le compte reste

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
$admin=requireUser();
if (!isAdmin($admin['email'])) {
    respond(403, ['error' => 'forbidden']);
}
session_write_close();

if (isset($_GET['ged'])) {
    $id = (int) $_GET['ged'];
    $q=db()->prepare("SELECT status FROM users WHERE id=?");$q->execute([$id]);
    if($q->fetchColumn()==='space' && (droitEspace((int)$admin['id'],$id)['role']??'')!=='owner')respond(403,['error'=>'forbidden']);
    $arbre = arbreDe($id) ?? respond(404, ['error' => 'not_found']);
    header('Content-Type: text/plain; charset=utf-8');
    header('Content-Disposition: attachment; filename="arbre_' . $id . '.ged"');
    header('Cache-Control: no-store');
    echo $arbre['gedcom'];
    exit;
}

if ($isPost) {
    $q = db()->prepare('SELECT email FROM users WHERE id = ? AND status <> \'space\'');
    $q->execute([is_int($body['id'] ?? null) ? $body['id'] : 0]);
    $email = $q->fetchColumn() ?: respond(404, ['error' => 'not_found']);
    // le sien se gère depuis l'arbre lui-même, pas d'un bouton ici
    if (isAdmin($email)) {
        respond(409, ['error' => 'admin_account']);
    }
    if (strtolower(trim(field($body, 'confirmation'))) !== strtolower($email)) {
        respond(422, ['error' => 'bad_confirmation']);
    }
    effacerArbre((int) $body['id']);
}

$arbres=array_values(array_filter(bilanComptes(),fn($c)=>$c['arbre']!==null));
$q=db()->query("SELECT s.scope_id,s.name,s.owner_id,o.email,t.gedcom,t.updated_at,t.share_token,
    (SELECT COUNT(*) FROM media m WHERE m.tree_id=t.id) AS fichiers,
    (SELECT COALESCE(SUM(m.size),0) FROM media m WHERE m.tree_id=t.id) AS octets
    FROM tree_spaces s JOIN users o ON o.id=s.owner_id JOIN trees t ON t.user_id=s.scope_id
    WHERE s.scope_id<>s.owner_id ORDER BY o.email,s.name");
foreach($q->fetchAll() as $r){
    $id=(int)$r['scope_id'];$propre=(int)$r['owner_id']===(int)$admin['id'];
    $arbres[]=['id'=>$id,'email'=>$r['email'],'nom'=>$r['name'],'espace'=>true,'admin'=>$propre,
        'arbre'=>['personnes'=>preg_match_all('~^0 @[^@]+@ INDI~m',$r['gedcom']),
        'familles'=>preg_match_all('~^0 @[^@]+@ FAM\b~m',$r['gedcom']),'fichiers'=>(int)$r['fichiers'],
        'octets'=>(int)$r['octets'],'sauvegardes'=>count(sauvegardesDe($id)),
        'partage'=>$r['share_token']!==null,'modifie'=>$r['updated_at']]];
}
respond(200,['arbres'=>$arbres]);
