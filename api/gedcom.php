<?php
declare(strict_types=1);

// Un GEDCOM vu comme une suite d'enregistrements (« 0 ... »), chacun étant la
// liste de ses lignes. On ne réécrit que les lignes qu'on modifie : tout le
// reste, saisies à la main comprises, ressort à l'identique.

final class Gedcom
{
    /** @var list<list<string>> */
    private array $recs = [];
    private string $eol;

    public function __construct(string $texte)
    {
        $texte = preg_replace('~^\xEF\xBB\xBF~', '', $texte);
        $this->eol = str_contains($texte, "\r\n") ? "\r\n" : "\n";
        foreach (preg_split('~\r\n|\r|\n~', $texte) as $ligne) {
            if ($ligne === '') {
                continue;
            }
            if (str_starts_with($ligne, '0 ') || $this->recs === []) {
                $this->recs[] = [$ligne];
            } else {
                $this->recs[count($this->recs) - 1][] = $ligne;
            }
        }
    }

    public function texte(): string
    {
        return implode($this->eol, array_merge(...$this->recs)) . $this->eol;
    }

    /** Position de l'enregistrement « 0 @id@ TYPE », ou null. */
    private function position(string $id, string $type = ''): ?int
    {
        foreach ($this->recs as $i => $r) {
            if (preg_match('~^0 (@[^@]+@) (\w+)~', $r[0], $m) && $m[1] === $id && ($type === '' || $m[2] === $type)) {
                return $i;
            }
        }
        return null;
    }

    public function existe(string $id, string $type = ''): bool
    {
        return $this->position($id, $type) !== null;
    }

    /** @return list<string> les lignes de l'enregistrement */
    public function lignes(string $id): array
    {
        $i = $this->position($id);
        return $i === null ? [] : $this->recs[$i];
    }

    /** Une fiche privée classée hors arbre, conservée avec son identifiant GEDCOM. */
    public function estEntourage(string $id): bool
    {
        return (bool) preg_grep('~^1 _JIGO_ENTOURAGE Y\s*$~', $this->lignes($id));
    }

    /** @return array<string,true> ensemble des personnes classées hors arbre. */
    public function idsEntourage(): array
    {
        $ids=[];
        foreach($this->recs as $r)if(preg_match('~^0 (@[^@]+@) INDI\b~',$r[0],$m)&&preg_grep('~^1 _JIGO_ENTOURAGE Y\s*$~',$r))$ids[$m[1]]=true;
        return $ids;
    }

    /** Détecter aussi les liens unilatéraux des anciens imports. */
    public function personnesLiees(): array
    {
        $ids = [];
        foreach ($this->recs as $r) {
            if (preg_match('~^0 (@[^@]+@) INDI\b~', $r[0], $m) && preg_grep('~^1 (FAMC|FAMS)( |$)~', $r)) $ids[$m[1]] = true;
            if (preg_match('~^0 @[^@]+@ FAM\b~', $r[0])) foreach ($r as $l) {
                if (preg_match('~^1 (HUSB|WIFE|CHIL) (@[^@]+@)\s*$~', $l, $m)) $ids[$m[2]] = true;
            }
        }
        return $ids;
    }

    public function referenceFamiliale(string $reglage = ''): ?string
    {
        $ids = []; $auteur = ''; $hors = $this->idsEntourage();
        foreach ($this->recs as $r) {
            if (preg_match('~^0 (@[^@]+@) INDI\b~',$r[0],$m) && !isset($hors[$m[1]])) $ids[$m[1]] = $r;
            if ($auteur === '' && preg_match('~^0 (?:@[^@]+@ )?SUBM\b~',$r[0])) {
                foreach ($r as $l) if (str_starts_with($l, '1 NAME ')) { $auteur=trim(preg_replace('~\s+~',' ',str_replace('/','',self::valeur($l)))); break; }
            }
        }
        if (isset($ids[$reglage])) return $reglage;
        // Même priorité que le client : réglage, auteur SUBM, première fiche familiale.
        if ($auteur !== '') foreach ($ids as $id=>$r) {
            $noms=self::blocs($r,1,'NAME');$nom=$noms[0]??null;
            foreach ($noms as [$d,$n]) if(in_array('2 TYPE married',array_slice($r,$d,$n),true)) {$nom=[$d,$n];break;}
            if($nom){$parts=explode('/',self::valeur($r[$nom[0]]));$nomComplet=trim(trim($parts[0]).' '.trim($parts[1]??''))?:'Sans nom';
                if(mb_strtolower($nomComplet)===mb_strtolower($auteur))return $id;}
        }
        return array_key_first($ids);
    }

