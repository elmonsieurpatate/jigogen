<?php
declare(strict_types=1);
require __DIR__ . '/espaces_lib.php';

$user = requireUser();
$espace=espacePour($user);
respond(200, ['id'=>(int)$user['id'],'email'=>$user['email'],'admin'=>isAdmin($user['email']),'espace'=>$espace,'espaces'=>listeEspaces((int)$user['id'])]);
