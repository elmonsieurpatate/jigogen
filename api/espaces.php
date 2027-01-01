<?php
declare(strict_types=1);
require __DIR__.'/espaces_lib.php';
$user=requireUser();$uid=(int)$user['id'];
session_write_close();
if($_SERVER['REQUEST_METHOD']==='GET'){
    $resultat=['espaces'=>listeEspaces($uid)];
    if(isset($_GET['membres'])){
        $e=espacePour($user,false,true);
        $resultat['membres']=membresEspace($e['id']);
    }
    respond(200,$resultat);
}
$b=postBody();$action=field($b,'action');
if($action==='creer')respond(201,['espace'=>creerEspace($uid,$b['nom']??null)]);
$e=espacePour($user,true,true);$scope=$e['id'];verrouCompte($scope);
if($action==='renommer'){
    db()->prepare('UPDATE tree_spaces SET name=? WHERE scope_id=?')->execute([nomEspace($b['nom']??null),$scope]);
}elseif($action==='inviter'){
    $role=field($b,'role');
    if(!in_array($role,['editor','reader'],true))respond(422,['error'=>'invalid_role']);
    $q=db()->prepare("SELECT id,email,status FROM users WHERE email=? AND status<>'space'");
    $q->execute([strtolower(trim(field($b,'email')))]);$m=$q->fetch();
    if(!$m||!compteActif($m)||(int)$m['id']===$uid)respond(422,['error'=>'invalid_member','message'=>'Ce compte actif doit déjà exister et être différent du vôtre.']);
    db()->prepare('INSERT INTO tree_members(scope_id,member_id,role) VALUES(?,?,?) ON DUPLICATE KEY UPDATE role=VALUES(role)')->execute([$scope,(int)$m['id'],$role]);
}elseif($action==='retirer'){
    if(!is_int($b['membre']??null))respond(422,['error'=>'invalid_member']);
    db()->prepare('DELETE FROM tree_members WHERE scope_id=? AND member_id=?')->execute([$scope,$b['membre']]);
}else respond(422,['error'=>'unknown_action']);
respond(200,['espaces'=>listeEspaces($uid),'membres'=>membresEspace($scope)]);
