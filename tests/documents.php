<?php
// Les opérations sur les documents, sur un GEDCOM inventé : rien ne se perd.
declare(strict_types=1);
require __DIR__ . '/../api/dot_ops.php';
require __DIR__ . '/../api/vivants.php';

function verifie(bool $ok, string $nom): void
{
    echo ($ok ? '  ✓ ' : '  ✗ ') . "$nom\n";
    if (!$ok) {
        exit(1);
    }
}

$depart = implode("\n", ['0 HEAD',
    '0 @I1@ INDI', '1 NAME Louis /Essai/', '1 BIRT', '2 DATE 1866', '2 SOUR @S1@', '3 PAGE Acte 98', '3 QUAY 3', '1 DEAT', '2 DATE 1932', '1 OBJE @O2@', '1 FAMS @F1@',
    '0 @I2@ INDI', '1 NAME Anne /Essai/', '1 BIRT', '2 DATE 1870', '1 DEAT Y', '1 FAMS @F1@',
    '0 @F1@ FAM', '1 HUSB @I1@', '1 WIFE @I2@', '1 MARR', '2 SOUR @S2@',
    '0 @S1@ SOUR', '1 TITL Naissance', '1 NOTE https://x.test/a', '1 OBJE @O1@',
    '0 @S2@ SOUR', '1 TITL Mariage', '1 AUTH Archives',
    '0 @S3@ SOUR', '1 TITL Naissance bis', '1 AUTH Mairie', '1 NOTE Trouvé ailleurs', '1 TEXT Né à six heures',
    '0 @O1@ OBJE', '1 FILE media/scan.jpg', '0 @O2@ OBJE', '1 FILE https://x.test/b', '0 TRLR']);
$faire = function (string $gedcom, array $ops, bool $proprietaire = true): string {
    $o = new Operations(new Gedcom($gedcom), $proprietaire);
    $o->appliquer($ops);
    return str_replace("\r", '', $o->g->texte());
};
$bloc = fn(string $g, string $id) => preg_match("~^0 $id .*\n(?:[1-9].*\n)*~m", $g, $m) ? $m[0] : '';

try {
    $faire($depart, [['op' => 'document.retirer', 'id' => '@S1@']], false);
    verifie(false, 'réservé au propriétaire');
} catch (OpErreur) {
    verifie(true, 'réservé au propriétaire');
}

$g = $faire($depart, [['op' => 'document.definir', 'id' => '@O2@', 'ref' => 'd', 'titre' => 'Décès', 'type' => 'deces', 'cote' => '3 E 1', 'certitude' => 2],
    ['op' => 'document.fichiers', 'id' => 'd', 'ajouter' => [['chemin' => 'media/p2.jpg'], ['url' => 'https://x.test/c']]]]);
$neuf = $bloc($g, '@S4@');
verifie(str_contains($neuf, '1 _TYPE deces') && str_contains($neuf, '1 _COTE 3 E 1') && str_contains($neuf, '1 _QUAY 2'), 'un média seul devient un document décrit');
verifie(substr_count($neuf, '1 OBJE ') === 3 && str_contains($bloc($g, '@I1@'), '1 OBJE @O2@'), 'avec ses fichiers, sans rien ôter à la fiche');

$g = $faire($depart, [['op' => 'document.personnes', 'id' => '@S1@', 'personnes' => [['id' => '@I1@', 'role' => 'Enfant'], ['id' => '@I2@', 'role' => 'Témoin']]]]);
verifie(str_contains($bloc($g, '@I1@'), "2 SOUR @S1@\n3 _ROLE Enfant\n3 PAGE Acte 98\n3 QUAY 3"), 'le rôle s’ajoute, la page et la certitude restent');
verifie(str_contains($bloc($g, '@I2@'), "1 SOUR @S1@\n2 _ROLE Témoin"), 'une personne de plus');
$g = $faire($g, [['op' => 'document.personnes', 'id' => '@S1@', 'personnes' => [['id' => '@I2@', 'role' => '']]]]);
verifie(!str_contains($bloc($g, '@I1@'), '@S1@') && str_contains($bloc($g, '@I2@'), '1 SOUR @S1@') && !str_contains($g, 'Témoin'), 'retirer une personne, effacer un rôle');

$g = $faire($depart, [['op' => 'document.fusionner', 'id' => '@S1@', 'absorber' => ['@S3@', '@O2@']]]);
$garde = $bloc($g, '@S1@');
verifie($bloc($g, '@S3@') === '' && str_contains($garde, 'Trouvé ailleurs') && str_contains($garde, 'Aussi intitulé : Naissance bis') && str_contains($garde, 'https://x.test/a'), 'regrouper additionne les notes');
verifie(str_contains($garde, '1 TEXT Né à six heures') && str_contains($garde, '1 AUTH Mairie') && str_contains($garde, '1 _ANCIEN @S3@') && str_contains($garde, '1 OBJE @O2@'), 'la transcription, la source, les fichiers');

$g = $faire($depart, [['op' => 'document.retirer', 'id' => '@S1@']]);
verifie(!str_contains($g, '@S1@') && !str_contains($g, 'media/scan.jpg') && str_contains($g, "2 DATE 1866") && str_contains($g, '@I1@ INDI'), 'retirer un document ne touche pas aux faits');

// un document d'un vivant : ni lui ni ses fichiers, même rattachés par la source seule
$vivant = implode("\n", ['0 HEAD', '0 @I1@ INDI', '1 NAME Zoé /Essai/', '1 BIRT', '2 DATE 2010', '1 SOUR @S1@', '1 OBJE @O1@',
    '0 @S1@ SOUR', '1 TITL Carnet de Zoé', '1 OBJE @O1@', '1 OBJE @O2@', '0 @S2@ SOUR', '1 TITL Album de Zoé', '1 OBJE @O1@',
    '0 @O1@ OBJE', '1 FILE media/un.jpg', '0 @O2@ OBJE', '1 FILE media/deux.jpg', '0 TRLR']);
$masque = masquerVivants($vivant, 2026);
verifie(!preg_match('~media/|Carnet|Album~', $masque), 'vie privée : document et fichiers partent ensemble');
