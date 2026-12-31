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
    ['op' => 'memo.ajouter', 'cible' => '@I1@', 'titre' => 'Explications', 'texte' => "Ligne une.\nLigne deux."],
]);
$t = $o->g->texte();
$l = implode("\n", $o->g->lignes('@I1@'));
if (!preg_match('~1 FILE memo:[0-9a-f]{12}\n2 FORM txt\n2 TITL Explications\n1 NOTE Ligne une\.\n2 CONT Ligne deux\.~', str_replace("\r", '', $t))) { fwrite(STDERR, "memo.ajouter : KO\n"); exit(1); }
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
verifie(refuse($ged, [['op' => 'personne.supprimer', 'id' => '@I1@']], 'réservée'), 'l’assistant ne supprime pas');
verifie(refuse($ged, [['op' => 'personne.modifier', 'id' => '@I1@', 'champs' => ['profession' => "x\n0 @I9@ INDI"]]], 'interdits'), 'pas d’injection de lignes GEDCOM');
verifie(refuse($ged, [['op' => 'personne.modifier', 'id' => '@I1@', 'champs' => ['naissance.date' => 'vers 1900']]], 'format GEDCOM'), 'date mal formée refusée');

$o = new Operations(new Gedcom($ged));
$o->appliquer([
    ['op' => 'source.transcrire', 'source' => '@S1@', 'texte' => "Ligne une\nLigne deux"],
    ['op' => 'lien.ajouter', 'cible' => '@S1@', 'url' => 'https://example.org/acte', 'titre' => 'Registre'],
    ['op' => 'media.rattacher', 'id' => '@O1@', 'source' => '@S1@'],
]);
$s = implode("\n", $o->g->lignes('@S1@'));
verifie(str_contains($s, "1 TEXT Ligne une\n2 CONT Ligne deux") && str_contains($s, '1 OBJE @O1@'), 'transcription et lien rattachés à la source');
verifie(substr_count($s, '1 OBJE @O1@') === 1, 'le même média n’est rattaché qu’une fois');
verifie(refuse($o->g->texte(), [['op' => 'source.transcrire', 'source' => '@S1@', 'texte' => 'Autre']], 'ancien'), 'une transcription n’est pas écrasée à l’aveugle');

$p = new Operations(new Gedcom(implode("\n", ['0 HEAD', '0 @I1@ INDI', '1 NAME A /B/', '1 SEX M', '1 OCCU maçon',
    '1 BIRT', '2 DATE 1900', '2 PLAC Ici', '1 DEAT Y', '1 NOTE avant', '1 FAMS @F1@',
    '0 @I2@ INDI', '1 NAME C /B/', '1 FAMC @F1@', '0 @F1@ FAM', '1 HUSB @I1@', '1 CHIL @I2@', '0 TRLR'])), true);
$p->appliquer([['op' => 'personne.modifier', 'id' => '@I1@', 'champs' => ['profession' => '', 'naissance.lieu' => '', 'decede' => false],
    'ancien' => ['profession' => 'maçon', 'naissance.lieu' => 'Ici', 'decede' => 'oui']],
    ['op' => 'note.remplacer', 'cible' => '@I1@', 'texte' => 'après']]);
$f = implode("\n", $p->g->lignes('@I1@'));
verifie(!preg_match('~OCCU|PLAC|DEAT|avant~', $f) && str_contains($f, '2 DATE 1900') && str_contains($f, '1 NOTE après'), 'le propriétaire peut vider et remplacer');
$p->appliquer([['op' => 'personne.supprimer', 'id' => '@I1@']]);
verifie(!$p->g->existe('@I1@') && !$p->g->existe('@F1@') && !str_contains($p->g->texte(), 'FAMC'), 'suppression sans liens orphelins');

$o = new Operations(new Gedcom($ged), true);
$avant = count(preg_grep('~OBJE~', $o->g->lignes('@I1@')));
$o->appliquer([['op' => 'portrait.definir', 'id' => '@I1@', 'chemin' => 'media/a.jpg']]);
$o->appliquer([['op' => 'portrait.definir', 'id' => '@I1@', 'chemin' => 'media/b.jpg']]);
verifie(substr_count($o->g->texte(), '3 TYPE portrait') === 1 && count(preg_grep('~OBJE~', $o->g->lignes('@I1@'))) === $avant + 1 && str_contains($o->g->texte(), "1 FILE media/b.jpg\r\n2 FORM jpg\r\n3 TYPE portrait"), 'une seule photo de profil');
$o->appliquer([['op' => 'portrait.definir', 'id' => '@I1@', 'chemin' => '']]);
verifie(count(preg_grep('~OBJE~', $o->g->lignes('@I1@'))) === $avant, 'photo de profil retirée');
verifie(refuse($ged, [['op' => 'portrait.definir', 'id' => '@I1@', 'chemin' => 'media/a.jpg']], 'réservée'), 'Dot ne touche pas au portrait');

