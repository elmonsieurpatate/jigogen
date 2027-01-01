<?php
declare(strict_types=1);
require_once __DIR__.'/archive.php';
require_once __DIR__.'/espaces_lib.php';
require_once __DIR__.'/gedcom_validation.php';

// Archive portable : aucune identité de compte, ACL, clé ou session.
const FORMAT_ARBRE = 1;
const MAX_PORTABLE = 1024 * 1024 * 1024;
const PORTABLE_TABLES = [
    'media'=>['id','path','stored_name','mime','size','created_at'],
    'notes'=>['id','parent_id','dossier','titre','contenu','avant','version','updated_at'],
    'classement'=>['cle','dossier','corbeille','personnes','description','texte','texte_html'],
    'suivi'=>['id','genre','parent_id','titre','details','statut','personne','echeance','corbeille','updated_at'],
    'entourage'=>['id','fiche','version'],
    'tree_versions'=>['id','gedcom','created_at'],
];
final class ArchiveArbreErreur extends RuntimeException {}
function archiveExiger(bool $ok,string $message): void {if(!$ok)throw new ArchiveArbreErreur($message);}
function archiveRows(string $table,int $scope,int $tree): Generator
{
    $col=implode(',',PORTABLE_TABLES[$table]);$arbre=in_array($table,['media','tree_versions'],true);
    $q=db()->prepare("SELECT $col FROM $table WHERE ".($arbre?'tree_id':'user_id').'=? ORDER BY '.($table==='classement'?'cle':'id'));
    $q->execute([$arbre?$tree:$scope]);while($r=$q->fetch())yield $r;
}
function exporterArbreComplet(string $path,array $espace): void
{
    toutesLesTables();$scope=$espace['id'];$t=arbreDe($scope);
    archiveExiger($t!==null,'Aucun arbre à exporter.');
    $q=db()->prepare('SELECT settings,site_title,logo FROM users WHERE id=?');$q->execute([$scope]);$regRow=$q->fetch();
    $settings=json_decode((string)$regRow['settings'],true)?:[];unset($settings['visibilite']);
    $z=new ZipArchive();archiveExiger($z->open($path,ZipArchive::CREATE|ZipArchive::OVERWRITE)===true,'Impossible de préparer le ZIP.');
    $tmp=[];$hash=[];$total=0;$compte=0;
    $ajouter=function(string $f,string $nom,bool $stocke=false)use($z,&$hash,&$total,&$compte):void{
        archiveExiger(is_file($f),'Document manquant : export refusé.');
        $total+=filesize($f);$compte++;archiveExiger($total<=MAX_PORTABLE&&$compte<MAX_ENTREES,'Archive trop volumineuse.');
        $h=hash_file('sha256',$f);archiveExiger(is_string($h)&&$z->addFile($f,$nom),'Fichier illisible.');$hash[$nom]=$h;
        if($stocke)$z->setCompressionName($nom,ZipArchive::CM_STORE);
    };
    $texte=function(string $nom,string $data)use($path,&$tmp,$ajouter):void{
        $tmp[]=$f=$path.'.'.count($tmp);archiveExiger(file_put_contents($f,$data)===strlen($data),'Écriture partielle.');$ajouter($f,$nom);
    };
    try{
        $texte('arbre.ged',$t['gedcom']);
        $texte('arbre.json',json_encode(['nom'=>$espace['nom'],'filename'=>$t['filename'],'reglages'=>(object)$settings,'marque'=>['titre'=>$regRow['site_title'],'logo'=>$regRow['logo']]],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR));
        foreach(PORTABLE_TABLES as $table=>$colonnes){
            $tmp[]=$f=$path.'.'.count($tmp);$flux=fopen($f,'w');archiveExiger($flux!==false,'Écriture inaccessible.');
            try{foreach(archiveRows($table,$scope,(int)$t['id']) as $row){
                $ligne=json_encode($row,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR)."\n";archiveExiger(fwrite($flux,$ligne)===strlen($ligne),'Écriture partielle.');
                if($table==='media'){$nom=$row['stored_name'];$phys=mediaDir().'/'.$nom;archiveExiger(preg_match(NOM_MEDIA,'media/'.$nom)===1&&is_file($phys)&&filesize($phys)===(int)$row['size'],'Document absent ou incomplet.');$ajouter($phys,'media/'.$nom,true);}
            }}finally{fclose($flux);}
            $ajouter($f,'tables/'.$table.'.jsonl');
        }
        foreach(glob(backupDir($scope).'/*.ged')?:[] as $copie)if(preg_match(NOM_SAUVEGARDE,basename($copie)))$ajouter($copie,'backups/'.basename($copie));
        $manifeste=json_encode(['application'=>'JigoGen-arbre','format'=>FORMAT_ARBRE,'date'=>date('c'),'sha256'=>$hash],JSON_THROW_ON_ERROR);
        archiveExiger($z->addFromString('manifeste.json',$manifeste)&&$z->close(),'Écriture ZIP impossible.');
        archiveExiger(filesize($path)<=MAX_PORTABLE,'Archive trop volumineuse.');
    }finally{foreach($tmp as $f)@unlink($f);}
}
function ouvrirArchiveArbre(string $path): ZipArchive
{
    $z=new ZipArchive();archiveExiger(filesize($path)<=MAX_PORTABLE&&$z->open($path,ZipArchive::CHECKCONS)===true,'Archive illisible ou trop volumineuse.');
    try{
        archiveExiger($z->numFiles<=MAX_ENTREES,'Trop de fichiers.');
        $mstat=$z->statName('manifeste.json');archiveExiger($mstat!==false&&$mstat['size']<=16*1024*1024,'Manifeste absent.');
        $m=json_decode((string)$z->getFromName('manifeste.json'),true,32,JSON_THROW_ON_ERROR);
        archiveExiger(($m['application']??null)==='JigoGen-arbre'&&($m['format']??null)===FORMAT_ARBRE&&is_array($m['sha256']??null),'Ce ZIP n’est pas une archive JigoGen par arbre compatible.');
        $requis=['manifeste.json','arbre.ged','arbre.json',...array_map(fn($t)=>'tables/'.$t.'.jsonl',array_keys(PORTABLE_TABLES))];$noms=[];$total=0;
        for($i=0;$i<$z->numFiles;$i++){
            $s=$z->statIndex($i);$n=$s['name'];$total+=$s['size'];
            archiveExiger(!isset($noms[$n])&&$s['size']>=0&&$total<=MAX_PORTABLE,'Entrée dupliquée ou archive trop volumineuse.');$noms[$n]=true;
            archiveExiger(in_array($n,$requis,true)||preg_match(NOM_MEDIA,$n)||str_starts_with($n,'backups/')&&preg_match(NOM_SAUVEGARDE,substr($n,8)),'Entrée ZIP non autorisée.');
            if($n==='manifeste.json')continue;
            $f=$z->getStream($n);archiveExiger(is_resource($f),'Entrée ZIP illisible.');$sha=hash_init('sha256');$crc=hash_init('crc32b');$lus=0;
            try{while(!feof($f)){$b=fread($f,1024*1024);archiveExiger($b!==false&&($b!==''||feof($f)),'Lecture partielle.');$lus+=strlen($b);archiveExiger($lus<=$s['size'],'Taille falsifiée.');hash_update($sha,$b);hash_update($crc,$b);}}finally{fclose($f);}
            archiveExiger($lus===$s['size']&&hash_final($crc)===sprintf('%08x',$s['crc'])&&is_string($m['sha256'][$n]??null)&&hash_equals($m['sha256'][$n],hash_final($sha)),'Empreinte invalide : archive corrompue.');
        }
        archiveExiger(!array_diff($requis,array_keys($noms))&&!array_diff_key($m['sha256'],$noms)&&count($m['sha256'])===count($noms)-1,'Archive incomplète.');
        return $z;
    }catch(Throwable $e){$z->close();throw $e;}
}
function portableRows(ZipArchive $z,string $table): Generator
{
    $f=$z->getStream('tables/'.$table.'.jsonl');archiveExiger(is_resource($f),'Table manquante.');$n=0;$max=match($table){'notes'=>MAX_NOTES,'suivi'=>MAX_SUIVI,'tree_versions'=>VERSIONS_GARDEES,default=>MAX_ENTREES};
    try{while(($ligne=fgets($f,64*1024*1024))!==false){
        $r=json_decode($ligne,true,32,JSON_THROW_ON_ERROR);$colonnes=PORTABLE_TABLES[$table];
        archiveExiger(is_array($r)&&!array_diff($colonnes,array_keys($r))&&!array_diff(array_keys($r),$colonnes),'Colonnes de table invalides.');
        archiveExiger(++$n<=$max,'Trop d’enregistrements.');yield $r;
    }}finally{fclose($f);}
}
function portableId(mixed $v): int
{
    archiveExiger((is_int($v)||is_string($v)&&preg_match('~^[1-9][0-9]{0,9}$~D',$v))&&(int)$v>0&&(int)$v<=4294967295,'Identifiant invalide.');return (int)$v;
}
function portableMap(mixed $v,array $map): ?int
{
    if($v===null)return null;$id=portableId($v);archiveExiger(isset($map[$id]),'Référence de dossier ou de fiche absente de l’archive.');return $map[$id];
}
function portableInsert(string $table,array $r): int
{
    $c=implode(',',array_keys($r));db()->prepare("INSERT INTO $table ($c) VALUES (".implode(',',array_fill(0,count($r),'?')).')')->execute(array_values($r));return (int)db()->lastInsertId();
}
function portableParent(array $rows): void
{
    foreach($rows as $id=>$p){$vus=[$id=>true];while($p!==null){archiveExiger(isset($rows[$p])||array_key_exists($p,$rows),'Parent absent.');archiveExiger(!isset($vus[$p]),'Cycle de dossiers.');$vus[$p]=true;$p=$rows[$p];}}
}
function portableRef(Gedcom $g,mixed $ref,string $tag,array &$retirees): void
{
    if($ref===null||$ref===''||is_string($ref)&&$g->existe($ref,$tag))return;
    // Le GEDCOM conserve des réservations explicites lors d'une suppression.
    // La projection ignore ces références historiques, mais les jeter détruirait
    // la provenance du document. La copie garde EXACTEMENT les mêmes réservations
    // et associations : un nouvel individu ne pourra donc jamais les récupérer.
    static $cache=null;$cache??=new WeakMap();
    if(!isset($cache[$g])){
        $ids=[];foreach(preg_split('~\r\n|\r|\n~',$g->texte()) as $i=>$ligne){
            if($i>0&&str_starts_with($ligne,'0 '))break;
            if(preg_match('~^1 _JIGO_ID_RETIRE ([^@\s]+)$~D',$ligne,$m))$ids['@'.$m[1].'@']=true;
        }$cache[$g]=$ids;
    }
    if(is_string($ref)&&isset($cache[$g][$ref])&&!$g->existe($ref)){$retirees[$ref]=($retirees[$ref]??0)+1;return;}
    archiveExiger(false,'Référence GEDCOM absente : '.(is_string($ref)?$ref:''));
}
/** Les pièces intégrées dans du HTML gardent une adresse logique indépendante du site/arbre.
 * Les liens d'archives externes ne sont jamais téléchargés ni réécrits. */
