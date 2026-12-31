<?php
declare(strict_types=1);
require_once __DIR__ . '/suivi_lib.php';
require_once __DIR__ . '/arbres.php';
require_once __DIR__ . '/gedcom.php';
require_once __DIR__ . '/dot_ops.php';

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

/** Données ajoutées au registre JSON, sans migration destructive. Les anciennes
 * fiches les obtiennent à la lecture ; aucune certitude n'est déduite. */
function entourageDefauts(): array
{
    return ['sexe'=>'','nomNaissance'=>'','alias'=>'','lieuNaissance'=>'','lieuDeces'=>'','vie'=>'',
        'certitudeIdentite'=>'a_verifier','certitudeNaissance'=>'a_verifier','certitudeDeces'=>'a_verifier',
        'sourceNaissance'=>null,'sourceDeces'=>null,'titreSourceNaissance'=>'','titreSourceDeces'=>''];
}
function entourageDateCanonique(string $v): string
{
    $v=trim($v);if($v==='')return '';
    $t=mb_strtolower($v);
    $t=strtr($t,['é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','à'=>'a','â'=>'a','ä'=>'a','ù'=>'u','û'=>'u','ü'=>'u','ô'=>'o','ö'=>'o','î'=>'i','ï'=>'i','–'=>'-','—'=>'-']);
    $t=preg_replace('~\s+~u',' ',$t);
    $mois=['janvier'=>'JAN','jan'=>'JAN','fevrier'=>'FEB','fev'=>'FEB','feb'=>'FEB','mars'=>'MAR','mar'=>'MAR','avril'=>'APR','avr'=>'APR','apr'=>'APR','mai'=>'MAY','may'=>'MAY','juin'=>'JUN','jun'=>'JUN','juillet'=>'JUL','jul'=>'JUL','aout'=>'AUG','aou'=>'AUG','aug'=>'AUG','septembre'=>'SEP','sep'=>'SEP','octobre'=>'OCT','oct'=>'OCT','novembre'=>'NOV','nov'=>'NOV','decembre'=>'DEC','dec'=>'DEC'];
    $abbr=array_values(array_unique(array_values($mois)));
    $une=function(string $date)use($mois,$abbr):string{
        if(preg_match('~^(\d{3,4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$~D',$date,$m)){
            $an=$m[1];$n=isset($m[2])?(int)$m[2]:0;$j=isset($m[3])?(int)$m[3]:null;
            if(isset($m[2])&&($n<1||$n>12)||$j===0)throw new NoteErreur('Date civile impossible.');
            return trim(($j!==null?$j.' ':'').($n?$abbr[$n-1].' ':'').$an);
        }
        if(preg_match('~^(\d{1,2})[/.](\d{1,2})[/.](\d{3,4})$~D',$date,$m)){
            $j=(int)$m[1];$n=(int)$m[2];if($n<1||$n>12||$j<1)throw new NoteErreur('Date civile impossible.');
            return $j.' '.$abbr[$n-1].' '.$m[3];
        }
        if(preg_match('~^(?:(\d{1,2}|1er) )?([a-z]+) (\d{3,4})$~D',$date,$m)&&isset($mois[$m[2]])){
            if(isset($m[1])&&$m[1]!==''){$j=$m[1]==='1er'?1:(int)$m[1];if(!$j)throw new NoteErreur('Date civile impossible.');return $j.' '.$mois[$m[2]].' '.$m[3];}
            return $mois[$m[2]].' '.$m[3];
        }
        throw new NoteErreur('Date non comprise : utilisez JJ/MM/AAAA, une année, « vers 1861 » ou « entre 1861 et 1866 ».');
    };
    if(preg_match('~^(vers|environ|abt|avant|bef|apres|aft|cal|est) (.+)$~D',$t,$m)){
        $prefix=['vers'=>'ABT','environ'=>'ABT','abt'=>'ABT','avant'=>'BEF','bef'=>'BEF','apres'=>'AFT','aft'=>'AFT','cal'=>'CAL','est'=>'EST'][$m[1]];
        $d=$prefix.' '.$une($m[2]);
    }elseif(preg_match('~^(?:entre|bet) (.+) (?:et|and) (.+)$~D',$t,$m))$d='BET '.$une($m[1]).' AND '.$une($m[2]);
    elseif(preg_match('~^(?:de|from) (.+?) (?:a|to) (.+)$~D',$t,$m))$d='FROM '.$une($m[1]).' TO '.$une($m[2]);
    elseif(preg_match('~^from (.+)$~D',$t,$m))$d='FROM '.$une($m[1]);
    elseif(preg_match('~^(\d{3,4})\s*-\s*(\d{3,4})$~D',$t,$m))$d='BET '.$une($m[1]).' AND '.$une($m[2]);
    else $d=$une($t);
    try{return Operations::verifierDateGedcom($d);}catch(OpErreur $e){throw new NoteErreur($e->getMessage());}
}
function entourageDate(mixed $v,string $ancien=''): string
{
    $v=entourageTexte($v,100);
    if($v!==$ancien)entourageDateCanonique($v);
    return $v; // le libellé original est conservé
}
function entourageLireLigne(array $r): array
{
    return ['id'=>(int)$r['id'],'version'=>(int)$r['version']]+json_decode($r['fiche'],true,16,JSON_THROW_ON_ERROR)+entourageDefauts();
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
function entourageLien(int $uid,array $b,?Gedcom $g,int $id=0,array $ancien=[]): array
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
        'date'=>entourageDate($b['date']??'',(string)($ancien['date']??'')),'lieu'=>entourageTexte($b['lieu']??''),'notes'=>entourageTexte($b['notes']??'',5000),
        'source'=>$source,'media'=>$media,
        'nomPersonne'=>entourageNom($g,$personne,'NAME')?:(!($ancien['personne']??null)?($ancien['nomPersonne']??''):''),'titreSource'=>entourageNom($g,$source,'TITL')?:(!($ancien['source']??null)?($ancien['titreSource']??''):''),'titreMedia'=>entourageNom($g,$media,'TITL')?:(!($ancien['media']??null)?($ancien['titreMedia']??''):'')];
}
function entourageChamps(array $b,?Gedcom $g,array $ancien=[]): array
{
    $r=[];
    foreach(['prenom'=>120,'nom'=>150,'nomNaissance'=>150,'alias'=>250,'lieuNaissance'=>250,'lieuDeces'=>250,'metier'=>200,'domiciles'=>2000,'notes'=>10000] as $k=>$max)
        if(array_key_exists($k,$b))$r[$k]=entourageTexte($b[$k],$max);
    foreach(['naissance','deces'] as $k)if(array_key_exists($k,$b))$r[$k]=entourageDate($b[$k],(string)($ancien[$k]??''));
    if(array_key_exists('situation',$b))$r['situation']=in_array($b['situation'],ENTOURAGE_SITUATIONS,true)?$b['situation']:throw new NoteErreur('Situation familiale inconnue.');
    foreach(['sexe'=>['','M','F','U'],'vie'=>['','vivant','decede'],'certitudeIdentite'=>ENTOURAGE_CERTITUDES,'certitudeNaissance'=>ENTOURAGE_CERTITUDES,'certitudeDeces'=>ENTOURAGE_CERTITUDES] as $k=>$valeurs)
        if(array_key_exists($k,$b))$r[$k]=in_array($b[$k],$valeurs,true)?$b[$k]:throw new NoteErreur('Champ ou certitude inconnue.');
    foreach(['Naissance','Deces'] as $k)if(array_key_exists('source'.$k,$b)){
        $r['source'.$k]=entourageRef($g,$b['source'.$k],'SOUR');
        $r['titreSource'.$k]=entourageNom($g,$r['source'.$k],'TITL')?:((!$r['source'.$k]&&empty($ancien['source'.$k]))?($ancien['titreSource'.$k]??''):'');
    }
    if(array_key_exists('naissance',$r)||array_key_exists('deces',$r)){
        try{$n=entourageDateCanonique($r['naissance']??$ancien['naissance']??'');$d=entourageDateCanonique($r['deces']??$ancien['deces']??'');}
        catch(NoteErreur){$n=$d='';} // date historique inchangée et libre
        if($n&&$d&&preg_match('~^\d|^[A-Z]{3} \d~',$n)&&preg_match('~^\d|^[A-Z]{3} \d~',$d)&&!preg_match('~^(ABT|BEF|AFT|CAL|EST|BET|FROM) ~',$n)&&!preg_match('~^(ABT|BEF|AFT|CAL|EST|BET|FROM) ~',$d)){
            try{Operations::verifierDateGedcom('BET '.$n.' AND '.$d);}catch(OpErreur){throw new NoteErreur('Le décès ne peut pas précéder la naissance.');}
        }
    }
    if(($r['vie']??$ancien['vie']??'')==='vivant'&&(($r['deces']??$ancien['deces']??'')!==''||($r['lieuDeces']??$ancien['lieuDeces']??'')!==''))throw new NoteErreur('Une personne indiquée vivante ne peut pas avoir un décès renseigné.');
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

/** Promotion explicite et atomique. Aucune filiation n'est déduite ; le
 * registre de recherche et toutes ses références restent intacts. */
function entourageIntegrer(int $uid,array $b): array
{
    db()->beginTransaction();
    try{
        $arbre=arbreDe($uid,true)??throw new NoteErreur('Aucun arbre.',409);
        if(!is_int($b['versionArbre']??null)||$b['versionArbre']!==(int)$arbre['version'])throw new NoteErreur('L’arbre a changé. Rechargez la fiche.',409);
        $r=unEntourage($uid,$b['id']??null);entourageVersion($r,$b);
        if(!empty($r['archive'])||!empty($r['integration']['personne']))throw new NoteErreur('Cette fiche est déjà rattachée ou archivée.',409);
        $cert=['atteste'=>'Prouvée','probable'=>'Probable','a_verifier'=>'À vérifier'];
        $champs=['prenom'=>$r['prenom'],'nom'=>$r['nom'],'sexe'=>$r['sexe']];
        if($r['nomNaissance']!=='')$champs['nom_naissance']=$r['nomNaissance'];
        if($r['metier']!=='')$champs['profession']=$r['metier'];
        if($r['vie']==='vivant')$champs['vivant']='oui';
        $ops=[['op'=>'personne.creer','ref'=>'entourageIntegre','champs'=>$champs],
            ['op'=>'fiche.definir','id'=>'entourageIntegre','alias'=>$r['alias'],'certitude'=>$cert[$r['certitudeIdentite']]??'À vérifier']];
        $g=new Gedcom($arbre['gedcom']);
        foreach(['Naissance'=>'BIRT','Deces'=>'DEAT'] as $k=>$tag){
            $brut=(string)($r[strtolower($k)]??'');$date='';
            try{$date=entourageDateCanonique($brut);}catch(NoteErreur){/* Libellé ancien conservé dans la fiche d'entourage. */}
            $lieu=$r['lieu'.$k];$source=entourageRef($g,$r['source'.$k],'SOUR');
            if($date!==''||$lieu!==''||$source||$tag==='DEAT'&&$r['vie']==='decede'){
                $op=['op'=>'evenement.definir','cible'=>'entourageIntegre','type'=>$tag,'date'=>$date,'lieu'=>$lieu,
                    'certitude'=>$cert[$r['certitude'.$k]]??'À vérifier'];
                if($source)$op['source']=$source;
                $ops[]=$op;
            }
        }
        $o=new Operations($g,true);
        try{$ids=$o->appliquer($ops);}catch(OpErreur $e){throw new NoteErreur($e->getMessage());}
        $neuf=$o->g->texte();
        if(strlen($neuf)>MAX_GEDCOM)throw new NoteErreur('Arbre trop gros.',413);
        garderVersion((int)$arbre['id'],$arbre['gedcom']);
        db()->prepare('UPDATE trees SET gedcom=?,version=version+1 WHERE id=?')->execute([$neuf,$arbre['id']]);
        $r['integration']=['personne'=>$ids['entourageIntegre'],'nomPersonne'=>entourageNom($o->g,$ids['entourageIntegre'],'NAME')];
        $sauve=entourageSauver($uid,$r);
        db()->commit();return $sauve;
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
}
function ecrireEntourage(int $uid,array $b): array
{
    $arbre=arbreDe($uid);$g=$arbre?new Gedcom($arbre['gedcom']):null;
    $action=$b['action']??'';
    if($action==='integrer')return entourageIntegrer($uid,$b);
    $l=is_array($b['lien']??null)?$b['lien']:[];
    $refs=in_array($action,['creer','lien.ajouter','lien.modifier'],true)&&(!empty($l['personne'])||!empty($l['source'])||!empty($l['media']))||$action==='rattacher'&&!empty($b['personne'])||in_array($action,['creer','modifier'],true)&&(!empty($b['sourceNaissance'])||!empty($b['sourceDeces']));
    if($refs&&(!is_int($b['versionArbre']??null)||$b['versionArbre']!==(int)($arbre['version']??0)))throw new NoteErreur('L’arbre a changé. Rechargez-le avant de rattacher une référence.',409);
    if($action==='creer'){
        $q=db()->prepare('SELECT COUNT(*) FROM entourage WHERE user_id=?');$q->execute([$uid]);
        if((int)$q->fetchColumn()>=1000)throw new NoteErreur('Limite de 1 000 profils de recherche.',413);
        $r=entourageChamps($b,$g)+entourageDefauts()+array_fill_keys(['prenom','nom','naissance','deces','metier','situation','domiciles','notes'],'');
        if($r['prenom']===''&&$r['nom']==='')throw new NoteErreur('Indiquez un prénom ou un nom.');
        $r['liens']=isset($b['lien'])?[entourageLien($uid,is_array($b['lien'])?$b['lien']:[],$g)]:[];$r['archive']=false;$r['integration']=null;
        $q=db()->prepare('INSERT INTO entourage(user_id,fiche) VALUES (?,?)');
        $q->execute([$uid,json_encode($r,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);
        return unEntourage($uid,(int)db()->lastInsertId());
    }
    $r=unEntourage($uid,$b['id']??null);entourageVersion($r,$b);
    if($action==='modifier'){
        $r=entourageChamps($b,$g,$r)+$r;
        if($r['prenom']===''&&$r['nom']==='')throw new NoteErreur('Indiquez un prénom ou un nom.');
    }elseif($action==='lien.ajouter'||$action==='lien.modifier'){
        if(!is_array($b['lien']??null))throw new NoteErreur('Lien attendu.');
        if($action==='lien.ajouter'){
            $l=entourageLien($uid,$b['lien'],$g,$r['id']);
            if(count($r['liens'])>=100)throw new NoteErreur('Limite de liens atteinte.',413);
            if(in_array($l,$r['liens'],true))throw new NoteErreur('Ce lien existe déjà.');
            $r['liens'][]=$l;
        }else{
            $i=$b['index']??null;if(!is_int($i)||!isset($r['liens'][$i]))throw new NoteErreur('Lien introuvable.');
            $r['liens'][$i]=entourageLien($uid,$b['lien'],$g,$r['id'],$r['liens'][$i]);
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
        foreach(['Naissance','Deces'] as $k){$ref=$r['source'.$k]??null;if($ref&&!isset($valides['source'][$ref]))$r['source'.$k]=null;}
        $ref=$r['integration']['personne']??null;
        if($ref&&!isset($valides['personne'][$ref]))$r['integration']['personne']=null;
        if($avant!==$r)entourageSauver($uid,$r);
    }
}