// les opérations de la fiche, au propriétaire seul
$fam = implode("\n", ['0 HEAD', '0 @I1@ INDI', '1 NAME A /B/', '0 @I2@ INDI', '1 NAME P /B/', '0 @I3@ INDI', '1 NAME M /C/', '0 @I4@ INDI', '1 NAME F /B/', '0 TRLR']) . "\n";
$f = new Operations(new Gedcom($fam), true);
$f->appliquer([['op' => 'fratrie.ajouter', 'id' => '@I1@', 'autre' => '@I4@']]);
$f->appliquer([['op' => 'parents.definir', 'id' => '@I1@', 'pere' => '@I2@', 'mere' => '@I3@', 'fratrie' => true]]);
verifie(in_array('1 HUSB @I2@', $f->g->lignes('@F1@'), true) && in_array('1 CHIL @I4@', $f->g->lignes('@F1@'), true), 'des frères sans parents les reçoivent ensemble');
$f->appliquer([['op' => 'parents.definir', 'id' => '@I1@', 'pere' => '@I2@', 'mere' => '']]);
verifie(!in_array('1 CHIL @I1@', $f->g->lignes('@F1@'), true) && count($f->g->ids('FAM')) === 2, 'un autre couple : une autre famille');
$f->appliquer([['op' => 'parents.definir', 'id' => '@I1@', 'pere' => '', 'mere' => '']]);
verifie(count($f->g->ids('FAM')) === 1 && !preg_grep('~FAMC~', $f->g->lignes('@I1@')), 'la famille qui ne relie plus rien disparaît');
$f->appliquer([['op' => 'union.definir', 'famille' => '@F1@', 'champs' => ['mariage.date' => '1900', 'mariage.lieu' => 'Ville', 'divorce' => true, 'divorce.date' => '1910']]]);
verifie(str_contains(implode("\n", $f->g->lignes('@F1@')), "1 MARR\n2 DATE 1900\n2 PLAC Ville\n1 DIV\n2 DATE 1910"), 'mariage et divorce');
$f->appliquer([['op' => 'union.definir', 'famille' => '@F1@', 'champs' => ['mariage.date' => '', 'mariage.lieu' => '', 'divorce' => false]]]);
verifie(!preg_grep('~MARR|DIV~', $f->g->lignes('@F1@')), 'tout vider efface l’union saisie');
$f->appliquer([['op' => 'fiabilite.definir', 'id' => '@I2@', 'niveau' => 2], ['op' => 'fiabilite.definir', 'id' => '@I2@', 'niveau' => 3], ['op' => 'source.noter', 'id' => '@I2@', 'texte' => 'Livret', 'niveau' => 1]]);
verifie(array_values(preg_grep('~SOUR|QUAY~', $f->g->lignes('@I2@'))) === ['1 SOUR Appréciation personnelle', '2 QUAY 3', '1 SOUR Livret', '2 QUAY 1'], 'fiabilité et source');
$f->appliquer([['op' => 'source.retirer', 'id' => '@I2@', 'rang' => 0]]);
verifie(!preg_grep('~Appréciation~', $f->g->lignes('@I2@')), 'source retirée');
$f->appliquer([['op' => 'media.ajouter', 'cible' => '@I1@', 'chemin' => 'media/x.jpg', 'titre' => 'Ancien']]);
$f->appliquer([['op' => 'media.definir', 'id' => '@O1@', 'titre' => 'Neuf', 'note' => "a\nb"], ['op' => 'dossiers.definir', 'personne' => '@I1@', 'dossiers' => ['Actes'], 'places' => ['@O1@' => 'Actes']]]);
verifie(array_slice($f->g->lignes('@O1@'), 1) === ['1 FILE media/x.jpg', '2 FORM jpg', '2 TITL Neuf', '1 NOTE a', '2 CONT b', '1 _DOSSIER Actes'], 'description et dossier d’un média');
$f->appliquer([['op' => 'media.retirer', 'cible' => '@I1@', 'media' => '@O1@']]);
verifie(!$f->g->existe('@O1@') && !preg_grep('~OBJE~', $f->g->lignes('@I1@')), 'média retiré');
verifie(refuse($fam, [['op' => 'parents.definir', 'id' => '@I1@', 'pere' => '@I2@']], 'réservée'), 'Dot ne change pas la filiation');

echo "dot: $total ok\n";
if (isset($argv[1])) {
    $o = new Operations(new Gedcom($ged));
    $o->appliquer([['op' => 'personne.creer', 'champs' => ['prenom' => 'Zoé', 'nom' => 'Essai', 'nom_naissance' => 'Test']], ['op' => 'citation.ajouter', 'cible' => '@I1@', 'source' => '@S1@', 'transcription' => 'Texte', 'certitude' => 2]]);
    file_put_contents($argv[1], $o->g->texte());
}
