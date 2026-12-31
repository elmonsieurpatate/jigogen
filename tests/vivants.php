<?php
// Protéger les vivants : rien de leur vie ne sort.
declare(strict_types=1);
require __DIR__ . '/../api/vivants.php';

function verifie(bool $ok, string $nom): void
{
    if (!$ok) {
        fwrite(STDERR, "  ✗ $nom\n");
        exit(1);
    }
    echo "  ✓ $nom\n";
}

$ged = implode("\n", [
    '0 HEAD', '1 SOUR x', '1 NOTE Fichier de Julie Secret', '0 @U@ SUBM', '1 NAME Julie /Secret/',
    '0 @I1@ INDI', '1 NAME Julie /Secret/', '2 GIVN Julie', '1 SEX F', '1 BIRT', '2 DATE 3 MAY 1980', '2 PLAC Lieuprive',
    '1 OBJE @O1@', '1 NOTE @N1@', '1 SOUR @S1@', '1 _PERSO rougissant', '1 FAMS @F1@',
    '0 @I2@ INDI', '1 NAME Paul /Ancien/', '1 BIRT', '2 DATE 1850', '1 SOUR @S1@', '1 SOUR @S2@', '2 QUAY 3',
    '0 @I3@ INDI', '1 NAME Sans /Date/', '1 FAMS @F2@',
    '0 @I4@ INDI', '1 NAME Fils /Ancien/', '1 BIRT', '2 DATE ABT 1880', '1 FAMC @F2@',
    '0 @I5@ INDI', '1 NAME Mort /Jeune/', '1 BIRT', '2 DATE 1990', '1 DEAT Y',
    '0 @I6@ INDI', '1 NAME Force /Visible/', '1 BIRT', '2 DATE 1970', '1 _VIVANT non',
    '0 @I7@ INDI', '1 NAME Force /Cache/', '1 BIRT', '2 DATE 1800', '1 _VIVANT oui',
    '0 @F1@ FAM', '1 WIFE @I1@', '1 MARR', '2 DATE 2001', '1 NOTE mariage prive',
    '0 @F2@ FAM', '1 HUSB @I3@', '1 CHIL @I4@',
    '0 @N1@ NOTE Une confidence', '0 @O1@ OBJE', '1 FILE media/julie.jpg',
    '0 @S1@ SOUR', '1 TITL Acte de Julie', '0 @S2@ SOUR', '1 TITL Registre ancien', '0 _AUTRE', '1 NOTE inconnu', '0 TRLR']);
$vu = masquerVivants($ged, 2026);

foreach (['Julie', 'Secret', '1980', 'Lieuprive', 'julie.jpg', 'confidence', 'mariage prive', '2001', 'rougissant', 'Cache', 'inconnu'] as $secret) {
    verifie(!str_contains($vu, $secret), "« $secret » ne sort pas");
}
verifie(str_contains($vu, "0 @I1@ INDI\n1 NAME J. /S./\n1 SEX F\n1 FAMS @F1@\n1 _MASQUE Y\n"), 'un vivant garde ses initiales et ses liens');
verifie(str_contains($vu, "0 @F1@ FAM\n1 WIFE @I1@\n"), 'un couple vivant garde ses membres');
verifie(str_contains($vu, 'Paul /Ancien/') && str_contains($vu, "1 SOUR @S2@\n2 QUAY 3") && str_contains($vu, 'Registre ancien'), 'les ancêtres restent entiers');
verifie(!str_contains($vu, '@S1@'), 'pas de renvoi vers une source retirée');
verifie(str_contains($vu, 'Sans /Date/'), 'sans date, un enfant ancien suffit à dire décédé');
verifie(str_contains($vu, 'Mort /Jeune/') && str_contains($vu, 'Force /Visible/'), 'décès noté ou statut forcé : visible');

$prive = implode("\n", ['0 HEAD','0 @I1@ INDI','1 NAME Julie /Secret/','1 BIRT','2 DATE BET 1920 AND 1930','1 DEAT N',
    '1 SOUR @S1@','0 @S1@ SOUR','1 TITL Registre','1 OBJE @O1@','1 REPO @R1@','0 @O1@ OBJE','1 FILE media/secret.png',
    '2 TITL Pièce privée','0 @R1@ REPO','1 NAME Dépôt privé','0 @I2@ INDI','1 NAME Paul /Ancien/','1 BIRT','2 DATE 1850',
    '1 OBJE @O2@','0 @O2@ OBJE','1 FILE media/secret.png','0 @I3@ INDI','1 NAME Ancetre /Restreint/','1 BIRT','2 DATE 1890',
    '1 RESN privacy','0 @O3@ OBJE','1 FILE media/orphelin.png','0 TRLR']);
$vu = masquerVivants($prive, 2026);
foreach (['Julie /Secret/','Pièce privée','Dépôt privé','secret.png','orphelin.png','Ancetre /Restreint/'] as $secret) {
    verifie(!str_contains($vu,$secret),'confidentialité transitive et prudente : '.$secret);
}
$vu=masquerVivants($prive,2026,false);
verifie(str_contains($vu,'Julie /Secret/')&&!str_contains($vu,'Ancetre /Restreint/'),'la restriction explicite reste privée même si les vivants sont visibles');
$incertain="0 HEAD\n0 @I1@ INDI\n1 NAME Julie /Secret/\n1 BIRT\n2 DATE 1980\n1 DEAT\n2 NOTE Date non retrouvée\n0 TRLR\n";
verifie(!str_contains(masquerVivants($incertain,2026),'Julie /Secret/'),'une note de décès ne prouve pas le décès');
