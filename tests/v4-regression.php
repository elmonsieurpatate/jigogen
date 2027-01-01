<?php
declare(strict_types=1);
require __DIR__.'/../api/dot_ops.php';

$n=0;
function ok(bool $condition,string $message):void {
    global $n;
    if(!$condition) throw new RuntimeException($message);
    $n++; echo "  ✓ $message\n";
}
function moteur(array $lignes):Operations {
    return new Operations(new Gedcom(implode("\n",['0 HEAD',...$lignes,'0 TRLR'])."\n"),true);
}
function refus(Operations $o,array $ops):bool {
    try {$o->appliquer($ops);return false;}catch(OpErreur $e){return true;}
}
$personnes=['0 @I1@ INDI','1 NAME A /Test/','0 @I2@ INDI','1 NAME B /Test/','0 @I3@ INDI','1 NAME C /Test/','0 @I4@ INDI','1 NAME D /Test/'];
foreach (['31 FEB 2026','29 FEB 2025','0 JAN 1866','BET 1900 AND 1800','FROM 1901 TO 1900'] as $date) {
    $o=moteur($personnes);ok(refus($o,[['op'=>'fiche.definir','id'=>'@I1@','champs'=>['naissance.date'=>$date]]]),"date invalide refusée : $date");
}
foreach (['29 FEB 1840','JAN 1866','ABT 1800','BET JAN 1800 AND 1800','FROM 1900'] as $date) {
    $o=moteur($personnes);$o->appliquer([['op'=>'fiche.definir','id'=>'@I1@','champs'=>['naissance.date'=>$date]]]);
    ok(in_array("2 DATE $date",$o->g->lignes('@I1@'),true),"date valable : $date");
}
$o=moteur($personnes);
$o->appliquer([['op'=>'parents.definir','id'=>'@I1@','pere'=>'@I2@','mere'=>'@I3@'],['op'=>'lien.definir','enfant'=>'@I1@','parent'=>'@I2@','certitude'=>'Hypothèse','note'=>'preuve père'],['op'=>'lien.definir','enfant'=>'@I1@','parent'=>'@I3@','certitude'=>'Prouvée','note'=>'preuve mère']]);
ok(refus($o,[['op'=>'parents.definir','id'=>'@I2@','pere'=>'@I1@']]),'cycle ascendant refusé');
ok(refus($o,[['op'=>'parents.definir','id'=>'@I1@','pere'=>'@I4@','mere'=>'@I4@']]),'même parent deux fois refusé');
$l=$o->g->lignes('@I1@');ok(in_array('3 NOTE preuve père',$l,true)&&in_array('3 NOTE preuve mère',$l,true),'preuves distinctes pour le père et la mère');
$o->appliquer([['op'=>'parents.definir','id'=>'@I1@','pere'=>'@I4@','mere'=>'@I3@']]);
$l=$o->g->lignes('@I1@');ok(!in_array('3 NOTE preuve père',$l,true)&&in_array('3 NOTE preuve mère',$l,true),'seule la preuve du parent conservé suit la filiation');
ok(refus($o,[['op'=>'famille.creer','mari'=>'@I1@','enfants'=>['@I3@']]]),'cycle refusé aussi par famille.creer');
$o=moteur(['0 @I1@ INDI','1 NAME A /Test/','1 FAMC @F1@','2 PEDI birth','2 _FIABILITE Hypothèse','2 NOTE preuve filiation','1 OCCU Cultivateur','0 @I2@ INDI','1 NAME B /Test/','1 FAMS @F1@','0 @I3@ INDI','1 NAME C /Test/','0 @F1@ FAM','1 HUSB @I2@','1 CHIL @I1@']);
$o->appliquer([['op'=>'parents.definir','id'=>'@I1@','pere'=>'@I3@']]);
$l=$o->g->lignes('@I1@');ok(!preg_grep('~^2 (PEDI|_FIABILITE|NOTE)~',$l)&&in_array('1 OCCU Cultivateur',$l,true),'pas de sous-blocs orphelins après changement de parent');
$o=moteur(['0 @I1@ INDI','1 NAME A /Test/','1 BIRT','2 DATE 1838','2 SOUR @S1@','3 PAGE 1','3 QUAY 3','3 DATA','4 TEXT naissance','1 DEAT','2 DATE 1891','2 SOUR @S1@','3 PAGE 22','3 QUAY 1','0 @I2@ INDI','1 NAME B /Test/','1 SOUR @S1@','2 PAGE 100','0 @S1@ SOUR','1 TITL Registre','1 NOTE Contexte partagé','1 TEXT Transcription du registre','0 @S2@ SOUR','1 TITL Autre']);
ok(refus($o,[['op'=>'citation.definir','cible'=>'@I1@','source'=>'@S1@','titre'=>'Registre','cote'=>'33']]),'citation ambiguë refusée');
$o->appliquer([['op'=>'citation.definir','cible'=>'@I1@','source'=>'@S1@','rangCitation'=>1,'titre'=>'Registre','cote'=>'33','champsSource'=>[]]]);
$l=$o->g->lignes('@I1@');ok(in_array('3 PAGE 1',$l,true)&&in_array('3 PAGE 33',$l,true)&&!in_array('3 PAGE 22',$l,true),'seule la cote choisie change');
ok(in_array('2 PAGE 100',$o->g->lignes('@I2@'),true)&&in_array('1 NOTE Contexte partagé',$o->g->lignes('@S1@'),true),'autre citation et métadonnées intactes');
ok(refus($o,[['op'=>'citation.definir','cible'=>'@I1@','source'=>'@S1@','rangCitation'=>1,'titre'=>'Autre nom','champsSource'=>['TITL']]]),'source partagée : confirmation exigée');
$o->appliquer([['op'=>'evenement.definir','cible'=>'@I1@','type'=>'BIRT','rang'=>0,'date'=>'1838','source'=>'@S2@']]);
$l=$o->g->lignes('@I1@');ok(in_array('4 TEXT naissance',$l,true)&&in_array('3 QUAY 3',$l,true)&&in_array('2 SOUR @S2@',$l,true),'ajout de source sans écraser les preuves existantes');
ok(refus($o,[['op'=>'citation.retirer','cible'=>'@I1@','source'=>'@S1@']]),'retrait ambigu refusé');
$o->appliquer([['op'=>'citation.retirer','cible'=>'@I1@','source'=>'@S1@','rangCitation'=>1]]);
$l=$o->g->lignes('@I1@');ok(in_array('3 PAGE 1',$l,true)&&!in_array('3 PAGE 33',$l,true),'retrait limité à une citation');
ok($o->g->existe('@S1@'),'la source commune existe toujours');
$o=moteur($personnes);
$o->appliquer([['op'=>'personne.supprimer','id'=>'@I2@']]);
$ids=$o->appliquer([['op'=>'personne.creer','ref'=>'nouveau','champs'=>['prenom'=>'Inconnu']]]);
ok($ids['nouveau']!=='@I2@','identifiant supprimé jamais réattribué dans cet arbre');
$o=moteur($personnes);
$ids=$o->appliquer([['op'=>'media.ajouter','ref'=>'photo','cible'=>'@I1@','chemin'=>'media/acte.jpg','titre'=>'Acte'],['op'=>'media.lier','id'=>'photo','personnes'=>['@I1@','@I2@']]]);
ok(in_array("1 OBJE ".$ids['photo'],$o->g->lignes('@I2@'),true),'média créé et lié atomiquement à plusieurs personnes');
echo "v4: $n assertions OK\n";

