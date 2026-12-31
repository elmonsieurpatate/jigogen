<?php
declare(strict_types=1);
require __DIR__ . '/archive.php';

// La sauvegarde complète, pour l'administrateur seulement.
//   GET                                   télécharger tout le site
//   POST ?partie=0,1,2…  (octets)         envoyer l'archive par morceaux
//   POST {"confirmation": "RESTAURER"}    remplacer tout le site par l'archive envoyée
// Par morceaux : aucune limite d'envoi de l'hébergeur ne gêne.

const MAX_MORCEAU = 2 * 1024 * 1024;
const DUREE_TRANSFERT = 24 * 3600;

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$partie = $_GET['partie'] ?? null;
if ($isPost) {
    exigerMarque();
}
$user=requireUser();
if (!isAdmin($user['email'])) {
    respond(403, ['error' => 'forbidden']);
}
session_write_close();
set_time_limit(600);
// Les identifiants de transfert sont liés à la session et au compte. Le transfert
// n'est jamais un seul fichier global mutable par deux navigateurs.
$proprietaire=hash('sha256',session_id().':'.$user['id']);

if (!$isPost) {
    $zip = tempnam(privateDir(), 'export');
    register_shutdown_function(fn() => @unlink($zip));
    archiver($zip);
    header('Content-Type: application/zip');
    header('Content-Disposition: attachment; filename="sauvegarde-complete_' . date('Y-m-d_H-i') . '.zip"');
    header('Content-Length: ' . filesize($zip));
    header('Cache-Control: no-store');
    readfile($zip);
    exit;
}

function transfert(string $proprietaire, mixed $id, mixed $total): array
{
    if (!is_string($id) || !preg_match('~^[0-9a-f]{32}$~D',$id) || !is_numeric($total) || !preg_match('~^[0-9]{1,11}$~D',(string)$total)
        || (int)$total<=0 || (int)$total>MAX_ARCHIVE) respond(422,['error'=>'bad_archive','message'=>'Transfert invalide, sélectionnez à nouveau la sauvegarde.']);
    $dir=privateDir().'/uploads-restauration';
    if (!is_dir($dir) && !mkdir($dir,0700,true) && !is_dir($dir)) throw new RuntimeException('dossier inaccessible');
    // Seuls nos transferts expirés ; jamais une archive utilisateur.
    foreach(glob($dir.'/*.zip')?:[] as $p) if(filemtime($p)<time()-DUREE_TRANSFERT) @unlink($p);
    foreach(glob($dir.'/*.json')?:[] as $p) if(filemtime($p)<time()-DUREE_TRANSFERT) @unlink($p);
    return [$dir.'/'.$proprietaire.'-'.$id.'.zip',(int)$total];
}

if ($partie !== null) {
    if (!is_string($partie) || !preg_match('~^[0-9]{1,6}$~D',$partie)) respond(422,['error'=>'bad_archive']);
    [$recue,$total]=transfert($proprietaire,$_GET['upload']??null,$_GET['total']??null);
    $index=(int)$partie;
    $morceau = (string) file_get_contents('php://input', false, null, 0, MAX_MORCEAU + 1);
    if ($morceau === '' || strlen($morceau) > MAX_MORCEAU) respond(413,['error'=>'file_too_big']);
    $f=fopen($recue,'c+b');
    if(!$f||!flock($f,LOCK_EX))throw new RuntimeException('transfert verrouillé');
    $meta=$recue.'.json';
    $etat=is_file($meta)?json_decode((string)file_get_contents($meta),true):['total'=>$total,'suivant'=>0,'taille'=>0,'dernier'=>null];
    if(!is_array($etat)||$etat['total']!==$total)respond(409,['error'=>'conflict']);
    $hash=hash('sha256',$morceau);
    $position=(int)$etat['taille'];
    if (fstat($f)['size']!==$position) respond(409,['error'=>'conflict','message'=>'Transfert partiel, recommencez avec un nouvel identifiant.']);
    if($index===$etat['suivant']-1 && $etat['dernier']===$hash) respond(200,['suivant'=>$etat['suivant']]);
    if($index!==$etat['suivant']||$position+strlen($morceau)>$total)respond(409,['error'=>'conflict','message'=>'Morceau inattendu.']);
    fseek($f,$position);
    if(fwrite($f,$morceau)!==strlen($morceau)||!fflush($f)) {ftruncate($f,$position);throw new RuntimeException('écriture partielle');}
    $nouveau=json_encode(['total'=>$total,'suivant'=>$index+1,'taille'=>$position+strlen($morceau),'dernier'=>$hash],JSON_THROW_ON_ERROR);
    if(file_put_contents($meta.'.tmp',$nouveau)!==strlen($nouveau)||!rename($meta.'.tmp',$meta)) {ftruncate($f,$position);throw new RuntimeException('journal de transfert inaccessible');}
    flock($f,LOCK_UN);fclose($f);
    respond(200,['suivant'=>$index+1]);
}

$body=postBody();
if (field($body, 'confirmation') !== 'RESTAURER') respond(422, ['error' => 'bad_confirmation']);
[$recue,$total]=transfert($proprietaire,$body['upload']??null,$body['total']??null);
$meta=$recue.'.json';
$etat=is_file($meta)?json_decode((string)file_get_contents($meta),true):null;
if (!is_file($recue)||filesize($recue)!==$total||($etat['total']??null)!==$total||($etat['taille']??null)!==$total) respond(422,['error'=>'bad_archive','message'=>'Transfert incomplet.']);
restaurer($recue);
@unlink($recue);@unlink($meta);
// Le changement d'époque invalide les sessions, y compris les autres navigateurs.
logOut();
respond(200);
