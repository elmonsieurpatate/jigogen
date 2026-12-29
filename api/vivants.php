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

/** La première année des événements donnés, ou null. */
function anneeDe(array $rec, string ...$evenements): ?int
{
    foreach ($evenements as $tag) {
        foreach (Gedcom::blocs($rec, 1, $tag) as [$debut, $long]) {
            foreach (array_slice($rec, $debut, $long) as $ligne) {
                if (preg_match('~^2 DATE .*?\b(\d{3,4})\b~', $ligne, $m)) {
                    return (int) $m[1];
                }
            }
        }
    }
    return null;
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
                $personnes[$m[1]] = $r;
            } else {
                $unions[$m[1]] = $r;
            }
        }
    }
    $vivants = [];
    foreach ($personnes as $id => $r) {
        $force = preg_match('~^1 _VIVANT (oui|non)\s*$~m', implode("\n", $r), $m) ? $m[1] : '';
        if ($force !== '') {
            if ($force === 'oui') {
                $vivants[$id] = true;
            }
            continue;
        }
        if (Gedcom::blocs($r, 1, 'DEAT') || Gedcom::blocs($r, 1, 'BURI') || Gedcom::blocs($r, 1, 'CREM')) {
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
function sansRenvois(array $r, array $disparus): array
{
    $garde = [];
    $saute = null;
    foreach ($r as $ligne) {
        $niveau = (int) $ligne;
        if ($saute !== null && $niveau > $saute) {
            continue;
        }
        $saute = preg_match('~^\d+ \w+ (@[^@]+@)\s*$~', $ligne, $m) && isset($disparus[$m[1]]) ? $niveau : null;
        if ($saute === null) {
            $garde[] = $ligne;
        }
    }
    return $garde;
}

function masquerVivants(string $gedcom, ?int $annee = null): string
{
    $recs = enregistrements($gedcom);
    $vivants = vivants($recs, $annee ?? (int) date('Y'));
    $sorties = $disparus = [];
    foreach ($recs as $r) {
        preg_match('~^0 (?:(@[^@]+@) )?(\w+)~', $r[0], $m);
        [$id, $type] = [$m[1] ?? '', $m[2] ?? ''];
        $prive = false;
        if ($type === 'INDI' && isset($vivants[$id])) {
            $prive = true;
            $sorties[] = ficheMasquee($r);
        } elseif ($type === 'FAM' && array_intersect_key(array_flip([...cites($r, 'HUSB'), ...cites($r, 'WIFE')]), $vivants)) {
            $prive = true;                   // un couple vivant : ni dates ni notes
            $sorties[] = [$r[0], ...array_values(preg_grep('~^1 (HUSB|WIFE|CHIL) @[^@]+@\s*$~', $r))];
        } elseif ($type === 'HEAD') {
            foreach (array_reverse(Gedcom::blocs($r, 1, 'NOTE')) as [$debut, $long]) {
                array_splice($r, $debut, $long);
            }
            $sorties[] = $r;
        } elseif ($type === 'SUBM') {
            $sorties[] = [$r[0]];            // l'auteur du fichier est sans doute vivant
        } elseif (in_array($type, ['INDI', 'FAM', 'SOUR', 'NOTE', 'OBJE', 'REPO', 'TRLR'], true)) {
            $sorties[] = $r;
        }
        // les notes, sources et pièces citées par un vivant partent avec ses détails
        if ($prive && preg_match_all('~^\d+ (?:NOTE|SOUR|OBJE) (@[^@]+@)~m', implode("\n", $r), $refs)) {
            $disparus += array_fill_keys($refs[1], true);
        }
    }
    // un document et ses fichiers partent ensemble, qu'on ait cité l'un ou l'autre
    do {
        $avant = count($disparus);
        foreach ($sorties as $r) {
            if (preg_match('~^0 (@[^@]+@) SOUR\b~', $r[0], $m) && preg_match_all('~^\d+ OBJE (@[^@]+@)~m', implode("\n", $r), $refs)
                && (isset($disparus[$m[1]]) || array_intersect_key(array_flip($refs[1]), $disparus))) {
                $disparus += [$m[1] => true] + array_fill_keys($refs[1], true);
            }
        }
    } while (count($disparus) > $avant);
    $lignes = [];
    foreach ($sorties as $r) {
        if (preg_match('~^0 (@[^@]+@) (SOUR|NOTE|OBJE)\b~', $r[0], $m) && isset($disparus[$m[1]])) {
            continue;
        }
        array_push($lignes, ...sansRenvois($r, $disparus));
    }
    return implode("\n", $lignes) . "\n";
}