$g=new Operations(new Gedcom("0 HEAD\n0 @I1@ INDI\n1 NAME A /One/\n1 SOUR @S1@\n2 PAGE 1\n2 DATA\n3 DATE 1850\n3 TEXT Texte initial\n0 @S1@ SOUR\n1 TITL Registre\n0 TRLR\n"),true);
$g->appliquer([['op'=>'citation.definir','cible'=>'@I1@','source'=>'@S1@','titre'=>'Registre','champsSource'=>[],'nouvelleCitation'=>true,'cote'=>'22','texteCitation'=>'autre']]);
$g->appliquer([['op'=>'citation.definir','cible'=>'@I1@','source'=>'@S1@','titre'=>'Registre','champsSource'=>[],'rangCitation'=>0,'texteCitation'=>'corrigé']]);
$txt=$g->g->texte();
ok(substr_count($txt,'1 SOUR @S1@')===2&&str_contains($txt,'2 PAGE 22')&&str_contains($txt,'3 DATE 1850')&&str_contains($txt,'3 TEXT corrigé'),'citation ajoutée, édition transcription sans perdre DATE');

require_once __DIR__.'/../api/gedcom_validation.php';
$incomplet="0 HEAD\n0 @I1@ INDI\n1 NAME Parent /Test/\n0 @I2@ INDI\n1 NAME Enfant /Test/\n0 @F1@ FAM\n1 HUSB @I1@\n1 CHIL @I2@\n0 TRLR\n";
$g=new Operations(new Gedcom($incomplet),true);
ok(refus($g,[['op'=>'parents.definir','id'=>'@I1@','pere'=>'@I2@']]),'cycle refusé malgré backlink FAMC absent');
foreach(["0 HEAD\n0 @I1@ INDI\n0 @I1@ INDI\n0 TRLR\n",str_replace("0 TRLR","0 @F2@ FAM\n1 HUSB @I2@\n1 CHIL @I1@\n0 TRLR",$incomplet)] as $invalide){
    try{examinerGedcom($invalide);$rejet=false;}catch(InvalidArgumentException){$rejet=true;}
    ok($rejet,'import ambigu ou cycle refusé');
}
$g=new Operations(new Gedcom("0 HEAD\n0 @I1@ INDI\n1 NAME A /One/\n1 BIRT\n2 DATE 1880\n2 PLAC Ancien\n3 MAP\n4 LATI N47\n4 LONG W1\n3 NOTE Preuve\n0 TRLR\n"),true);
$g->appliquer([['op'=>'evenement.definir','cible'=>'@I1@','type'=>'BIRT','rang'=>0,'lieu'=>'Nouveau']]);
ok(str_contains($g->g->texte(),'4 LATI N47')&&str_contains($g->g->texte(),'3 NOTE Preuve'),'édition du lieu conserve coordonnées et preuve');
$g=new Operations(new Gedcom("0 HEAD\n0 @I1@ INDI\n1 NAME A /One/\n0 TRLR\n"),true);
$g->appliquer([['op'=>'personne.modifier','id'=>'@I1@','champs'=>['decede'=>'non']]]);
ok(!str_contains($g->g->texte(),'1 DEAT Y'),'non ne déclare pas un décès');

