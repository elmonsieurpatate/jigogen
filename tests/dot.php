<?php
// Les opérations de l'assistant sur un GEDCOM inventé.
declare(strict_types=1);
require __DIR__ . '/../api/dot_ops.php';

$ged = implode("\r\n", ['0 HEAD', '1 CHAR UTF-8',
    '0 @I1@ INDI', '1 NAME Paul /Essai/', '2 GIVN Paul', '2 SURN Essai', '1 SEX M', '1 BIRT', '2 DATE 1900', '2 SOUR @S1@', '1 NOTE Saisi à la main.', '1 _PERSO gardé',
    '0 @S1@ SOUR', '1 TITL Registre inventé', '0 TRLR']) . "\r\n";

$total = 0;
function verifie(bool $ok, string $nom): void
{
    global $total;
    if (!$ok) {
        fwrite(STDERR, "  ✗ $nom\n");
        exit(1);
    }
    $total++;
    echo "  ✓ $nom\n";
}
function refuse(string $ged, array $ops, string $motif): bool
{
    try {
        (new Operations(new Gedcom($ged)))->appliquer($ops);
    } catch (OpErreur $e) {
        return str_contains($e->getMessage(), $motif);
    }
    return false;
}

verifie((new Gedcom($ged))->texte() === $ged, 'sans modification, le fichier ressort à l’identique');

$o = new Operations(new Gedcom($ged));
$ids = $o->appliquer([
    ['op' => 'personne.creer', 'ref' => 'mere', 'champs' => ['prenom' => 'Anne', 'nom' => 'Essai', 'nom_naissance' => 'Modèle', 'sexe' => 'F', 'naissance' => ['date' => '3 MAY 1875', 'lieu' => 'Ville Fictive']]],
    ['op' => 'famille.creer', 'ref' => 'f', 'femme' => 'mere', 'enfants' => ['@I1@']],
    ['op' => 'famille.modifier', 'id' => 'f', 'champs' => ['mariage' => ['date' => '1899']]],
    ['op' => 'source.creer', 'ref' => 's', 'titre' => 'Acte fictif', 'lien' => 'https://example.org/acte'],
    ['op' => 'citation.ajouter', 'cible' => '@I1@', 'sur' => 'BIRT', 'source' => 's', 'page' => 'vue 2', 'certitude' => 3, 'transcription' => "Ligne une\nLigne deux " . str_repeat('mot ', 80)],
    ['op' => 'evenement.ajouter', 'cible' => '@I1@', 'type' => 'RESI', 'date' => '1921', 'lieu' => 'Ville Fictive'],
    ['op' => 'note.ajouter', 'cible' => '@I1@', 'texte' => 'Complément.'],
    ['op' => 'lien.ajouter', 'cible' => '@I1@', 'url' => 'https://example.org/p.pdf', 'titre' => 'Scan', 'description' => 'Fictif'],
]);
$t = $o->g->texte();
$l = implode("\n", $o->g->lignes('@I1@'));
verifie($ids === ['mere' => '@I2@', 'f' => '@F1@', 's' => '@S2@'], 'les identifiants créés sont rendus');
verifie(str_contains($t, "2 TYPE birth") && str_contains($t, "2 SURN Modèle") && str_contains($t, '1 FAMS @F1@'), 'personne, nom de naissance et famille liés');
verifie(str_contains($l, "1 _PERSO gardé") && str_contains($l, "1 NOTE Saisi à la main.\n2 CONT Complément."), 'la saisie existante est gardée, la note complétée');
verifie((bool) preg_match('~1 BIRT\n2 DATE 1900\n2 SOUR @S1@\n2 SOUR @S2@\n3 PAGE vue 2\n3 DATA\n4 TEXT Ligne une\n5 CONT Ligne deux~', $l) && str_contains($l, '3 QUAY 3'), 'citation sur la naissance, avec transcription et certitude');
verifie(max(array_map('mb_strlen', explode("\r\n", $t))) <= 255, 'les lignes longues sont coupées');
verifie((new Operations($o->g))->champs('@I2@')['nom_naissance'] === 'Modèle', 'le nom de naissance se relit');

verifie(refuse($ged, [['op' => 'personne.modifier', 'id' => '@I1@', 'champs' => ['naissance.date' => '1901']]], 'contient déjà « 1900 »'), 'une valeur saisie n’est pas écrasée à l’aveugle');
$o = new Operations(new Gedcom($ged));
$o->appliquer([['op' => 'personne.modifier', 'id' => '@I1@', 'champs' => ['naissance.date' => '1901'], 'ancien' => ['naissance.date' => '1900']]]);
verifie(str_contains($o->g->texte(), "2 DATE 1901\r\n2 SOUR @S1@"), 'remplacée en citant l’ancienne, ses sources restent');
verifie(refuse($ged, [['op' => 'personne.supprimer', 'id' => '@I1@']], 'inconnu'), 'aucune suppression possible');
verifie(refuse($ged, [['op' => 'personne.modifier', 'id' => '@I1@', 'champs' => ['profession' => "x\n0 @I9@ INDI"]]], 'interdits'), 'pas d’injection de lignes GEDCOM');
verifie(refuse($ged, [['op' => 'personne.modifier', 'id' => '@I1@', 'champs' => ['naissance.date' => 'vers 1900']]], 'format GEDCOM'), 'date mal formée refusée');

echo "dot: $total ok\n";
if (isset($argv[1])) {
    $o = new Operations(new Gedcom($ged));
    $o->appliquer([['op' => 'personne.creer', 'champs' => ['prenom' => 'Zoé', 'nom' => 'Essai', 'nom_naissance' => 'Test']], ['op' => 'citation.ajouter', 'cible' => '@I1@', 'source' => '@S1@', 'transcription' => 'Texte', 'certitude' => 2]]);
    file_put_contents($argv[1], $o->g->texte());
}
