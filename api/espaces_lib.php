<?php
declare(strict_types=1);
require_once __DIR__ . '/lib.php';

// Une portée de données par arbre. Le stockage historique indexé par user_id
// est conservé sans déplacement ni réécriture : le premier espace a la même
// portée que son compte, les suivants ont une identité de stockage non
// connectable (status=space). Seules les ACL ci-dessous donnent accès à cette
// portée ; une identité de stockage n'est jamais un compte authentifiable.
const GEDCOM_VIDE = "0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 TRLR\n";

function espacePrincipal(int $uid): void
{
    db()->prepare("INSERT IGNORE INTO tree_spaces(scope_id,owner_id,name)
        SELECT id,id,'Mon arbre' FROM users WHERE id=? AND status <> 'space'")->execute([$uid]);
}

/** Une sélection explicite, liée à l'URL de l'onglet, jamais à la session. */
function espaceDemande(int $defaut, string $entete='HTTP_X_GENEA_SPACE'): int
{
    $h=$_SERVER[$entete]??null;
    $q=$_GET['arbre']??null;
    if($h!==null&&$q!==null&&$h!==$q)respond(400,['error'=>'invalid_space']);
    $v=$h??$q;
    if($v===null)return $defaut;
    if(!is_string($v)||!preg_match('~^[1-9][0-9]{0,9}$~D',$v)||(int)$v>4294967295)respond(400,['error'=>'invalid_space']);
    return (int)$v;
}

/** Résolution serveur pour toute lecture ET toute écriture. Aucun repli
 * silencieux sur le premier arbre si l'espace sélectionné est interdit. */
function droitEspace(int $uid,int $scope): ?array
{
    if($scope===$uid)espacePrincipal($uid);
    $q=db()->prepare("SELECT s.scope_id,s.owner_id,s.name,u.email,u.status,
        CASE WHEN s.owner_id=? THEN 'owner' ELSE m.role END AS role
        FROM tree_spaces s JOIN users u ON u.id=s.owner_id
        LEFT JOIN tree_members m ON m.scope_id=s.scope_id AND m.member_id=?
        WHERE s.scope_id=?");
    $q->execute([$uid,$uid,$scope]);$r=$q->fetch();
    return $r&&compteActif($r)&&in_array($r['role'],['owner','editor','reader'],true)
        ? ['id'=>(int)$r['scope_id'],'owner'=>(int)$r['owner_id'],'nom'=>$r['name'],'role'=>$r['role']] : null;
}

function espacePour(array $user,bool $ecriture=false,bool $proprietaire=false): array
{
    $uid=(int)$user['id'];$scope=espaceDemande($uid);
    // Pour les images/exports téléchargés par URL, le compte attendu reste
    // distinct de la portée de l'arbre.
    if(isset($_GET['compte'])&&($_GET['compte']!==(string)$uid))respond(401,['error'=>'not_logged_in']);
    $e=droitEspace($uid,$scope)??respond(403,['error'=>'forbidden','message'=>'Cet arbre ne vous est pas accessible.']);
    if(($ecriture&&$e['role']==='reader')||($proprietaire&&$e['role']!=='owner'))respond(403,['error'=>'forbidden','message'=>'Vous n’avez pas le droit de modifier cet arbre.']);
    if($ecriture){
        session_write_close();
        verrouCompte($scope);
        $e=droitEspace($uid,$scope)??respond(403,['error'=>'forbidden']);
        if($e['role']==='reader'||($proprietaire&&$e['role']!=='owner'))respond(403,['error'=>'forbidden']);
    }
    return $e;
}
function requireEspace(bool $proprietaire=false): array
{
    return espacePour(requireUser(),$_SERVER['REQUEST_METHOD']==='POST',$proprietaire);
}
function listeEspaces(int $uid): array
{
    espacePrincipal($uid);
    $q=db()->prepare("SELECT s.scope_id,s.owner_id,s.name,
        CASE WHEN s.owner_id=? THEN 'owner' ELSE m.role END AS role,
        t.id AS tree_id FROM tree_spaces s JOIN users u ON u.id=s.owner_id
        LEFT JOIN tree_members m ON m.scope_id=s.scope_id AND m.member_id=?
        LEFT JOIN trees t ON t.user_id=s.scope_id
        WHERE (s.owner_id=? OR m.member_id IS NOT NULL) AND (u.status='active' OR u.email=?)
        ORDER BY s.scope_id<>?,s.name,s.scope_id");
    $q->execute([$uid,$uid,$uid,strtolower((string)(config()['admin_email']??'')),$uid]);
    return array_map(fn($r)=>['id'=>(int)$r['scope_id'],'nom'=>$r['name'],'role'=>$r['role'],'principal'=>(int)$r['scope_id']===$uid,'existe'=>$r['tree_id']!==null],$q->fetchAll());
}
function nomEspace(mixed $nom): string
{
    if(!is_string($nom)||trim($nom)===''||mb_strlen(trim($nom))>100)respond(422,['error'=>'invalid_space','message'=>'Donnez un nom de 1 à 100 caractères.']);
    return trim($nom);
}
function creerEspace(int $uid,mixed $nom): array
{
    $nom=nomEspace($nom);verrouCompte($uid);
    espacePrincipal($uid);
    $q=db()->prepare('SELECT COUNT(*) FROM tree_spaces WHERE owner_id=?');$q->execute([$uid]);
    if((int)$q->fetchColumn()>=100)respond(422,['error'=>'quota','message'=>'100 arbres maximum par compte.']);
    db()->beginTransaction();
    try{
        db()->prepare("INSERT INTO users(email,password_hash,status,settings) VALUES (?,?,'space',?)")
            ->execute(['space-'.bin2hex(random_bytes(16)).'@invalid.local',password_hash(bin2hex(random_bytes(32)),PASSWORD_DEFAULT),json_encode(['visibilite'=>'prive'])]);
        $scope=(int)db()->lastInsertId();
        db()->prepare('INSERT INTO tree_spaces(scope_id,owner_id,name) VALUES (?,?,?)')->execute([$scope,$uid,$nom]);
        db()->prepare("INSERT INTO trees(user_id,filename,gedcom) VALUES (?,'arbre.ged',?)")->execute([$scope,GEDCOM_VIDE]);
        db()->commit();
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
    return ['id'=>$scope,'nom'=>$nom,'role'=>'owner','principal'=>false,'existe'=>true];
}
function membresEspace(int $scope): array
{
    $q=db()->prepare("SELECT u.id,u.email,m.role FROM tree_members m JOIN users u ON u.id=m.member_id WHERE m.scope_id=? AND u.status<>'space' ORDER BY u.email");
    $q->execute([$scope]);
    return array_map(fn($r)=>['id'=>(int)$r['id'],'email'=>$r['email'],'role'=>$r['role']],$q->fetchAll());
}