// Catégorie réversible : aucun transfert ni perte d'identifiant ou de contenu.
$catGed="0 HEAD\n0 @I1@ INDI\n1 NAME Reference /Fictive/\n0 @I2@ INDI\n1 NAME Tiers /Fictif/\n1 BIRT\n2 DATE 1838\n2 SOUR @S1@\n1 NOTE Note privée\n1 OCCU Domestique\n1 OBJE @O1@\n0 @S1@ SOUR\n1 TITL Registre fictif\n0 @O1@ OBJE\n1 FILE media/test.jpg\n0 TRLR\n";
$cat=new Operations(new Gedcom($catGed),true,'@I1@');
$videCat=new Operations(new Gedcom("0 HEAD\n0 TRLR\n"),true);
$refCat=$videCat->appliquer([['op'=>'personne.creer','ref'=>'premiere','categorie'=>'entourage','champs'=>['prenom'=>'Voisin','nom'=>'TEST']]])['premiere'];
ok($videCat->g->estEntourage($refCat)&&$videCat->g->referenceFamiliale('')===null,'la première personne peut être hors arbre sans créer de référence fictive');
$basculer=['op'=>'personne.categorie','id'=>'@I2@','categorie'=>'entourage'];
$cat->appliquer([$basculer]);
ok($cat->g->estEntourage('@I2@')&&str_replace("1 _JIGO_ENTOURAGE Y\n",'',$cat->g->texte())===$catGed,'classer conserve strictement toutes les lignes et références du même INDI');
ok(!$cat->g->estEntourage('@I1@')&&refus($cat,[['op'=>'personne.categorie','id'=>'@I1@','categorie'=>'entourage']]),'la personne de référence reste dans l’arbre');
$hors=$cat->g->texte();
ok(refus(new Operations(new Gedcom($hors),true),[['op'=>'famille.creer','mari'=>'@I1@','enfants'=>['@I2@']]]),'une personne hors arbre ne peut pas être ajoutée à une famille');
ok(refus(new Operations(new Gedcom($hors),true),[['op'=>'parents.definir','id'=>'@I1@','pere'=>'@I2@']]),'changer la filiation d’un proche hors arbre refusé aussi');
$cat->appliquer([['op'=>'personne.categorie','id'=>'@I2@','categorie'=>'famille']]);
ok($cat->g->texte()===$catGed,'retour à Famille strictement identique au GEDCOM initial');
$lie=str_replace('0 TRLR',"0 @F1@ FAM\n1 WIFE @I2@\n0 TRLR",$catGed);
ok(refus(new Operations(new Gedcom($lie),true),[$basculer]),'un lien familial unilatéral suffit à interdire la bascule');
try {examinerGedcom(str_replace('0 TRLR',"0 @F1@ FAM\n1 WIFE @I2@\n0 TRLR",$hors));$rejet=false;}catch(InvalidArgumentException){$rejet=true;}
ok($rejet,'import incohérent de personne hors arbre avec famille refusé');
require_once __DIR__.'/../api/vivants.php';
$public=masquerVivants($hors,2026,false);
ok(!str_contains($public,'@I2@')&&!str_contains($public,'Tiers')&&!str_contains($public,'Note privée')&&!str_contains($public,'media/test.jpg')&&!str_contains($public,'Registre fictif'),'partage même sans masquage des vivants exclut identité, notes, source et scan de la fiche hors arbre');
