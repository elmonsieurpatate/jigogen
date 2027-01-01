<?php
declare(strict_types=1);
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/notes_lib.php';

// Les notes du compte connecté. Jamais accessibles aux visiteurs.
//   GET                la liste   |  ?id=  une note  |  ?tout=1  tout (téléchargement)
//   POST {"action": "creer"|"enregistrer"|"deplacer"|"supprimer"|"restaurer", ...}

$userId = (int) requireEspace()['id'];
session_write_close();
if($_SERVER['REQUEST_METHOD']==='POST')verrouCompte($userId);
notesTable();

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        if (isset($_GET['id'])) {
            respond(200, ['note' => uneNote($userId, $_GET['id'])]);
        }
        $notes = listeNotes($userId);
        if (isset($_GET['tout'])) {
            $notes = array_map(fn($n) => uneNote($userId, $n['id']), $notes);
        }
        respond(200, ['notes' => $notes]);
    }
    $b = postBody();
    switch (field($b, 'action')) {
        case 'creer':
            db()->beginTransaction();
            try {
                $note=creerNote($userId,$b['parent']??null,!empty($b['dossier']),$b['titre']??'',field($b,'contenu'),field($b,'fichier'),field($b,'lien'));
                $classement=['cle'=>'n'.$note['id']];
                if(array_key_exists('classement',$b))$classement['dossier']=$b['classement'];
                if(array_key_exists('personnes',$b))$classement['personnes']=$b['personnes'];
                foreach(['description','texte','texte_html'] as $champ)if(array_key_exists($champ,$b))$classement[$champ]=$b[$champ];
                if(count($classement)>1)classer($userId,$classement);
                db()->commit();
            } catch(Throwable $e){db()->rollBack();throw $e;}
            respond(201,['note'=>$note]);
        case 'enregistrer':
            db()->beginTransaction();
            try {
                $note=modifierNote($userId, $b['id'] ?? 0, $b['version'] ?? 0,
                    $b['titre'] ?? null, is_string($b['contenu'] ?? null) ? $b['contenu'] : null, false);
                if(array_key_exists('description',$b))classer($userId,['cle'=>'n'.$note['id'],'description'=>$b['description']]);
                db()->commit();
            } catch(Throwable $e){db()->rollBack();throw $e;}
            respond(200,['note'=>$note]);
        case 'restaurer':
            $n = uneNote($userId, $b['id'] ?? 0);
            if ($n['avant'] === null) {
                throw new NoteErreur('Aucune version à restaurer.');
            }
            respond(200, ['note' => modifierNote($userId, $n['id'], $n['version'], null, $n['avant'], false)]);
        case 'ranger':
            db()->beginTransaction();
            try {
                deplacerNote($userId,$b['id']??0,$b['parent']??null);
                classer($userId,['cle'=>'n'.(int)$b['id'],'dossier'=>$b['classement']??null,'corbeille'=>false]);
                db()->commit();
            } catch (Throwable $e) { db()->rollBack(); throw $e; }
            respond(200);
        case 'deplacer':
            deplacerNote($userId, $b['id'] ?? 0, $b['parent'] ?? null);
            respond(200);
        case 'supprimer':
            supprimerNote($userId, $b['id'] ?? 0);
            respond(200);
        default:
            respond(422, ['error' => 'unknown_action']);
    }
} catch (NoteErreur $e) {
    respond($e->statut, ['error' => 'note', 'message' => $e->getMessage()]);
}
