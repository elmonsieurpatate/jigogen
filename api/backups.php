<?php
declare(strict_types=1);
require __DIR__ . '/lib.php';

// Sauvegardes de l'arbre du compte connecté : de simples fichiers .ged dans
// genea-private/backups/<compte>/, datés, à part des copies automatiques.
//   GET                           la liste
//   GET  ?f=2026-01-31_....ged    télécharger
//   POST {"motif": "..."}         sauvegarder l'arbre tel qu'il est enregistré
//   POST {"supprimer": "x.ged"}   effacer

const MAX_SAUVEGARDES = 50;
const NOM = '~^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}(_[a-z-]{1,30})?\.ged$~';

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
$userId = (int) requireUser()['id'];
session_write_close();
$dir = backupDir($userId);

if (!$isPost && isset($_GET['f'])) {
    $nom = (string) $_GET['f'];
    if (!preg_match(NOM, $nom) || !is_file("$dir/$nom")) {
        respond(404, ['error' => 'not_found']);
    }
    header('Content-Type: text/plain; charset=utf-8');
    header('Content-Disposition: attachment; filename="sauvegarde_' . $nom . '"');
    header('Cache-Control: no-store');
    readfile("$dir/$nom");
    exit;
}

if (!$isPost) {
    $liste = [];
    foreach (array_reverse(glob("$dir/*.ged") ?: []) as $fichier) {
        $liste[] = [
            'nom'       => basename($fichier),
            'personnes' => preg_match_all('~^0 @[^@]+@ INDI~m', (string) file_get_contents($fichier)),
        ];
    }
    respond(200, ['sauvegardes' => $liste]);
}

if (isset($body['supprimer'])) {
    $nom = field($body, 'supprimer');
    if (preg_match(NOM, $nom)) {
        @unlink("$dir/$nom");
    }
    respond(200);
}

$q = db()->prepare('SELECT gedcom FROM trees WHERE user_id = ?');
$q->execute([$userId]);
$gedcom = $q->fetchColumn();
if ($gedcom === false) {
    respond(409, ['error' => 'no_tree']);
}
$motif = field($body, 'motif');
if (!preg_match('~^[a-z-]{0,30}$~', $motif)) {
    respond(422, ['error' => 'invalid_reason']);
}
if (!is_dir($dir) && !mkdir($dir, 0700, true)) {
    throw new RuntimeException("impossible de créer $dir");
}
$nom = (new DateTime('now', new DateTimeZone('Europe/Paris')))->format('Y-m-d_H-i-s')
     . ($motif === '' ? '' : "_$motif") . '.ged';
if (file_put_contents("$dir/$nom", $gedcom) === false) {
    throw new RuntimeException("écriture impossible dans $dir");
}
// les noms commencent par la date : les premiers sont les plus anciens
$fichiers = glob("$dir/*.ged") ?: [];
foreach (array_slice($fichiers, 0, max(0, count($fichiers) - MAX_SAUVEGARDES)) as $ancien) {
    @unlink($ancien);
}
respond(201, ['nom' => $nom]);
