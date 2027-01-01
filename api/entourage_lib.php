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
    if($id){$sujet=unEntourage($uid,$id)['integration']['personne']??null;$autre=$personne?:($proche?($p['integration']['personne']??null):null);if($sujet&&$autre===$sujet)throw new NoteErreur('Une personne ne peut pas être liée à elle-même.');}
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

/** Une fiche de recherche donne une vraie fiche individuelle. Les observations
 * restent des relations documentées, jamais des liens de filiation GEDCOM. */
function entourageOperationsPersonne(array $r,Gedcom $g,string $ref,bool $hors): array
{
    $cert=['atteste'=>'Prouvée','probable'=>'Probable','a_verifier'=>'À vérifier'];
    $champs=['prenom'=>$r['prenom'],'nom'=>$r['nom'],'sexe'=>$r['sexe']];
    if($r['nomNaissance']!=='')$champs['nom_naissance']=$r['nomNaissance'];
    if($r['metier']!=='')$champs['profession']=$r['metier'];
    if($r['vie']==='vivant')$champs['vivant']='oui';
    $fiche=['op'=>'fiche.definir','id'=>$ref,'alias'=>$r['alias'],'certitude'=>$cert[$r['certitudeIdentite']]??'À vérifier'];
    if($hors){
        if(($r['situation']??'')!=='')$fiche['situation']=$r['situation'];
        // Le champ domicile de la fiche est sur une ligne ; le détail historique
        // reste intégral dans le résumé et le dossier de recherche.
        $domicile=trim(preg_replace('~[\x00-\x1F]+~u',' · ',$r['domiciles']??''));
        if($domicile!==''&&mb_strlen($domicile)<=250&&!str_starts_with($domicile,'@'))$fiche['domicile']=$domicile;
        // Le dossier d'origine conserve la transcription complète et les preuves.
        $resume=trim(implode("\n\n",array_filter([$r['domiciles']??'',$r['notes']??''])));
        if($resume!=='')$fiche['resume']=$resume;
    }
    $ops=[['op'=>'personne.creer','ref'=>$ref,'champs'=>$champs,'categorie'=>$hors?'entourage':'famille'],$fiche];
    foreach(['Naissance'=>'BIRT','Deces'=>'DEAT'] as $k=>$tag){
        $brut=(string)($r[strtolower($k)]??'');$date='';
        try{$date=entourageDateCanonique($brut);}catch(NoteErreur){/* Libellé ancien conservé dans le dossier. */}
        $lieu=$r['lieu'.$k];$source=entourageRef($g,$r['source'.$k],'SOUR');
        if($date!==''||$lieu!==''||$source||$tag==='DEAT'&&$r['vie']==='decede'){
            $op=['op'=>'evenement.definir','cible'=>$ref,'type'=>$tag,'date'=>$date,'lieu'=>$lieu,'certitude'=>$cert[$r['certitude'.$k]]??'À vérifier'];
            if($source)$op['source']=$source;
            $ops[]=$op;
        }
    }
    return $ops;
}

/** Ajoute seulement les raccourcis des preuves ; le fichier et son classement
 * d'origine, ses autres destinataires et ses citations restent inchangés. */
function entourageAssocierPreuves(int $uid,array $r,string $id,Gedcom $g,array &$classement): void
{
    $refs=[];
    foreach(['sourceNaissance','sourceDeces'] as $k)if($r[$k]??null)$refs['s'.$r[$k]]=$r[$k];
    foreach($r['liens'] as $l)foreach(['source'=>'s','media'=>'o'] as $k=>$pre)if($l[$k]??null)$refs[$pre.$l[$k]]=$l[$k];
    foreach($refs as $cle=>$ref){
        if(!$g->existe($ref,$cle[0]==='s'?'SOUR':'OBJE'))continue;
        $ancien=$classement[$cle]['personnes']??[];
        if(in_array($id,$ancien,true))continue;
        $personnes=array_values(array_unique([...$ancien,$id]));
        classer($uid,['cle'=>$cle,'personnes'=>$personnes]);$classement[$cle]['personnes']=$personnes;
    }
}

