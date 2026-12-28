<?php
declare(strict_types=1);
require_once __DIR__ . '/fichiers.php';
require_once __DIR__ . '/sauvegardes.php';

// Effacer pour de bon. La seule porte : « supprimer mon compte » et
// l'administration passent par ici.

/** L'arbre d'un compte, ses versions, ses photos et documents, ses sauvegardes. */
function effacerArbre(int $userId): void
{
    // Les fichiers d'abord : une fois les lignes parties, on ne les retrouverait plus.
    $q = db()->prepare('SELECT m.stored_name FROM media m JOIN trees t ON t.id = m.tree_id WHERE t.user_id = ?');
    $q->execute([$userId]);
    foreach ($q->fetchAll() as $m) {
        effacerFichier($m['stored_name']);
    }
    foreach (sauvegardesDe($userId) as $fichier) {
        @unlink($fichier);
    }
    @rmdir(backupDir($userId));
    // versions, médias et journal de l'assistant partent en cascade
    db()->prepare('DELETE FROM trees WHERE user_id = ?')->execute([$userId]);
}

/** Le compte et tout ce qu'il a mis : réglages, lien de partage et accès compris. */
function supprimerCompte(int $userId): void
{
    effacerArbre($userId);
    db()->prepare('DELETE FROM users WHERE id = ?')->execute([$userId]);
}
