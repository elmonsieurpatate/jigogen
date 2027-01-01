<?php
declare(strict_types=1);
require_once __DIR__ . '/fichiers.php';
require_once __DIR__ . '/sauvegardes.php';
require_once __DIR__ . '/notes_lib.php';
require_once __DIR__ . '/suivi_lib.php';
require_once __DIR__ . '/entourage_lib.php';
require_once __DIR__ . '/arbres.php';

// Effacer pour de bon. La seule porte : « supprimer mon compte » et
// l'administration passent par ici.

/** L'arbre d'un compte, ses versions, ses photos et documents, ses sauvegardes. */
function effacerArbre(int $userId, bool $supprimerCompte = false): void
{
    verrouCompte($userId);
    notesTable();suiviTable();entourageTable();
    db()->beginTransaction();
    try {
        arbreDe($userId,true);
        $q = db()->prepare('SELECT m.stored_name FROM media m JOIN trees t ON t.id = m.tree_id WHERE t.user_id = ?');
        $q->execute([$userId]);$fichiers=$q->fetchAll(PDO::FETCH_COLUMN);
        if (!$supprimerCompte) {desassocierArbre($userId);entourageDetacher($userId);}
        db()->prepare('DELETE FROM trees WHERE user_id = ?')->execute([$userId]);
        if ($supprimerCompte) db()->prepare('DELETE FROM users WHERE id = ?')->execute([$userId]);
        db()->commit();
    } catch (Throwable $e) {if(db()->inTransaction())db()->rollBack();throw $e;}
    // Les fichiers ne disparaissent qu'après la suppression SQL effective.
    foreach($fichiers as $nom)effacerFichier($nom);
    foreach(sauvegardesDe($userId) as $fichier)@unlink($fichier);
    @rmdir(backupDir($userId));
}

/** Le compte et tout ce qu'il a mis. */
function supprimerCompte(int $userId): void
{
    verrouCompte($userId);
    $q=db()->prepare('SELECT scope_id FROM tree_spaces WHERE owner_id=? AND scope_id<>? ORDER BY scope_id');
    $q->execute([$userId,$userId]);
    foreach($q->fetchAll(PDO::FETCH_COLUMN) as $scope)effacerArbre((int)$scope,true);
    effacerArbre($userId,true);
}
