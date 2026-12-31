<?php
declare(strict_types=1);

// Protéger les vivants : ce qu'un visiteur reçoit d'un GEDCOM. Fonctions pures.
// Vivant : ni décès ni sépulture, et né il y a moins de 100 ans (ou sans rien
// qui prouve le contraire). « 1 _VIVANT oui|non » sur la fiche force le statut.

require_once __DIR__ . '/gedcom.php';

const AGE_VIVANT = 100;
const PARENT_AU_MOINS = 15;              // âge minimal pour un mariage ou un enfant

/** @return list<list<string>> les enregistrements « 0 … » du fichier */
function enregistrements(string $gedcom): array
{
    $recs = [];
    foreach (preg_split('~\r\n|\r|\n~', preg_replace('~^\xEF\xBB\xBF~', '', $gedcom)) as $ligne) {
        if ($ligne !== '' && (str_starts_with($ligne, '0 ') || $recs === [])) {
            $recs[] = [$ligne];
        } elseif ($ligne !== '') {
            $recs[count($recs) - 1][] = $ligne;
        }
    }
    return $recs;
}

/** Dernière année plausible d'une date, ou null si elle n'a pas de borne supérieure.
 * Les approximations laissent volontairement une marge de prudence. */
function anneeDe(array $rec, string ...$evenements): ?int
{
    $ans = [];
    foreach ($evenements as $tag) {
        foreach (Gedcom::blocs($rec, 1, $tag) as [$debut, $long]) {
            foreach (array_slice($rec, $debut, $long) as $ligne) {
                if (!preg_match('~^2 DATE (.+)$~', $ligne, $m)) continue;
                $date = trim($m[1]);
                // AFT et FROM sans TO n'ont pas de limite supérieure.
                if (preg_match('~^(AFT|FROM)\b~i', $date) && !preg_match('~\bTO\b~i', $date)) continue;
                if (!preg_match_all('~\b(\d{3,4})\b~', $date, $annees)) continue;
                $an = max(array_map('intval', $annees[1]));
                if (preg_match('~^(ABT|CAL|EST)\b~i', $date)) $an += 10;
                // Calendriers non pris en charge / dates libres : aucune déduction.
                if (preg_match('~^@#|^\(|\bINT\b~i', $date)) continue;
                $ans[] = $an;
            }
        }
    }
    return $ans ? max($ans) : null;
}

/** Une indication négative n'est jamais une preuve de décès. */
function decesConfirme(array $r): bool
{
    foreach (['DEAT', 'BURI', 'CREM'] as $tag) {
        foreach (Gedcom::blocs($r, 1, $tag) as [$d, $n]) {
            if (preg_match('~^1 \S+ N\s*$~i', $r[$d])) continue;
            if (preg_match('~^1 \S+ Y\s*$~i', $r[$d])) return true;
            if(anneeDe(array_merge([$r[0]],array_slice($r,$d,$n)),$tag)!==null)return true;
            if($tag!=='DEAT'&&Gedcom::blocs($r,2,'PLAC',$d,$d+$n))return true;
        }
    }
    return false;
}

function restrictionPrivee(array $r): bool
{
    return (bool) preg_grep('~^\d+ RESN (privacy|confidential|locked)(?:\s|$)~i', $r);
}

/** Les identifiants cités par les lignes de ce niveau et de ce tag. */
function cites(array $rec, string $tag): array
{
    return preg_match_all("~^1 $tag (@[^@]+@)~m", implode("\n", $rec), $m) ? $m[1] : [];
}