/** Appelé sous le verrou du compte dans une transaction. Une seule version
 * GEDCOM par lot, avec sauvegarde. Aucun dossier de recherche n'est supprimé. */
function entourageMaterialiserProfils(int $uid,array $arbre,array $profils,bool $hors): array
{
    $g=new Gedcom($arbre['gedcom']);$o=new Operations($g,true,referenceDuCompte($uid));$sauves=[];
    $classement=$hors?listeClassement($uid):[];
    foreach($profils as $r){
        if(!empty($r['archive'])||!empty($r['integration']['personne']))throw new NoteErreur('Cette fiche est déjà rattachée ou archivée.',409);
        $ref='entourage'.$r['id'];
        try{$ids=$o->appliquer(entourageOperationsPersonne($r,$o->g,$ref,$hors));}catch(OpErreur $e){throw new NoteErreur($e->getMessage());}
        $id=$ids[$ref];$r['integration']=['personne'=>$id,'nomPersonne'=>entourageNom($o->g,$id,'NAME')];
        if($hors)entourageAssocierPreuves($uid,$r,$id,$o->g,$classement);
        $sauves[]=entourageSauver($uid,$r);
    }
    if($sauves){$neuf=$o->g->texte();if(strlen($neuf)>MAX_GEDCOM)throw new NoteErreur('Arbre trop gros.',413);
        garderVersion((int)$arbre['id'],$arbre['gedcom']);db()->prepare('UPDATE trees SET gedcom=?,version=version+1 WHERE id=?')->execute([$neuf,$arbre['id']]);}
    return $sauves;
}
function entourageVerifieArbre(int $uid,array $b): array
{
    $arbre=arbreDe($uid,true)??throw new NoteErreur('Aucun arbre.',409);
    if(!is_int($b['versionArbre']??null)||$b['versionArbre']!==(int)$arbre['version'])throw new NoteErreur('L’arbre a changé. Rechargez la fiche.',409);
    return $arbre;
}
function entourageIntegrer(int $uid,array $b): array
{
    db()->beginTransaction();
    try{$arbre=entourageVerifieArbre($uid,$b);$r=unEntourage($uid,$b['id']??null);entourageVersion($r,$b);
        $sauve=entourageMaterialiserProfils($uid,$arbre,[$r],($b['action']??'')==='materialiser')[0];db()->commit();return $sauve;
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
}
function entourageMaterialiserTous(int $uid,array $b): array
{
    $versions=$b['profils']??null;
    if(!is_array($versions)||!array_is_list($versions)||count($versions)>100)throw new NoteErreur('Lot de profils invalide.');
    db()->beginTransaction();
    try{$arbre=entourageVerifieArbre($uid,$b);$profils=[];
        foreach($versions as $v){if(!is_array($v))throw new NoteErreur('Profil invalide.');$r=unEntourage($uid,$v['id']??null);entourageVersion($r,$v);
            if(isset($profils[$r['id']]))throw new NoteErreur('Profil en double.');$profils[$r['id']]=$r;}
        $sauves=entourageMaterialiserProfils($uid,$arbre,array_values($profils),true);db()->commit();return ['profils'=>$sauves,'total'=>count($sauves)];
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
}

/** Une observation a un sujet et plusieurs destinataires possibles. Les deux
 * extrémités sont des INDI : aucune génération ni filiation n'est modifiée. */
function entourageLierPersonnes(int $uid,array $b): array
{
    $cibles=$b['personnes']??null;$lien=$b['lien']??null;
    if(!is_array($cibles)||!array_is_list($cibles)||!$cibles||count($cibles)>30||!is_array($lien))throw new NoteErreur('Choisissez une ou plusieurs personnes.');
    db()->beginTransaction();
    try{$arbre=entourageVerifieArbre($uid,$b);$g=new Gedcom($arbre['gedcom']);$sujet=entourageRef($g,$b['sujet']??null,'INDI');
        if(!$sujet)throw new NoteErreur('Personne de départ manquante.');
        $cibles=array_values(array_unique(array_map(fn($id)=>entourageRef($g,$id,'INDI'),$cibles)));
        if(in_array(null,$cibles,true)||in_array($sujet,$cibles,true))throw new NoteErreur('Une personne ne peut pas être liée à elle-même.');
        $r=null;foreach(listeEntourage($uid) as $p)if(empty($p['archive'])&&($p['integration']['personne']??null)===$sujet){$r=$p;break;}
        if(!$r){$o=new Operations($g);$ch=$o->champs($sujet);$r=['prenom'=>$ch['prenom'],'nom'=>$ch['nom'],'sexe'=>$ch['sexe'],'integration'=>['personne'=>$sujet,'nomPersonne'=>entourageNom($g,$sujet,'NAME')], 'liens'=>[],'archive'=>false]+entourageDefauts()+array_fill_keys(['naissance','deces','metier','situation','domiciles','notes'],'');
            $q=db()->prepare('INSERT INTO entourage(user_id,fiche) VALUES (?,?)');$q->execute([$uid,json_encode($r,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);$r=unEntourage($uid,(int)db()->lastInsertId());}
        foreach($cibles as $cible){$neuf=entourageLien($uid,['personne'=>$cible,'proche'=>null]+$lien,$g,$r['id']);
            if(in_array($neuf,$r['liens'],true))continue;if(count($r['liens'])>=100)throw new NoteErreur('Limite de liens atteinte.',413);$r['liens'][]=$neuf;}
        $classement=listeClassement($uid);foreach(array_unique([$sujet,...$cibles]) as $id){entourageAssocierPreuves($uid,['liens'=>[$lien]],$id,$g,$classement);}
        $sauve=entourageSauver($uid,$r);db()->commit();return $sauve;
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}
}
function ecrireEntourage(int $uid,array $b): array
{
    $arbre=arbreDe($uid);$g=$arbre?new Gedcom($arbre['gedcom']):null;
    $action=$b['action']??'';
    if(in_array($action,['integrer','materialiser'],true))return entourageIntegrer($uid,$b);
    if($action==='materialiser.tous')return entourageMaterialiserTous($uid,$b);
    if($action==='lier.personnes')return entourageLierPersonnes($uid,$b);
    $l=is_array($b['lien']??null)?$b['lien']:[];
    $refs=in_array($action,['creer','lien.ajouter','lien.modifier'],true)&&(!empty($l['personne'])||!empty($l['source'])||!empty($l['media']))||$action==='rattacher'&&!empty($b['personne'])||in_array($action,['creer','modifier'],true)&&(!empty($b['sourceNaissance'])||!empty($b['sourceDeces']));
    if($refs&&(!is_int($b['versionArbre']??null)||$b['versionArbre']!==(int)($arbre['version']??0)))throw new NoteErreur('L’arbre a changé. Rechargez-le avant de rattacher une référence.',409);
    if($action==='creer'){
        $q=db()->prepare('SELECT COUNT(*) FROM entourage WHERE user_id=?');$q->execute([$uid]);
        if((int)$q->fetchColumn()>=1000)throw new NoteErreur('Limite de 1 000 profils de recherche.',413);
        $r=entourageChamps($b,$g)+entourageDefauts()+array_fill_keys(['prenom','nom','naissance','deces','metier','situation','domiciles','notes'],'');
        if($r['prenom']===''&&$r['nom']==='')throw new NoteErreur('Indiquez un prénom ou un nom.');
        $r['liens']=isset($b['lien'])?[entourageLien($uid,is_array($b['lien'])?$b['lien']:[],$g)]:[];$r['archive']=false;$r['integration']=null;
        if(($b['materialiser']??false)===true){db()->beginTransaction();try{$verrou=entourageVerifieArbre($uid,$b);$q=db()->prepare('INSERT INTO entourage(user_id,fiche) VALUES (?,?)');$q->execute([$uid,json_encode($r,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)]);$neuf=unEntourage($uid,(int)db()->lastInsertId());$sauve=entourageMaterialiserProfils($uid,$verrou,[$neuf],true)[0];db()->commit();return $sauve;}catch(Throwable $e){if(db()->inTransaction())db()->rollBack();throw $e;}}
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
