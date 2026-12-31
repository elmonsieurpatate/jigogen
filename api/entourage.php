<?php
declare(strict_types=1);
require __DIR__ . '/entourage_lib.php';

$uid=(int)requireUser()['id'];
session_write_close();
if($_SERVER['REQUEST_METHOD']==='POST')verrouCompte($uid);
entourageTable();suiviTable();
try{
    if($_SERVER['REQUEST_METHOD']==='GET')respond(200,['entourage'=>listeEntourage($uid)]);
    if($_SERVER['REQUEST_METHOD']!=='POST')respond(405,['error'=>'method']);
    respond(200,['element'=>ecrireEntourage($uid,postBody())]);
}catch(NoteErreur $e){respond($e->statut,['error'=>'entourage','message'=>$e->getMessage()]);}