/** @return array<string,true> les vivants, par identifiant */
function vivants(array $recs, int $annee): array
{
    $personnes = $unions = [];
    foreach ($recs as $r) {
        if (preg_match('~^0 (@[^@]+@) (INDI|FAM)\b~', $r[0], $m)) {
            if ($m[2] === 'INDI') {
                // Deux enregistrements sous le même ID : on ne peut pas départager leur vie privée.
                $personnes[$m[1]] = isset($personnes[$m[1]]) ? [$r[0], '1 _VIVANT oui'] : $r;
            } else {
                $unions[$m[1]] = $r;
            }
        }
    }
    $vivants = [];
    foreach ($personnes as $id => $r) {
        $force = preg_match('~^1 _VIVANT (oui|non)\s*$~m', implode("\n", $r), $m) ? $m[1] : '';
        if (restrictionPrivee($r)) { $vivants[$id] = true; continue; }
        if ($force !== '') {
            if ($force === 'oui') {
                $vivants[$id] = true;
            }
            continue;
        }
        if (decesConfirme($r)) {
            continue;
        }
        $naissance = anneeDe($r, 'BIRT', 'CHR', 'BAPM');
        if ($naissance === null) {          // sans date : un mariage ou un enfant ancien suffit
            $indices = [];
            foreach (cites($r, 'FAMS') as $f) {
                $union = $unions[$f] ?? null;
                if ($union) {
                    $indices[] = anneeDe($union, 'MARR');
                    foreach (cites($union, 'CHIL') as $enfant) {
                        $indices[] = isset($personnes[$enfant]) ? anneeDe($personnes[$enfant], 'BIRT', 'CHR', 'BAPM') : null;
                    }
                }
            }
            $indices = array_filter($indices);
            $naissance = $indices ? min($indices) - PARENT_AU_MOINS : null;
        }
        if ($naissance === null || $annee - $naissance < AGE_VIVANT) {
            $vivants[$id] = true;
        }
    }
    return $vivants;
}

/** La fiche d'un vivant : des initiales et ses liens de famille, rien d'autre. */
function ficheMasquee(array $r): array
{
    $nom = preg_match('~^1 NAME (.*)$~m', implode("\n", $r), $m) ? $m[1] : '';
    [$prenom, $famille] = array_pad(explode('/', $nom), 2, '');
    $initiale = fn(string $s) => trim($s) === '' ? '?' : mb_strtoupper(mb_substr(trim($s), 0, 1)) . '.';
    $liens = array_values(preg_grep('~^1 (SEX [MFU]|FAM[CS] @[^@]+@)\s*$~', $r));
    return [$r[0], "1 NAME {$initiale($prenom)} /{$initiale($famille)}/", ...$liens, '1 _MASQUE Y'];
}

/** Retire les lignes qui renvoient à un enregistrement disparu, avec leurs sous-lignes. */
function sansRenvois(array $r, array $disparus, array $fichiersPrives = []): array
{
    $garde = [];
    $saute = null;
    foreach ($r as $ligne) {
        $niveau = (int) $ligne;
        if ($saute !== null && $niveau > $saute) {
            continue;
        }
        $prive = preg_match('~^\d+ \S+ (@[^@]+@)\s*$~', $ligne, $m) && isset($disparus[$m[1]]);
        $prive = $prive || (preg_match('~^\d+ FILE (.+?)\s*$~', $ligne, $m) && isset($fichiersPrives[$m[1]]));
        $saute = $prive ? $niveau : null;
        if ($saute === null) {
            $garde[] = $ligne;
        }
    }
    return $garde;
}

/** Références documentaires transitives d'un enregistrement. */
function referencesPrivees(array $r): array
{
    preg_match_all('~^\d+ (?:NOTE|SOUR|OBJE|REPO) (@[^@]+@)\s*$~m', implode("\n", $r), $m);
    return $m[1];
}

