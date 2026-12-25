<?php
declare(strict_types=1);

// Ce qu'un visiteur sans compte a le droit de voir d'un arbre.
//
// On ne « retire » rien du fichier : on en écrit un neuf avec seulement ce qui
// est listé ici. Notes, médias, textes des sources et tout le reste ne sortent
// jamais. Une personne vivante devient des initiales, sans date ni lieu.

/** Vivant : aucun décès noté, et né il y a moins de 100 ans (ou on ne sait pas). */
function estVivant(array $p): bool
{
    if ($p['decede']) {
        return false;
    }
    return $p['annee'] === null || $p['annee'] > (int) date('Y') - 100;
}

/** « Jean Marie /Le Denmat/ » -> « J. /L./ » */
function initiales(string $nom): string
{
    preg_match('~^([^/]*)(?:/([^/]*)/)?~u', $nom, $m);
    $i = static fn (string $s): string => trim($s) === '' ? '' : mb_strtoupper(mb_substr(trim($s), 0, 1)) . '.';
    $nomFamille = $i($m[2] ?? '');
    return trim($i($m[1] ?? '') . ($nomFamille === '' ? '' : " /$nomFamille/"));
}

/** Les personnes et les familles du fichier, réduites aux champs utiles. */
function lireArbre(string $gedcom): array
{
    $personnes = [];
    $familles  = [];
    $subm      = '';
    $type = $id = $bloc = null;
    foreach (preg_split('/\r\n|\r|\n/', $gedcom) as $ligne) {
        $ligne = ltrim($ligne, "\xEF\xBB\xBF \t");
        if (!preg_match('/^(\d) (?:(@[^@]+@) )?(\S+) ?(.*)$/', $ligne, $m)) {
            continue;
        }
        [, $niveau, $xref, $tag, $valeur] = $m;
        if ($niveau === '0') {
            [$type, $id, $bloc] = [$tag, $xref, null];
            if ($tag === 'INDI') {
                $personnes[$id] = ['nom' => '', 'sexe' => '', 'annee' => null, 'decede' => false,
                                   'BIRT' => [], 'DEAT' => [], 'liens' => [], 'quays' => []];
            } elseif ($tag === 'FAM') {
                $familles[$id] = ['membres' => [], 'MARR' => []];
            }
            continue;
        }
        if ($niveau === '1') {
            $bloc = $tag;
        }
        if ($type === 'SUBM' && $tag === 'NAME') {
            $subm = $valeur;
        } elseif ($type === 'INDI') {
            $p = &$personnes[$id];
            if ($niveau === '1') {
                match ($tag) {
                    'NAME'  => $p['nom'] = $p['nom'] ?: $valeur,
                    'SEX'   => $p['sexe'] = in_array($valeur, ['M', 'F'], true) ? $valeur : '',
                    'DEAT', 'BURI', 'CREM' => $p['decede'] = true,
                    'FAMC', 'FAMS' => $p['liens'][] = "1 $tag $valeur",
                    'SOUR'  => $p['quays'][] = null,
                    default => null,
                };
            } elseif ($niveau === '2') {
                if ($bloc === 'SOUR' && $tag === 'QUAY' && preg_match('/^[0-3]$/', $valeur)) {
                    $p['quays'][array_key_last($p['quays'])] = $valeur;
                }
                if (($bloc === 'BIRT' || $bloc === 'DEAT') && ($tag === 'DATE' || $tag === 'PLAC')) {
                    $p[$bloc][] = "2 $tag $valeur";
                }
                if (in_array($bloc, ['BIRT', 'CHR', 'BAPM'], true) && $tag === 'DATE'
                    && preg_match_all('/\b\d{4}\b/', $valeur, $annees)) {
                    $p['annee'] = max($p['annee'] ?? 0, (int) max($annees[0]));
                }
            }
            unset($p);
        } elseif ($type === 'FAM') {
            if ($niveau === '1' && in_array($tag, ['HUSB', 'WIFE', 'CHIL'], true)) {
                $familles[$id]['membres'][] = [$tag, $valeur];
            } elseif ($niveau === '2' && $bloc === 'MARR' && ($tag === 'DATE' || $tag === 'PLAC')) {
                $familles[$id]['MARR'][] = "2 $tag $valeur";
            }
        }
    }
    return [$personnes, $familles, $subm];
}

/** L'arbre tel qu'un visiteur le reçoit. */
function masquer(string $gedcom): string
{
    [$personnes, $familles] = lireArbre($gedcom);
    $sortie = ['0 HEAD', '1 CHAR UTF-8', '1 GEDC', '2 VERS 5.5.1'];
    foreach ($personnes as $id => $p) {
        $vivant = estVivant($p);
        $sortie[] = "0 $id INDI";
        $sortie[] = '1 NAME ' . ($vivant ? initiales($p['nom']) : $p['nom']);
        if ($p['sexe'] !== '') {
            $sortie[] = '1 SEX ' . $p['sexe'];
        }
        if (!$vivant) {
            foreach (['BIRT', 'DEAT'] as $ev) {
                if ($p[$ev] || ($ev === 'DEAT' && $p['decede'])) {
                    array_push($sortie, "1 $ev", ...$p[$ev]);
                }
            }
            foreach ($p['quays'] as $q) {
                array_push($sortie, '1 SOUR Source', ...($q === null ? [] : ["2 QUAY $q"]));
            }
        }
        array_push($sortie, ...$p['liens']);
    }
    foreach ($familles as $id => $f) {
        $sortie[] = "0 $id FAM";
        $unVivant = false;
        foreach ($f['membres'] as [$role, $qui]) {
            $sortie[] = "1 $role $qui";
            $unVivant = $unVivant || ($role !== 'CHIL' && isset($personnes[$qui]) && estVivant($personnes[$qui]));
        }
        if ($f['MARR'] && !$unVivant) {
            array_push($sortie, '1 MARR', ...$f['MARR']);
        }
    }
    $sortie[] = '0 TRLR';
    return implode("\n", $sortie) . "\n";
}

/** La personne centrale d'après le « SUBM » du fichier (les noms masqués ne
 *  permettent plus au navigateur de la retrouver). */
function centreDuFichier(string $gedcom): ?string
{
    [$personnes, , $subm] = lireArbre($gedcom);
    $net = static fn (string $s): string => mb_strtolower(trim((string) preg_replace('~[\s/]+~u', ' ', $s)));
    foreach ($personnes as $id => $p) {
        if ($subm !== '' && $net($p['nom']) === $net($subm)) {
            return $id;
        }
    }
    return null;
}
