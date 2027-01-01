<?php
declare(strict_types=1);
require_once __DIR__.'/archive-arbre-lib.php';

// GET : archive privée de l'espace propriétaire. POST : copie dans un nouvel arbre.
$user=requireUser();$uid=(int)$user['id'];$post=$_SERVER['REQUEST_METHOD']==='POST';
if($post)exigerMarque();
$espace=espacePour($user,false,true);session_write_close();set_time_limit(600);
if(!$post){
    verrouCompte($espace['id']);$espace=espacePour($user,false,true);$zip=tempnam(privateDir(),'portable-export-');
    register_shutdown_function(fn()=>@unlink($zip));
    try{exporterArbreComplet($zip,$espace);}catch(ArchiveArbreErreur $e){respond(422,['error'=>'bad_archive','message'=>$e->getMessage()]);}
    $nom=preg_replace('~[\x00-\x1f\x7f/\\\\:*?"<>|]+~u','-',trim($espace['nom']))?:'arbre';
    $date=date('Y-m-d_H-i');$utf=mb_substr($nom,0,80).'_'.$date.'.zip';
    $ascii=preg_replace('~[^A-Za-z0-9._-]+~','-',iconv('UTF-8','ASCII//TRANSLIT//IGNORE',$nom)?:'arbre');
    $ascii=substr(trim($ascii,'-.'),0,80)?:'arbre';
    header('Content-Type: application/zip');header('Content-Disposition: attachment; filename="jigogen-'.$ascii.'_'.$date.'.zip"; filename*=UTF-8\'\''.rawurlencode('jigogen-'.$utf));
    header('Content-Length: '.filesize($zip));header('Cache-Control: no-store');readfile($zip);exit;
}
// Transfert par morceaux, lié à la session et au compte, jamais au nouvel arbre.
function transfertPortable(int $uid,mixed $id,mixed $total): array
{
    archiveExiger(is_string($id)&&preg_match('~^[0-9a-f]{32}$~D',$id)===1&&(is_int($total)||is_string($total)&&ctype_digit($total))&&(int)$total>0&&(int)$total<=MAX_PORTABLE,'Transfert invalide.');
    $dir=privateDir().'/uploads-arbres';if(!is_dir($dir))archiveExiger(mkdir($dir,0700,true)||is_dir($dir),'Transfert inaccessible.');
    $prefix=hash('sha256',session_id().':'.$uid);foreach(glob($dir.'/*')?:[] as $p)if(is_file($p)&&filemtime($p)<time()-86400)@unlink($p);
    return [$dir.'/'.$prefix.'-'.$id.'.zip',(int)$total];
}
try{
    if(isset($_GET['partie'])){
        [$f,$total]=transfertPortable($uid,$_GET['upload']??null,$_GET['total']??null);$p=$_GET['partie'];archiveExiger(is_string($p)&&preg_match('~^[0-9]{1,6}$~D',$p)===1,'Indice invalide.');$i=(int)$p;
        $data=(string)file_get_contents('php://input',false,null,0,2*1024*1024+1);archiveExiger(strlen($data)>0&&strlen($data)<=2*1024*1024,'Morceau invalide.');
        $h=fopen($f,'c+b');archiveExiger(is_resource($h)&&flock($h,LOCK_EX),'Transfert verrouillé.');$meta=$f.'.json';
        $a=is_file($meta)?json_decode((string)file_get_contents($meta),true):['total'=>$total,'suivant'=>0,'taille'=>0,'dernier'=>null];$hash=hash('sha256',$data);
        archiveExiger(is_array($a)&&$a['total']===$total&&$a['taille']===fstat($h)['size'],'Transfert partiel, recommencez.');
        if($i===$a['suivant']-1&&$hash===$a['dernier'])respond(200,['suivant'=>$a['suivant']]);
        if($i!==$a['suivant']||$a['taille']+strlen($data)>$total)respond(409,['error'=>'conflict','message'=>'Morceau inattendu.']);
        fseek($h,$a['taille']);if(fwrite($h,$data)!==strlen($data)||!fflush($h)){ftruncate($h,$a['taille']);throw new ArchiveArbreErreur('Écriture partielle.');}
        $j=json_encode(['total'=>$total,'suivant'=>$i+1,'taille'=>$a['taille']+strlen($data),'dernier'=>$hash],JSON_THROW_ON_ERROR);
        if(file_put_contents($meta.'.tmp',$j)!==strlen($j)||!rename($meta.'.tmp',$meta)){ftruncate($h,$a['taille']);throw new ArchiveArbreErreur('Journal de transfert inaccessible.');}
        flock($h,LOCK_UN);fclose($h);respond(200,['suivant'=>$i+1]);
    }
    if(isset($_FILES['file'])){
        $f=$_FILES['file'];archiveExiger($f['error']===UPLOAD_ERR_OK&&is_uploaded_file($f['tmp_name'])&&$f['size']<=MAX_PORTABLE,'Fichier absent ou trop volumineux.');
        $r=importerArbreComplet($f['tmp_name'],$uid,$_POST['name']??null);
    }else{
        $b=postBody();[$f,$total]=transfertPortable($uid,$b['upload']??null,$b['total']??null);$meta=$f.'.json';$receipt=hash('sha256',basename($f).':'.$total);
        $deja=function()use($uid,$receipt):?array{$q=db()->prepare('SELECT result_json FROM tree_imports WHERE receipt=? AND owner_id=?');$q->execute([$receipt,$uid]);$r=$q->fetchColumn();return $r?json_decode($r,true,16,JSON_THROW_ON_ERROR):null;};
        if($r=$deja())respond(201,$r);
        $h=is_file($f)?fopen($f,'rb'):false;
        archiveExiger(is_resource($h)&&flock($h,LOCK_EX),'Transfert absent ou verrouillé.');if($r=$deja())respond(201,$r);$a=is_file($meta)?json_decode((string)file_get_contents($meta),true):null;
        archiveExiger(fstat($h)['size']===$total&&($a['total']??null)===$total&&($a['taille']??null)===$total,'Transfert incomplet.');
        $r=importerArbreComplet($f,$uid,$b['name']??null,$receipt);@unlink($f);@unlink($meta);fclose($h);
    }
    respond(201,$r);
}catch(ArchiveArbreErreur|InvalidArgumentException|JsonException|NoteErreur $e){respond(422,['error'=>'bad_archive','message'=>$e->getMessage()]);}