    /** @param list<string> $lignes */
    public function remplacer(string $id, array $lignes): void
    {
        $this->recs[$this->position($id)] = array_values($lignes);
    }

    public function supprimer(string $id): void
    {
        $position = $this->position($id);
        if ($position === null) return;
        array_splice($this->recs, $position, 1);
        // Les notes et les tâches externes peuvent encore porter l'ancien identifiant.
        // Une marque de réservation sans pointeur GEDCOM évite de les rattacher à un nouvel individu.
        foreach ($this->recs as &$record) {
            if ($record[0] !== '0 HEAD') continue;
            $marque = '1 _JIGO_ID_RETIRE ' . trim($id, '@');
            if (!in_array($marque, $record, true)) $record[] = $marque;
            break;
        }
        unset($record);
    }

    /** @return list<string> les identifiants d'un type, dans l'ordre du fichier */
    public function ids(string $type): array
    {
        $ids = [];
        foreach ($this->recs as $r) {
            if (preg_match('~^0 (@[^@]+@) ' . $type . '\b~', $r[0], $m)) {
                $ids[] = $m[1];
            }
        }
        return $ids;
    }

    /** Crée un enregistrement après ceux du même type, et rend son identifiant. */
    public function creer(string $type, string $lettre, array $lignes = []): string
    {
        $n = 1;
        $reserves = [];
        foreach ($this->recs as $record) {
            if ($record[0] === '0 HEAD') foreach ($record as $ligne) {
                if (str_starts_with($ligne, '1 _JIGO_ID_RETIRE ')) $reserves[substr($ligne, strlen('1 _JIGO_ID_RETIRE '))] = true;
            }
        }
        while ($this->existe("@$lettre$n@") || isset($reserves["$lettre$n"])) {
            $n++;
        }
        $id = "@$lettre$n@";
        $place = count($this->recs);
        foreach ($this->recs as $i => $r) {
            if (str_starts_with($r[0], '0 TRLR')) {
                $place = min($place, $i);
            }
        }
        foreach ($this->recs as $i => $r) {
            if (preg_match('~^0 @[^@]+@ ' . $type . '\b~', $r[0])) {
                $place = $i + 1;
            }
        }
        array_splice($this->recs, $place, 0, [array_merge(["0 $id $type"], $lignes)]);
        return $id;
    }

    // ── Dans un enregistrement : des blocs (une ligne et ses sous-lignes) ──

    /** @return list<array{0:int,1:int}> [début, longueur] de chaque bloc « niveau TAG » */
    public static function blocs(array $lignes, int $niveau, string $tag, int $de = 0, ?int $jusqua = null): array
    {
        $blocs = [];
        $jusqua ??= count($lignes);
        for ($i = $de; $i < $jusqua; $i++) {
            if (!preg_match("~^$niveau $tag( |$)~", $lignes[$i])) {
                continue;
            }
            $j = $i + 1;
            while ($j < $jusqua && (int) $lignes[$j] > $niveau) {
                $j++;
            }
            $blocs[] = [$i, $j - $i];
        }
        return $blocs;
    }

    /** La valeur d'une ligne « niveau TAG valeur ». */
    public static function valeur(string $ligne): string
    {
        return preg_match('~^\d+ \S+ (.*)$~', $ligne, $m) ? $m[1] : '';
    }

    /** Le texte d'un bloc, suites CONT et CONC comprises. */
    public static function texteDe(array $lignes, int $debut): string
    {
        $niveau = (int) $lignes[$debut];
        $texte = self::valeur($lignes[$debut]);
        for ($i = $debut + 1; $i < count($lignes) && (int) $lignes[$i] > $niveau; $i++) {
            if (preg_match('~^' . ($niveau + 1) . ' (CONT|CONC) ?(.*)$~', $lignes[$i], $m)) {
                $texte .= ($m[1] === 'CONT' ? "\n" : '') . $m[2];
            }
        }
        return $texte;
    }

    /** « niveau TAG texte », coupé en CONT (retours à la ligne) et CONC (longueur).
     *  @return list<string> */
    public static function enLignes(int $niveau, string $tag, string $texte): array
    {
        $lignes = [];
        foreach (explode("\n", str_replace("\r", '', $texte)) as $i => $ligne) {
            // jamais de coupe à côté d'une espace : certains lecteurs la perdent
            preg_match_all('~.{1,180}(?:\S(?!\s)|$)|.+~u', $ligne, $m);
            foreach ($m[0] ?: [''] as $j => $morceau) {
                $debut = $i === 0 && $j === 0 ? "$niveau $tag" : ($niveau + 1) . ($j === 0 ? ' CONT' : ' CONC');
                $lignes[] = $morceau === '' ? $debut : "$debut $morceau";
            }
        }
        return $lignes;
    }
}
