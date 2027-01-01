<?php
declare(strict_types=1);
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/arbres.php';
require __DIR__ . '/sauvegardes.php';

// Sauvegardes de l'arbre du compte connecté : de simples fichiers .ged dans
// genea-private/backups/<compte>/, datés, à part des copies automatiques.
//   GET                           la liste
//   GET  ?f=2026-01-31_....ged    télécharger
//   POST {"motif": "..."}         sauvegarder l'arbre tel qu'il est enregistré
//   POST {"supprimer": ["x.ged"]} effacer (un nom ou une liste)

const MAX_SAUVEGARDES = 50;

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$body   = $isPost ? postBody() : [];
$userId = (int) requireEspace(true)['id'];
session_write_close();
if($isPost)verrouCompte($userId);
$dir = backupDir($userId);

if (!$isPost && isset($_GET['f'])) {
    $nom = (string) $_GET['f'];
    if (!preg_match(NOM_SAUVEGARDE, $nom) || !is_file("$dir/$nom")) {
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
    foreach (array_reverse(sauvegardesDe($userId)) as $fichier) {
        $liste[] = [
            'nom'       => basename($fichier),
            'personnes' => preg_match_all('~^0 @[^@]+@ INDI~m', (string) file_get_contents($fichier)),
        ];
    }
    respond(200, ['sauvegardes' => $liste]);
}

if (isset($body['supprimer'])) {
    // seuls les noms de sauvegarde passent : rien d'autre ne peut être effacé
    foreach ((array) $body['supprimer'] as $nom) {
        if (is_string($nom) && preg_match(NOM_SAUVEGARDE, $nom)) {
            @unlink("$dir/$nom");
        }
    }
    respond(200);
}

$gedcom = arbreDe($userId)['gedcom'] ?? respond(409, ['error' => 'no_tree']);
$motif = field($body, 'motif');
if (!preg_match('~^[a-z-]{0,30}$~', $motif)) {
    respond(422, ['error' => 'invalid_reason']);
}
respond(201, ['nom' => sauvegarder($userId, $gedcom, $motif, MAX_SAUVEGARDES)]);
