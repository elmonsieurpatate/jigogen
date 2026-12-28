<?php
declare(strict_types=1);
require __DIR__ . '/archive.php';

// La sauvegarde complète, pour l'administrateur seulement.
//   GET                                   télécharger tout le site
//   POST ?partie=0,1,2…  (octets)         envoyer l'archive par morceaux
//   POST {"confirmation": "RESTAURER"}    remplacer tout le site par l'archive envoyée
// Par morceaux : aucune limite d'envoi de l'hébergeur ne gêne.

const MAX_MORCEAU = 2 * 1024 * 1024;

$isPost = $_SERVER['REQUEST_METHOD'] === 'POST';
$partie = isset($_GET['partie']) ? (int) $_GET['partie'] : null;
if ($isPost) {
    exigerMarque();
}
if (!isAdmin(requireUser()['email'])) {
    respond(403, ['error' => 'forbidden']);
}
session_write_close();
set_time_limit(600);
$recue = privateDir() . '/restauration.zip';

if (!$isPost) {
    $zip = tempnam(privateDir(), 'export');
    register_shutdown_function(fn() => @unlink($zip));
    archiver($zip);
    header('Content-Type: application/zip');
    header('Content-Disposition: attachment; filename="sauvegarde-complete_' . date('Y-m-d_H-i') . '.zip"');
    header('Content-Length: ' . filesize($zip));
    header('Cache-Control: no-store');
    readfile($zip);
    exit;
}

if ($partie !== null) {
    $morceau = (string) file_get_contents('php://input', false, null, 0, MAX_MORCEAU + 1);
    if ($morceau === '' || strlen($morceau) > MAX_MORCEAU) {
        respond(413, ['error' => 'file_too_big']);
    }
    if (file_put_contents($recue, $morceau, $partie === 0 ? 0 : FILE_APPEND) === false) {
        throw new RuntimeException("écriture impossible : $recue");
    }
    respond(200);
}

if (field(postBody(), 'confirmation') !== 'RESTAURER') {
    respond(422, ['error' => 'bad_confirmation']);
}
if (!is_file($recue)) {
    respond(422, ['error' => 'bad_archive']);
}
register_shutdown_function(fn() => @unlink($recue));
restaurer($recue);
// les numéros de compte ont pu changer : chacun se reconnecte
logOut();
respond(200);
