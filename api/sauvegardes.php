<?php
declare(strict_types=1);
require_once __DIR__ . '/lib.php';

// Les sauvegardes d'un compte : des .ged datés dans genea-private/backups/<compte>/.

const NOM_SAUVEGARDE = '~^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}(_[a-z-]{1,30})?\.ged$~';

/** Les fichiers du compte, du plus ancien au plus récent (le nom porte la date). */
function sauvegardesDe(int $userId, string $motif = ''): array
{
    return glob(backupDir($userId) . '/*' . ($motif === '' ? '' : "_$motif") . '.ged') ?: [];
}

/**
 * Écrit une sauvegarde datée et rend son nom. $garder : au-delà, les plus
 * anciennes s'effacent (de ce motif seulement si $duMotif).
 */
function sauvegarder(int $userId, string $gedcom, string $motif, int $garder, bool $duMotif = false): string
{
    $dir = backupDir($userId);
    if (!is_dir($dir) && !mkdir($dir, 0700, true)) {
        throw new RuntimeException("impossible de créer $dir");
    }
    $nom = (new DateTime('now', new DateTimeZone('Europe/Paris')))->format('Y-m-d_H-i-s')
         . ($motif === '' ? '' : "_$motif") . '.ged';
    // une copie déjà prise à la même seconde est la plus ancienne : on la garde
    if (!is_file("$dir/$nom") && file_put_contents("$dir/$nom", $gedcom) === false) {
        throw new RuntimeException("écriture impossible dans $dir");
    }
    $fichiers = sauvegardesDe($userId, $duMotif ? $motif : '');
    foreach (array_slice($fichiers, 0, max(0, count($fichiers) - $garder)) as $ancien) {
        @unlink($ancien);
    }
    return $nom;
}
