<?php
declare(strict_types=1);
require_once __DIR__ . '/gedcom.php';

/** Contrôle l'import sans modifier une seule ligne du GEDCOM. Pas de réparation implicite. */
function examinerGedcom(string $texte): array
{
    $lignes=preg_split('~\r\n|\n|\r~',preg_replace('~^\xEF\xBB\xBF~','',$texte));
    $lignes=array_values(array_filter($lignes,fn($l)=>trim($l)!==''));
    if(count($lignes)<2||trim($lignes[0])!=='0 HEAD'||trim(end($lignes))!=='0 TRLR')throw new InvalidArgumentException('GEDCOM incomplet (HEAD/TRLR).');
    $types=$fams=$personnes=[]; $id=null;$type=null;$avant=0;$avertissements=[];
    foreach($lignes as $i=>$ligne){
        if(!preg_match('~^(\d+) (?:(@[^@\s]+@) )?([A-Za-z0-9_]+)(?: |$)~',$ligne,$m))throw new InvalidArgumentException('Ligne GEDCOM incorrecte n°'.($i+1));
        $niveau=(int)$m[1];$tag=$m[3];
        if($niveau>$avant+1)throw new InvalidArgumentException('Niveau GEDCOM incorrect ligne '.($i+1));
        $avant=$niveau;
        if($niveau===0){
            $id=$m[2]?:null;$type=$tag;
            if(($tag==='HEAD'&&$i!==0)||($tag==='TRLR'&&$i!==count($lignes)-1))throw new InvalidArgumentException('Plusieurs fichiers GEDCOM concaténés.');
            if($id!==null){if(isset($types[$id]))throw new InvalidArgumentException("Identifiant dupliqué : $id.");$types[$id]=$type;}
            if($id!==null&&$type==='FAM')$fams[$id]=['parents'=>[],'enfants'=>[]];
            if($id!==null&&$type==='INDI')$personnes[$id]=[];
        }elseif($niveau===1&&$id!==null&&preg_match('~^1 (HUSB|WIFE|CHIL|FAMC) (@[^@\s]+@)\s*$~',$ligne,$r)){
            if($type==='FAM'&&in_array($r[1],['HUSB','WIFE','CHIL'],true))$fams[$id][$r[1]==='CHIL'?'enfants':'parents'][]=$r[2];
            elseif($type==='INDI'&&$r[1]==='FAMC')$personnes[$id][]=$r[2];
        }
    }
    foreach($personnes as $enfant=>$familles)foreach($familles as $fam){
        if(!isset($fams[$fam])){$avertissements[]="Famille $fam introuvable ($enfant).";continue;}
        if(!in_array($enfant,$fams[$fam]['enfants'],true)){$fams[$fam]['enfants'][]=$enfant;$avertissements[]="Lien unilatéral $enfant / $fam.";}
    }
    $adj=$entrees=[];
    foreach($personnes as $p=>$_)$entrees[$p]=0;
    foreach($fams as $fam=>$f){
        if(count(array_unique($f['parents']))!==count($f['parents']))throw new InvalidArgumentException("Parent doublé dans $fam.");
        foreach($f['enfants'] as $c)foreach($f['parents'] as $p){
            if(!isset($personnes[$p],$personnes[$c])){$avertissements[]="Personne introuvable dans $fam ($p / $c).";continue;}
            if(!isset($adj[$p][$c])){$adj[$p][$c]=true;$entrees[$c]++;}
        }
    }
    $pile=array_keys(array_filter($entrees,fn($n)=>$n===0));$visites=0;
    while($pile){$p=array_pop($pile);$visites++;foreach(array_keys($adj[$p]??[]) as $c)if(--$entrees[$c]===0)$pile[]=$c;}
    if($visites!==count($personnes))throw new InvalidArgumentException('Cycle de filiation dans le fichier : import refusé.');
    $g=new Gedcom($texte);
    foreach(array_intersect_key($g->idsEntourage(),$g->personnesLiees()) as $id=>$_)throw new InvalidArgumentException("Personne hors arbre $id reliée à une famille : import refusé.");
    return array_slice(array_unique($avertissements),0,100);
}
