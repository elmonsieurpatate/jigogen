<?php
declare(strict_types=1);
require __DIR__ . '/notes_lib.php';

// Le rangement de la médiathèque : pour un fichier (« o@O3@ », « n12 »), son
// dossier d'affichage, la corbeille et, pour les notes, les personnes associées.
// Rien n'est effacé ici. Propre au compte.
//   GET                                    tout le classement
//   POST {"cle": "n12", "dossier"?, "corbeille"?, "personnes"?}

$userId = (int) requireUser()['id'];
session_write_close();
notesTable();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    $q = db()->prepare('SELECT cle, dossier, corbeille, personnes FROM classement WHERE user_id = ?');
    $q->execute([$userId]);
    $tout = [];
    foreach ($q->fetchAll() as $c) {
        $tout[$c['cle']] = ['dossier' => $c['dossier'], 'corbeille' => (bool) $c['corbeille'],
            'personnes' => json_decode((string) $c['personnes']) ?? []];
    }
    respond(200, ['classement' => (object) $tout]);
}

$b = postBody();
$cle = field($b, 'cle');
if (!preg_match('~^(n\d{1,10}|o@[^@\s]{1,30}@)$~', $cle)) {
    respond(422, ['error' => 'invalid_request']);
}
$valeurs = [];
if (array_key_exists('dossier', $b)) {
    $d = $b['dossier'];
    if ($d !== null && (!is_string($d) || !preg_match('~^[a-zA-Z0-9:@_-]{1,60}$~', $d))) {
        respond(422, ['error' => 'invalid_request']);
    }
    $valeurs['dossier'] = $d;
}
if (array_key_exists('corbeille', $b)) {
    $valeurs['corbeille'] = (int) !empty($b['corbeille']);
}
if (array_key_exists('personnes', $b)) {
    $p = $b['personnes'];
    if (!is_array($p) || count($p) > 200 || array_filter($p, fn($x) => !is_string($x) || !preg_match('~^@[^@\s]{1,30}@$~', $x))) {
        respond(422, ['error' => 'invalid_request']);
    }
    $valeurs['personnes'] = json_encode(array_values($p));
}
db()->prepare('INSERT IGNORE INTO classement (user_id, cle) VALUES (?, ?)')->execute([$userId, $cle]);
foreach ($valeurs as $colonne => $v) {
    db()->prepare("UPDATE classement SET $colonne = ? WHERE user_id = ? AND cle = ?")->execute([$v, $userId, $cle]);
}
respond(200);