function portableHTML(string $html,array $chemins): string
{
    if(trim($html)==='')return '';
    $doc=new DOMDocument();libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="utf-8"?><html><body>'.$html.'</body></html>',LIBXML_NONET);libxml_clear_errors();
    $body=$doc->getElementsByTagName('body')->item(0);if(!$body)return '';
    foreach(['img'=>'src','a'=>'href'] as $tag=>$attribut)foreach($body->getElementsByTagName($tag) as $el){
        $adresse=trim($el->getAttribute($attribut));$u=parse_url($adresse);
        if(!$u||!preg_match('~(?:^|/)api/media\.php$~D',$u['path']??''))continue;
        parse_str($u['query']??'',$params);$p=$params['p']??null;
        if(!is_string($p)||!preg_match('~^media/[A-Za-z0-9._-]{1,100}$~D',$p)||array_diff(array_keys($params),['p','compte','arbre']))continue;
        // Adresse locale canonique/relative : elle doit appartenir à la copie. Pour une
        // ancienne adresse absolue (autre domaine), la présence du chemin dans le ZIP
        // établit que c'est une pièce portable et non un lien externe indépendant.
        if(!isset($chemins[$p])){if(!isset($u['host']))throw new ArchiveArbreErreur('Pièce intégrée absente : '.$p);continue;}
        $el->setAttribute($attribut,'api/media.php?p='.rawurlencode($p));
    }
    $sortie='';foreach($body->childNodes as $n)$sortie.=$doc->saveHTML($n);
    return nettoyer($sortie);
}
/** Une enquête supprimée peut encore contenir des médias. Réserver un vrai ID
 * au nom de la copie, jamais réutiliser un identifiant d'un autre espace. */