function masquerVivants(string $gedcom, ?int $annee = null, bool $masquerVivants = true): string
{
    $recs = enregistrements($gedcom);
    $vivants = $masquerVivants?vivants($recs,$annee??(int)date('Y')):[];
    if(!$masquerVivants)foreach($recs as $r)if(preg_match('~^0 (@[^@]+@) INDI\b~',$r[0],$m)&&restrictionPrivee($r))$vivants[$m[1]]=true;
    $sorties = $disparus = $documents = $fichiersPrives = [];
    foreach ($recs as $r) {
        preg_match('~^0 (?:(@[^@]+@) )?(\w+)~', $r[0], $m);
        [$id, $type] = [$m[1] ?? '', $m[2] ?? ''];
        $prive = false;
        if ($type === 'INDI' && preg_grep('~^1 _JIGO_ENTOURAGE Y\s*$~', $r)) {
            $prive=true; $disparus[$id]=true;
        } elseif ($type === 'INDI' && isset($vivants[$id])) {
            $prive = true;
            $sorties[] = ficheMasquee($r);
        } elseif ($type === 'FAM' && (restrictionPrivee($r) || array_intersect_key(
            array_flip([...cites($r, 'HUSB'), ...cites($r, 'WIFE'), ...cites($r, 'CHIL')]), $vivants))) {
            $prive = true;                   // un membre vivant : ni dates ni notes
            $sorties[] = [$r[0], ...array_values(preg_grep('~^1 (HUSB|WIFE|CHIL) @[^@]+@\s*$~', $r))];
        } elseif ($type === 'HEAD') {
            // En-tête minimal : l'identité de l'auteur et les commentaires ne sont pas publics.
            $sortie = [$r[0]];
            foreach (['GEDC','CHAR','LANG'] as $tag) {
                foreach (Gedcom::blocs($r,1,$tag) as [$d,$n]) array_push($sortie,...array_slice($r,$d,$n));
            }
            $sorties[] = $sortie;
        } elseif ($type === 'SUBM') {
            $sorties[] = [$r[0]];
        } elseif (in_array($type, ['SOUR','NOTE','OBJE','REPO'], true)) {
            $documents[$id] = $r;
            if (restrictionPrivee($r)) $disparus[$id] = true;
            $sorties[] = $r;
        } elseif (in_array($type, ['INDI','FAM','TRLR'], true)) {
            $sorties[] = $r;
        }
        if ($prive) {
            $disparus += array_fill_keys(referencesPrivees($r), true);
            preg_match_all('~^\d+ FILE (.+?)\s*$~m',implode("\n",$r),$f);
            $fichiersPrives += array_fill_keys($f[1],true);
        }
    }
    // Une source privée peut elle-même citer une note, un média ou un dépôt.
    $pile = array_keys($disparus);
    while ($pile) {
        $id = array_pop($pile);
        preg_match_all('~^\d+ FILE (.+?)\s*$~m',implode("\n",$documents[$id]??[]),$f);
        $fichiersPrives += array_fill_keys($f[1],true);
        foreach (referencesPrivees($documents[$id] ?? []) as $ref) {
            if (!isset($disparus[$ref])) { $disparus[$ref] = true; $pile[] = $ref; }
        }
    }
    // N'afficher que les documents reliés, même indirectement, à une fiche publique.
    $permis = [];
    $pile = [];
    foreach ($sorties as $r) {
        if (preg_match('~^0 @[^@]+@ (?:INDI|FAM)\b~',$r[0])) array_push($pile,...referencesPrivees($r));
    }
    while ($pile) {
        $id = array_pop($pile);
        if (isset($permis[$id]) || isset($disparus[$id]) || !isset($documents[$id])) continue;
        $permis[$id] = true;
        array_push($pile,...referencesPrivees($documents[$id]));
    }
    $disparus += array_diff_key(array_fill_keys(array_keys($documents),true), $permis);
    $lignes = [];
    foreach ($sorties as $r) {
        if (preg_match('~^0 (@[^@]+@) (SOUR|NOTE|OBJE|REPO)\b~', $r[0], $m) && isset($disparus[$m[1]])) continue;
        array_push($lignes, ...sansRenvois($r, $disparus, $fichiersPrives));
    }
    return implode("\n", $lignes) . "\n";
}
