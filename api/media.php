<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// Photos et documents. Les fichiers sont dans genea-private/media, jamais
// servis directement : tout passe par ici, qui vérifie le droit de les voir.
//   GET  ?p=media/xxx.jpg                  le fichier
//   GET  ?liste                            les chemins réellement stockés
//   POST multipart : path, file            l'ajouter
//   POST JSON : {"supprimer": "media/x"}   l'effacer

require __DIR__ . '/arbres.php';
require __DIR__ . '/partage.php';
require __DIR__ . '/fichiers.php';

function envoyer(): never
{
    $jeton = is_string($_GET['lien'] ?? null) ? $_GET['lien'] : '';
    $user = $jeton === '' ? currentUser() : null;
    $visite = $user ? null : visite($jeton);
    $treeId = (int) (($user ? arbreDe((int) $user['id']) : $visite)['id'] ?? 0);
    // un visiteur : jamais les pièces jointes des notes, ni ce que le masquage a retiré
    $permis = fn(string $chemin) => $user || (!str_starts_with($chemin, 'media/note-')
        && (!isset($visite['fichiers']) || isset($visite['fichiers'][$chemin])));
    session_write_close();

    if (isset($_GET['liste'])) {
        $q = db()->prepare('SELECT path, stored_name FROM media WHERE tree_id = ?');
        $q->execute([$treeId]);
        $chemins = [];
        foreach ($q->fetchAll() as $m) {
            if (is_file(mediaDir() . '/' . $m['stored_name']) && $permis($m['path'])) {
                $chemins[] = $m['path'];
            }
        }
        respond(200, ['chemins' => $chemins]);
    }
    $chemin = (string) ($_GET['p'] ?? '');
    if (!$permis($chemin)) {
        $treeId = 0;
    }
    // private : jamais dans un cache partagé ; une heure dans le navigateur
    servirMedia(mediaDe($treeId, $chemin) ?? respond(404, ['error' => 'not_found']), 'private, max-age=3600');
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    envoyer();
}

exigerMarque();                        // postBody() ne lit que le JSON
$userId = (int) requireUser()['id'];
session_write_close();
$treeId = (int) (arbreDe($userId)['id'] ?? respond(409, ['error' => 'no_tree']));

if (!isset($_FILES['file'])) {
    $nom = retirerMedia($treeId, field(postBody(), 'supprimer'));
    if ($nom !== null) {
        effacerFichier($nom);
    }
    respond(200);
}

$path = is_string($_POST['path'] ?? null) ? $_POST['path'] : '';
if (!preg_match('~^media/[A-Za-z0-9._-]{1,100}$~', $path)) {
    respond(422, ['error' => 'invalid_path']);
}
$fichier = fichierRecu($_FILES['file'], $treeId);
$q = db()->prepare('SELECT 1 FROM media WHERE tree_id = ? AND path = ?');
$q->execute([$treeId, $path]);
if ($q->fetchColumn()) {
    respond(409, ['error' => 'conflict']);
}
inscrireMedia($treeId, $path, rangerFichier($fichier), $fichier);
respond(201);