function portableEnquete(mixed $v,int $scope,array $suivi,array $genres,array &$archives): int
{
    $id=portableId($v);
    if(!empty($genres[$id]))return portableMap($id,$suivi);
    if(!isset($archives[$id]))$archives[$id]=portableInsert('suivi',['user_id'=>$scope,'genre'=>'dossier','titre'=>'Dossier archivé nº '.$id,'details'=>'Dossier de recherche historique absent de l’archive ; emplacement des documents conservé.','statut'=>'ignore','corbeille'=>0]);
    return $archives[$id];
}
function portableMeta(ZipArchive $z): array
{
    $stat=$z->statName('arbre.ged');archiveExiger($stat['size']<=MAX_GEDCOM,'GEDCOM trop volumineux.');$ged=(string)$z->getFromName('arbre.ged');examinerGedcom($ged);
    archiveExiger($z->statName('arbre.json')['size']<=200000,'Métadonnées trop volumineuses.');$m=json_decode((string)$z->getFromName('arbre.json'),true,32,JSON_THROW_ON_ERROR);
    archiveExiger(is_array($m)&&is_string($m['nom']??null)&&is_string($m['filename']??null)&&mb_strlen($m['filename'])<=255&&is_array($m['reglages']??null),'Métadonnées d’arbre invalides.');
    $marque=$m['marque']??[];archiveExiger(is_array($marque)&&(!isset($marque['titre'])||is_string($marque['titre'])&&mb_strlen($marque['titre'])<=60)&&(!isset($marque['logo'])||is_string($marque['logo'])&&strlen($marque['logo'])<=100000&&($marque['logo']===''||preg_match('~^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$~D',$marque['logo']))),'Logo ou titre invalide.');
    $reg=$m['reglages'];$reg['visibilite']='prive';$g=new Gedcom($ged);$retirees=[];portableRef($g,$reg['moi']??null,'INDI',$retirees);
    archiveExiger(strlen(json_encode($reg,JSON_THROW_ON_ERROR))<=20000,'Réglages trop volumineux.');
    return [$ged,$m,$reg,$g,$retirees];
}

