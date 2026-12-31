<?php
declare(strict_types=1);
require_once __DIR__ . '/lib.php';

// Les photos et documents d'un arbre : fichiers privés et table « media ».
// Toute requête porte sur un arbre précis : rien ne passe de l'un à l'autre.

const MAX_FICHIER = 10 * 1024 * 1024;
const MAX_PAR_ARBRE = 500 * 1024 * 1024;
/** type reconnu dans le contenu => extension */
const TYPES = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'image/gif' => 'gif', 'application/pdf' => 'pdf'];

/**
 * Contrôle un envoi ($_FILES) : taille, type d'après le contenu (jamais le nom)
 * et place restante. Répond et s'arrête s'il est refusé.
 * @return array{tmp: string, mime: string, ext: string, taille: int}
 */
function fichierRecu(array $envoi, int $treeId): array
{
    if (!is_int($envoi['error']) || $envoi['error'] !== UPLOAD_ERR_OK || $envoi['size'] > MAX_FICHIER) {
        respond(413, ['error' => 'file_too_big', 'message' => '10 Mo au plus par fichier.']);
    }
    $mime = (string) (new finfo(FILEINFO_MIME_TYPE))->file($envoi['tmp_name']);
    $ext = TYPES[$mime] ?? respond(415, ['error' => 'bad_type', 'message' => 'Photo (JPEG, PNG, WebP, GIF) ou PDF.']);
    $q = db()->prepare('SELECT COALESCE(SUM(size), 0) FROM media WHERE tree_id = ?');
    $q->execute([$treeId]);
    if ((int) $q->fetchColumn() + $envoi['size'] > MAX_PAR_ARBRE) {
        respond(413, ['error' => 'quota', 'message' => 'Plus de place.']);
    }
    return ['tmp' => $envoi['tmp_name'], 'mime' => $mime, 'ext' => $ext, 'taille' => (int) $envoi['size']];
}

/** Range le fichier sous un nom tiré au sort et le rend. */
function rangerFichier(array $fichier): string
{
    if (!is_dir(mediaDir())) {
        mkdir(mediaDir(), 0700, true);
    }
    $nom = bin2hex(random_bytes(16));
    if (!move_uploaded_file($fichier['tmp'], mediaDir() . '/' . $nom)) {
        throw new RuntimeException('écriture impossible dans ' . mediaDir());
    }
    return $nom;
}

function effacerFichier(string $nom): void
{
    @unlink(mediaDir() . '/' . $nom);
}

/** Rattache un fichier rangé à son arbre, sous le chemin cité par le GEDCOM. */
function inscrireMedia(int $treeId, string $chemin, string $nom, array $fichier): void
{
    db()->prepare('INSERT INTO media (tree_id, path, stored_name, mime, size) VALUES (?, ?, ?, ?, ?)')
        ->execute([$treeId, $chemin, $nom, $fichier['mime'], $fichier['taille']]);
}

/** Le média de cet arbre dont le fichier est bien là, ou null. */
function mediaDe(int $treeId, string $chemin): ?array
{
    $q = db()->prepare('SELECT stored_name, mime, size FROM media WHERE tree_id = ? AND path = ?');
    $q->execute([$treeId, $chemin]);
    $m = $q->fetch();
    return $m && is_file(mediaDir() . '/' . $m['stored_name']) ? $m : null;
}

/** Envoie le fichier d'un média au navigateur. */
function servirMedia(array $media, string $cache): never
{
    header('Content-Type: ' . $media['mime']);
    header('Content-Length: ' . $media['size']);
    header('Content-Disposition: inline');
    header('X-Content-Type-Options: nosniff');
    header('Cache-Control: ' . $cache);
    readfile(mediaDir() . '/' . $media['stored_name']);
    exit;
}

/** Retire un média de l'arbre et rend son nom de fichier, à effacer ensuite. */
function retirerMedia(int $treeId, string $chemin): ?string
{
    $q = db()->prepare('SELECT stored_name FROM media WHERE tree_id = ? AND path = ?');
    $q->execute([$treeId, $chemin]);
    $noms=$q->fetchAll(PDO::FETCH_COLUMN);
    if(count($noms)>1)throw new RuntimeException('chemin de média ambigu, aucune suppression effectuée');
    $nom=$noms[0]??false;
    db()->prepare('DELETE FROM media WHERE tree_id = ? AND path = ?')->execute([$treeId, $chemin]);
    return $nom === false ? null : $nom;
}
