<?php
declare(strict_types=1);
require_once __DIR__ . '/suivi_lib.php';
require_once __DIR__ . '/arbres.php';
require_once __DIR__ . '/gedcom.php';

// Personnes observées pendant les recherches : ce registre est indépendant du GEDCOM.
const ENTOURAGE_TYPES = ['cohabitant','employeur','domestique','voisin','temoin','parrain','marraine','parent','enfant','conjoint','frere_soeur','autre'];
const ENTOURAGE_CERTITUDES = ['atteste','probable','a_verifier'];
const ENTOURAGE_SITUATIONS = ['','celibataire','marie','veuf','divorce','separe','autre'];
function entourageTable(): void
{
    db()->exec("CREATE TABLE IF NOT EXISTS entourage (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id INT UNSIGNED NOT NULL,
        fiche MEDIUMTEXT NOT NULL,
        version INT UNSIGNED NOT NULL DEFAULT 1,
        KEY (user_id),
        FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}
function entourageTexte(mixed $v,int $max=200): string
{
    if(!is_string($v)||mb_strlen($v)>$max||str_contains($v,"\0"))throw new NoteErreur('Champ invalide ou trop long.');
    return trim($v);
}
function entourageLireLigne(array $r): array
{
    return ['id'=>(int)$r['id'],'version'=>(int)$r['version']]+json_decode($r['fiche'],true,16,JSON_THROW_ON_ERROR);
}
function listeEntourage(int $uid): array
{
    $q=db()->prepare('SELECT id,version,fiche FROM entourage WHERE user_id=? ORDER BY id');
    $q->execute([$uid]);return array_map('entourageLireLigne',$q->fetchAll());
}
function unEntourage(int $uid,mixed $id): array
{
    if(!is_int($id)||$id<1)throw new NoteErreur('Fiche introuvable.',404);
    $q=db()->prepare('SELECT id,version,fiche FROM entourage WHERE user_id=? AND id=?');
    $q->execute([$uid,$id]);$r=$q->fetch();
    return $r?entourageLireLigne($r):throw new NoteErreur('Fiche introuvable.',404);
}
function entourageVersion(array $ancien,array $b): void
{
    if(!is_int($b['version']??null)||$b['version']!==$ancien['version'])throw new NoteErreur('Cette fiche a changé. Rechargez-la avant de modifier.',409);
}
/** Référence validée sur l'arbre de CE compte uniquement. */
function entourageRef(?Gedcom $g,mixed $id,string $tag): ?string
{
    if($id===null||$id==='')return null;
    if(!is_string($id)||!preg_match('~^@[^@\s]{1,30}@$~D',$id)||!$g?->existe($id,$tag))throw new NoteErreur('Référence introuvable dans cet arbre.');
    return $id;
}
function entourageNom(?Gedcom $g,?string $ref,string $tag): string
{
    if(!$ref||!$g?->existe($ref))return '';
    $l=$g->lignes($ref);$b=Gedcom::blocs($l,1,$tag);
    return $b?str_replace('/','',Gedcom::texteDe($l,$b[0][0])):$ref;
}
/** Les dates sont des observations historiques libres, pas des dates de filiation. */
function entourageLien(int $uid,array $b,?Gedcom $g,int $id=0): array
{
    $personne=entourageRef($g,$b['personne']??null,'INDI');
    $proche=$b['proche']??null;
    if($proche!==null){$p=unEntourage($uid,$proche);if($p['id']===$id||!empty($p['archive']))throw new NoteErreur('Profil associé invalide.');}
    if($personne&&$proche)throw new NoteErreur('Choisissez une seule personne pour ce lien.');
    $dossier=$b['dossier']??null;
    if($dossier!==null){
        if(!is_int($dossier)||$dossier<1)throw new NoteErreur('Dossier introuvable.');
        $d=unSuivi($uid,$dossier);
        if($d['genre']!=='dossier'||(int)$d['corbeille'])throw new NoteErreur('Dossier introuvable.');
    }
    if(!$personne&&!$proche&&!$dossier)throw new NoteErreur('Choisissez une personne ou un dossier de recherche.');
    $type=$b['type']??'autre';$cert=$b['certitude']??'a_verifier';
    if(!in_array($type,ENTOURAGE_TYPES,true)||!in_array($cert,ENTOURAGE_CERTITUDES,true))throw new NoteErreur('Type de lien ou certitude invalide.');
    $source=entourageRef($g,$b['source']??null,'SOUR');$media=entourageRef($g,$b['media']??null,'OBJE');
    return ['personne'=>$personne,'proche'=>$proche,'dossier'=>$dossier,'type'=>$type,'certitude'=>$cert,
        'date'=>entourageTexte($b['date']??'',100),'lieu'=>entourageTexte($b['lieu']??''),'notes'=>entourageTexte($b['notes']??'',5000),
        'source'=>$source,'media'=>$media,
        'nomPersonne'=>entourageNom($g,$personne,'NAME'),'titreSource'=>entourageNom($g,$source,'TITL'),'titreMedia'=>entourageNom($g,$media,'TITL')];
}
function entourageChamps(array $b): array
{
    $r=[];
    foreach(['prenom'=>120,'nom'=>150,'naissance'=>100,'deces'=>100,'metier'=>200,'domiciles'=>2000,'notes'=>10000] as $k=>$max)
        if(array_key_exists($k,$b))$r[$k]=entourageTexte($b[$k],$max);
    if(array_key_exists('situation',$b))$r['situation']=in_array($b['situation'],ENTOURAGE_SITUATIONS,true)?$b['situation']:throw new NoteErreur('Situation familiale inconnue.');
    return $r;
}
function entourageSauver(int $uid,array $r): array
{
    $id=$r['id'];$version=$r['version'];unset($r['id'],$r['version']);
    $q=db()->prepare('UPDATE entourage SET fiche=?,version=version+1 WHERE user_id=? AND id=? AND version=?');
    $q->execute([json_encode($r,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$uid,$id,$version]);
    if($q->rowCount()!==1)throw new NoteErreur('La fiche a changé. Rechargez-la.',409);
    return unEntourage($uid,$id);
}
function ecrireEntourage(int $uid,array $b): array
{
    $arbre=arbreDe($uid);$g=$arbre?new Gedcom($arbre['gedcom']):null;
    $action=$b['action']??'';
    $l=is_array($b['lien']??null)?$b['lien']:[];
    $refs=in_array($action,['creer','lien.ajouter','lien.modifier'],true)&&(!empty($l['personne'])||!empty($l['source'])||!empty($l['media']))||$action==='rattacher'&&!empty($b['personne']);
    if($refs&&(!is_int($b['versionArbre']??null)||$b['versionArbre']!==(int)($arbre['version']??0)))throw new NoteErreur('L’arbre a changé. Rechargez-le avant de rattacher une référence.',409);
    if($action==='creer'){
        $q=db()->prepare('SELECT COUNT(*) FROM entourage WHERE user_id=?');$q->execute([$uid]);
        if((int)$q->fetchColumn()>=1000)throw new NoteErreur('Limite de 1 000 profils de recherche.',413);
        $r=entourageChamps($b)+array_fill_keys(['prenom','nom','naissance','deces','metier','situation','domiciles','notes'],'');
        if($r['prenom']===''&&$r['nom']==='')throw new NoteErreur('Indiquez un prénom ou un nom.');
        $r['liens']=[entourageLien($uid,is_array($b['lien']??null)?$b['lien']:[],$g)];$r['archive']=false;$r['integration']=null;
        $q=db()->prepare('INSERT INTO entourage(user_id,fiche) VALUES (?,?)');
        $q->execute([$uid,json_encode($r,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
        return unEntourage($uid,(int)db()->lastInsertId());
    }
    $r=unEntourage($uid,$b['id']??null);entourageVersion($r,$b);
    if($action==='modifier'){
        $r=entourageChamps($b)+$r;
        if($r['prenom']===''&&$r['nom']==='')throw new NoteErreur('Indiquez un prénom ou un nom.');
    }elseif($action==='lien.ajouter'||$action==='lien.modifier'){
        if(!is_array($b['lien']??null))throw new NoteErreur('Lien attendu.');
        $l=entourageLien($uid,$b['lien'],$g,$r['id']);
        if($action==='lien.ajouter'){
            if(count($r['liens'])>=100)throw new NoteErreur('Limite de liens atteinte.',413);
            if(in_array($l,$r['liens'],true))throw new NoteErreur('Ce lien existe déjà.');
            $r['liens'][]=$l;
        }else{
            $i=$b['index']??null;if(!is_int($i)||!isset($r['liens'][$i]))throw new NoteErreur('Lien introuvable.');
            $r['liens'][$i]=$l;
        }
    }elseif($action==='lien.retirer'){
        $i=$b['index']??null;if(!is_int($i)||!isset($r['liens'][$i]))throw new NoteErreur('Lien introuvable.');
        array_splice($r['liens'],$i,1);
    }elseif($action==='archiver'||$action==='restaurer'){
        $r['archive']=$action==='archiver';
    }elseif($action==='rattacher'){
        // Identité explicitement choisie par le propriétaire. Aucun événement, individu ou lien familial n'est créé.
        $ref=entourageRef($g,$b['personne']??null,'INDI');
        $r['integration']=$ref?['personne'=>$ref,'nomPersonne'=>entourageNom($g,$ref,'NAME')]:null;
    }else throw new NoteErreur('Action entourage inconnue.');
    return entourageSauver($uid,$r);
}
/** Les identifiants d'un arbre remplacé ne doivent jamais être réutilisés comme liens.
 * Les libellés, dates et notes sont conservés. Quand $g est fourni, seuls les refs disparues sont détachées.
 * Appel pendant la transaction d'écriture de l'arbre, sans DDL. */
function entourageDetacher(int $uid,?Gedcom $g=null): void
{
    $valides=$g?array_map(fn($tag)=>array_fill_keys($g->ids($tag),true),['personne'=>'INDI','source'=>'SOUR','media'=>'OBJE']):[];
    foreach(listeEntourage($uid) as $r){
        $avant=$r;
        foreach($r['liens'] as &$l)foreach(['personne'=>'INDI','source'=>'SOUR','media'=>'OBJE'] as $k=>$tag){
            if($l[$k]&&!isset($valides[$k][$l[$k]]))$l[$k]=null;
        }
        unset($l);
        $ref=$r['integration']['personne']??null;
        if($ref&&!isset($valides['personne'][$ref]))$r['integration']['personne']=null;
        if($avant!==$r)entourageSauver($uid,$r);
    }
}