/** Réservations et insertions restent dans la même transaction, fichiers en staging. */
function importerArbreComplet(string $path,int $uid,mixed $nom,?string $receipt=null): array
{
    toutesLesTables();$z=ouvrirArchiveArbre($path);$stage=privateDir().'/portable-'.bin2hex(random_bytes(12));
    $installes=[];$repSauvegarde=null;$bilan=[];
    try{
        archiveExiger(mkdir($stage,0700),'Espace temporaire inaccessible.');
        [$ged,$m,$reg,$g,$retirees]=portableMeta($z);$nom=trim(is_string($nom)&&trim($nom)!==''?$nom:$m['nom']);
        archiveExiger($nom!==''&&mb_strlen($nom)<=100,'Nom d’arbre invalide.');
        $fichiers=[];$chemins=[];$taille=0;$finfo=new finfo(FILEINFO_MIME_TYPE);
        foreach(portableRows($z,'media') as $r){
            $id=portableId($r['id']);$ancien=$r['stored_name'];$p=$r['path'];$size=$r['size'];$mime=$r['mime'];
            archiveExiger(is_string($ancien)&&preg_match(NOM_MEDIA,'media/'.$ancien)===1&&is_string($p)&&preg_match('~^media/[A-Za-z0-9._-]{1,100}$~D',$p)&&is_string($mime)&&isset(TYPES[$mime]),'Média invalide.');
            archiveExiger(!isset($chemins[$p])&&!isset($fichiers[$ancien]),'Média dupliqué.');
            $stat=$z->statName('media/'.$ancien);archiveExiger($stat!==false&&is_numeric($size)&&(int)$size===$stat['size']&&(int)$size>0&&(int)$size<=MAX_FICHIER,'Média absent ou taille incorrecte.');
            $taille+=(int)$size;archiveExiger($taille<=MAX_PAR_ARBRE,'Quota de fichiers dépassé.');
            extraire($z,'media/'.$ancien,$stage.'/'.$ancien);archiveExiger($finfo->file($stage.'/'.$ancien)===$mime,'Type de document incohérent.');
            $r['stored_name']=bin2hex(random_bytes(16));unset($r['id']);$fichiers[$ancien]=$r;$chemins[$p]=true;
        }
        $bilan['medias']=count($fichiers);$copies=[];
        for($i=0;$i<$z->numFiles;$i++){
            $n=$z->getNameIndex($i);if(preg_match(NOM_MEDIA,$n,$x))archiveExiger(isset($fichiers[$x[1]]),'Média non répertorié.');
            if(str_starts_with($n,'backups/')){$f=basename($n);archiveExiger($z->statName($n)['size']<=MAX_GEDCOM,'Sauvegarde GEDCOM trop volumineuse.');extraire($z,$n,$stage.'/'.$f);$copies[]=$f;}
        }
        // Le verrou du compte propriétaire sérialise la création d'un nouvel espace.
        verrouCompte($uid);espacePrincipal($uid);$q=db()->prepare('SELECT COUNT(*) FROM tree_spaces WHERE owner_id=?');$q->execute([$uid]);archiveExiger((int)$q->fetchColumn()<100,'100 arbres maximum par compte.');
        db()->beginTransaction();
        $scope=portableInsert('users',['email'=>'space-'.bin2hex(random_bytes(16)).'@invalid.local','password_hash'=>password_hash(bin2hex(random_bytes(32)),PASSWORD_DEFAULT),'status'=>'space','settings'=>json_encode((object)$reg,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),'site_title'=>$m['marque']['titre']??null,'logo'=>$m['marque']['logo']??null]);
        portableInsert('tree_spaces',['scope_id'=>$scope,'owner_id'=>$uid,'name'=>$nom]);
        $tree=portableInsert('trees',['user_id'=>$scope,'filename'=>$m['filename'],'gedcom'=>$ged,'hide_living'=>1]);
        $maps=[];$parents=[];$genres=[];
        foreach(['notes','suivi','entourage'] as $table){
            $maps[$table]=[];$parents[$table]=[];$genres[$table]=[];
            foreach(portableRows($z,$table) as $r){
                $id=portableId($r['id']);archiveExiger(!isset($maps[$table][$id]),'Identifiant dupliqué.');unset($r['id']);$r['user_id']=$scope;
                if($table==='notes'||$table==='suivi'){
                    $parent=$r['parent_id'];$parents[$table][$id]=$parent===null?null:portableId($parent);$r['parent_id']=null;
                    if($table==='notes'){
                        $genre=(string)$r['dossier'];archiveExiger(in_array($genre,['0','1','2','3'],true)&&is_string($r['contenu'])&&is_string($r['titre']),'Note invalide.');
                        $genres[$table][$id]=$genre==='1';
                        if($genre==='0'){$r['contenu']=portableHTML($r['contenu'],$chemins);if($r['avant']!==null)$r['avant']=portableHTML($r['avant'],$chemins);}
                        if($genre==='2')archiveExiger(isset($chemins[$r['contenu']]),'Pièce de note absente.');
                        if($genre==='3')archiveExiger(preg_match('~^https?://~i',$r['contenu'])===1,'Adresse de document invalide.');
                    }else{
                        archiveExiger(in_array($r['genre'],SUIVI_GENRES,true)&&in_array($r['statut'],SUIVI_STATUTS,true),'Suivi invalide.');$genres[$table][$id]=$r['genre']==='dossier';portableRef($g,$r['personne'],'INDI',$retirees);
                    }
                }else{archiveExiger(is_string($r['fiche']),'Fiche d’entourage invalide.');$f=json_decode($r['fiche'],true,16,JSON_THROW_ON_ERROR);archiveExiger(is_array($f)&&is_array($f['liens']??null),'Fiche d’entourage invalide.');}
                $maps[$table][$id]=portableInsert($table,$r);
            }
            $bilan[$table]=count($maps[$table]);
        }
        foreach(['notes','suivi'] as $table){
            portableParent($parents[$table]);$q=db()->prepare("UPDATE $table SET parent_id=?,updated_at=updated_at WHERE user_id=? AND id=?");
            foreach($parents[$table] as $id=>$p)if($p!==null){archiveExiger(!empty($genres[$table][$p]),'Parent n’est pas un dossier.');$q->execute([portableMap($p,$maps[$table]),$scope,$maps[$table][$id]]);}
        }
        $archives=[];
        $q=db()->prepare('UPDATE entourage SET fiche=? WHERE user_id=? AND id=?');
        foreach(portableRows($z,'entourage') as $r){
            $f=json_decode($r['fiche'],true,16,JSON_THROW_ON_ERROR);unset($f['id'],$f['version']);
            foreach(['sourceNaissance','sourceDeces'] as $k)portableRef($g,$f[$k]??null,'SOUR',$retirees);portableRef($g,$f['integration']['personne']??null,'INDI',$retirees);
            foreach($f['liens'] as &$l){archiveExiger(is_array($l),'Lien d’entourage invalide.');foreach(['personne'=>'INDI','source'=>'SOUR','media'=>'OBJE'] as $k=>$tag)portableRef($g,$l[$k]??null,$tag,$retirees);
                if(isset($l['proche']))$l['proche']=portableMap($l['proche'],$maps['entourage']);
                if(isset($l['dossier']))$l['dossier']=portableEnquete($l['dossier'],$scope,$maps['suivi'],$genres['suivi'],$archives);
            }unset($l);$q->execute([json_encode($f,JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$scope,$maps['entourage'][portableId($r['id'])]]);
        }
        $bilan['classements']=0;
        foreach(portableRows($z,'classement') as $r){
            $c=$r['cle'];archiveExiger(is_string($c)&&preg_match('~^(n\d{1,10}|[os]@[^@\s]{1,30}@)$~D',$c)===1,'Clé de classement invalide.');
            if($c[0]==='n')$r['cle']='n'.portableMap(substr($c,1),$maps['notes']);else portableRef($g,substr($c,1),$c[0]==='o'?'OBJE':'SOUR',$retirees);
            if(is_string($r['dossier'])&&preg_match('~^note-(\d+)$~D',$r['dossier'],$x)){archiveExiger(!empty($genres['notes'][portableId($x[1])]),'Dossier de classement inconnu.');$r['dossier']='note-'.portableMap($x[1],$maps['notes']);}
            if(is_string($r['dossier'])&&preg_match('~^enquete-(\d+)$~D',$r['dossier'],$x))$r['dossier']='enquete-'.portableEnquete($x[1],$scope,$maps['suivi'],$genres['suivi'],$archives);
            if(is_string($r['dossier'])&&preg_match('~^p:(@[^@]+@)(?::.*)?$~D',$r['dossier'],$x))portableRef($g,$x[1],'INDI',$retirees);
            if($r['personnes']!==null){$refs=json_decode($r['personnes'],true,8,JSON_THROW_ON_ERROR);archiveExiger(is_array($refs)&&array_is_list($refs)&&count($refs)<=200,'Personnes de classement invalides.');foreach($refs as $ref)portableRef($g,$ref,'INDI',$retirees);}
            if($r['texte_html']!==null)$r['texte_html']=portableHTML($r['texte_html'],$chemins);$r['user_id']=$scope;portableInsert('classement',$r);$bilan['classements']++;
        }
        $bilan['enquetes_archivees']=count($archives);
        foreach(portableRows($z,'tree_versions') as $r){unset($r['id']);archiveExiger(is_string($r['gedcom'])&&strlen($r['gedcom'])<=MAX_GEDCOM,'Version GEDCOM invalide.');$r['tree_id']=$tree;portableInsert('tree_versions',$r);}
        if(!is_dir(mediaDir()))archiveExiger(mkdir(mediaDir(),0700,true)||is_dir(mediaDir()),'Stockage inaccessible.');
        foreach($fichiers as $ancien=>$r){
            $r['tree_id']=$tree;$dest=mediaDir().'/'.$r['stored_name'];archiveExiger(!file_exists($dest)&&rename($stage.'/'.$ancien,$dest),'Installation d’un document impossible.');$installes[]=$dest;portableInsert('media',$r);
        }
        if($copies){$destCopies=backupDir($scope);archiveExiger(!file_exists($destCopies)&&mkdir($destCopies,0700,true),'Impossible de restaurer les copies GEDCOM.');$repSauvegarde=$destCopies;foreach($copies as $f)archiveExiger(rename($stage.'/'.$f,$repSauvegarde.'/'.$f),'Copie GEDCOM inaccessible.');}
        $bilan['personnes']=count($g->ids('INDI'));$bilan['familles']=count($g->ids('FAM'));$bilan['references_retirees']=array_sum($retirees);
        $resultat=['espace'=>['id'=>$scope,'nom'=>$nom,'role'=>'owner','principal'=>false,'existe'=>true],'bilan'=>$bilan,'avertissements'=>$retirees?[array_sum($retirees).' association(s) historique(s) à des fiches retirées sont conservées sans rattachement automatique.']:[]];
        if($receipt!==null)portableInsert('tree_imports',['receipt'=>$receipt,'owner_id'=>$uid,'scope_id'=>$scope,'result_json'=>json_encode($resultat,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE)]);
        db()->commit();$installes=[];$repSauvegarde=null;return $resultat;
    }catch(Throwable $e){if(db()->inTransaction())db()->rollBack();foreach($installes as $f)@unlink($f);if($repSauvegarde)effacerDossierRestauration($repSauvegarde);throw $e;}
    finally{$z->close();effacerDossierRestauration($stage);}
}
