<?php
declare(strict_types=1);
require __DIR__ . '/suivi_lib.php';

// Dossiers de recherche, pistes et tâches du compte connecté.
//   GET    la liste
//   POST {"action": "creer"|"modifier"|"supprimer"|"restaurer", ...}

$userId = (int) requireUser()['id'];
session_write_close();
suiviTable();

try {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        respond(200, ['suivi' => listeSuivi($userId)]);
    }
    respond(200, ['element' => ecrireSuivi($userId, postBody())]);
} catch (NoteErreur $e) {
    respond($e->statut, ['error' => 'suivi', 'message' => $e->getMessage()]);
}
