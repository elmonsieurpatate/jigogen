<?php
declare(strict_types=1);
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/notes_lib.php';

// Le rangement de la médiathèque : pour un fichier (« o@O3@ », « n12 »), son
// dossier d'affichage, la corbeille et, pour les notes, les personnes associées.
// Rien n'est effacé ici. Propre au compte.
//   GET                                    tout le classement
//   POST {"cle": "n12", "dossier"?, "corbeille"?, "personnes"?}

$userId = (int) requireEspace()['id'];
session_write_close();
if($_SERVER['REQUEST_METHOD']==='POST')verrouCompte($userId);
notesTable();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(200, ['classement' => (object) listeClassement($userId)]);
}
try {
    classer($userId, postBody());
} catch (NoteErreur $e) {
    respond($e->statut, ['error' => 'invalid_request', 'message' => $e->getMessage()]);
}
respond(200);
