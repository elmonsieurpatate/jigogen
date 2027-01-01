<?php
declare(strict_types=1);
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/suivi_lib.php';

// Dossiers de recherche, pistes et tâches du compte connecté.
//   GET    la liste
//   POST {"action": "creer"|"modifier"|"supprimer"|"restaurer", ...}

$userId = (int) requireEspace()['id'];
session_write_close();
if($_SERVER['REQUEST_METHOD']==='POST')verrouCompte($userId);
suiviTable();

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        respond(200, ['suivi' => listeSuivi($userId)]);
    }
    $b=postBody();
    if(isset($b['operations'])){
        if(!is_array($b['operations'])||!array_is_list($b['operations'])||count($b['operations'])<1||count($b['operations'])>20)throw new NoteErreur('Lot de suivi invalide.');
        db()->beginTransaction();
        try {
            $elements=[];
            foreach($b['operations'] as $element){
                if(!is_array($element))throw new NoteErreur('Élément de suivi invalide.');
                $elements[]=ecrireSuivi($userId,$element);
            }
            db()->commit();
        }catch(Throwable $e){db()->rollBack();throw $e;}
        respond(200,['elements'=>$elements]);
    }
    respond(200, ['element' => ecrireSuivi($userId, $b)]);
} catch (NoteErreur $e) {
    respond($e->statut, ['error' => 'suivi', 'message' => $e->getMessage()]);
}
