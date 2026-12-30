<?php
declare(strict_types=1);

// Ce que seul le propriétaire fait depuis une fiche : filiation, unions,
// fiabilité, sources et rangement des médias. Utilisé par Operations.

trait OpsFiche
{
    private const FICHE = [
        'parents.definir' => 'parentsDefinir', 'fratrie.ajouter' => 'fratrieAjouter',
        'union.definir' => 'unionDefinir', 'union.retirer' => 'unionRetirer',
        'fiabilite.definir' => 'fiabiliteDefinir', 'source.noter' => 'sourceNoter', 'source.retirer' => 'sourceRetirer',
        'media.definir' => 'mediaDefinir', 'media.retirer' => 'mediaRetirer', 'dossiers.definir' => 'dossiersDefinir',
        'fiche.definir' => 'ficheDefinir', 'evenement.definir' => 'evenementDefinir', 'evenement.retirer' => 'evenementRetirer',
        'citation.definir' => 'citationDefinir', 'citation.retirer' => 'citationRetirer', 'lien.definir' => 'lienDefinir', 'media.lier' => 'mediaLier',
    ];

    /** @return list<string> les identifiants que porte « 1 TAG » */
    private function liens(string $id, string $tag): array
    {
        $l = $this->g->lignes($id);
        return array_map(fn($b) => trim(Gedcom::valeur($l[$b[0]])), Gedcom::blocs($l, 1, $tag));
    }

    private function enleverLigne(string $id, string $ligne): void
    {
        $this->g->remplacer($id, array_values(array_filter($this->g->lignes($id), fn($x) => rtrim($x) !== $ligne)));
    }

    private function reference(string $ligne): bool
    {
        return (bool) preg_match('~^\d+ \S+ ' . preg_quote($ligne, '~') . '\s*$~m', str_replace("\r", '', $this->g->texte()));
    }

    // ── Filiation ──

    /** Le père et la mère de quelqu'un (vide : aucun) : il passe dans la famille de ce couple. */
    private function parentsDefinir(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        [$pere, $mere] = array_map(fn($r) => empty($op[$r]) ? '' : $this->id($op, $r, 'INDI'), ['pere', 'mere']);
        if ($pere === $id || $mere === $id) {
            throw new OpErreur('on ne peut pas être son propre parent.');
        }
        $voulus = array_values(array_filter([$pere, $mere]));
        sort($voulus);
        $couple = function (string $f): array {
            $c = [...$this->liens($f, 'HUSB'), ...$this->liens($f, 'WIFE')];
            sort($c);
            return $c;
        };
        $ancienne = $this->liens($id, 'FAMC')[0] ?? '';
        if ($ancienne !== '' ? $couple($ancienne) === $voulus : !$voulus) {
            return;
        }
        $cible = '';
        if ($voulus) {
            $deja = array_filter($this->g->ids('FAM'), fn($f) => $f !== $ancienne && $couple($f) === $voulus);
            // des frères et sœurs sans parents connus : on les leur donne à tous
            $cible = array_values($deja)[0] ?? ($ancienne !== '' && !$couple($ancienne) ? $ancienne : $this->g->creer('FAM', 'F'));
            foreach (['HUSB' => $pere, 'WIFE' => $mere] as $tag => $parent) {
                if ($parent !== '' && !in_array($parent, $couple($cible), true)) {
                    $this->ajouterLigne($cible, "1 $tag $parent");
                    $this->ajouterLigne($parent, "1 FAMS $cible");
                }
            }
        }
        if ($ancienne !== '' && $ancienne !== $cible) {
            $this->enleverLigne($ancienne, "1 CHIL $id");
            $this->enleverLigne($id, "1 FAMC $ancienne");
            $this->oublierSiVide($ancienne);
        }
        if ($cible !== '') {
            $this->ajouterLigne($cible, "1 CHIL $id");
            $this->ajouterLigne($id, "1 FAMC $cible");
        }
        $this->resume[] = $this->nomComplet($id) . ' — filiation modifiée';
    }

    /** Une famille qui ne relie plus personne et ne raconte rien disparaît. */
    private function oublierSiVide(string $fam): void
    {
        $l = $this->g->lignes($fam);
        $couple = [...$this->liens($fam, 'HUSB'), ...$this->liens($fam, 'WIFE')];
        if (Gedcom::blocs($l, 1, 'CHIL') || count($couple) > 1 || preg_grep('~^1 (MARR|DIV|OBJE|SOUR|NOTE)\b~', $l)) {
            return;
        }
        foreach ($couple as $c) {
            $this->enleverLigne($c, "1 FAMS $fam");
        }
        $this->g->supprimer($fam);
    }

    /** « autre » devient frère ou sœur de « id », même sans parents connus. */
    private function fratrieAjouter(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        $autre = $this->id($op, 'autre', 'INDI');
        $fam = $this->liens($id, 'FAMC')[0] ?? '';
        if ($fam === '') {
            $fam = $this->g->creer('FAM', 'F');
            $this->relier($fam, 'enfant', $id);
        }
        $this->relier($fam, 'enfant', $autre);
    }

    // ── Unions ──

    /** Mariage et divorce tels qu'ils sont saisis ; un champ vidé disparaît. */
    private function unionDefinir(array $op): void
    {
        $id = $this->id($op, 'famille', 'FAM');
        $champs = self::aplatir($op['champs'] ?? []);
        $l = $this->g->lignes($id);
        foreach (['mariage.date' => ['MARR', 'DATE'], 'mariage.lieu' => ['MARR', 'PLAC'], 'divorce.date' => ['DIV', 'DATE']] as $champ => [$tag, $sous]) {
            if (array_key_exists($champ, $champs)) {
                $v = $sous === 'DATE' ? self::date($champs, $champ) : self::texte($champs, $champ);
                $l = self::poser($l, $tag, $sous, $v);
            }
        }
        if (array_key_exists('divorce', $champs)) {
            $b = Gedcom::blocs($l, 1, 'DIV')[0] ?? null;
            if ($champs['divorce'] && !$b) {
                $l[] = '1 DIV Y';
            } elseif (!$champs['divorce'] && $b) {
                array_splice($l, $b[0], $b[1]);
            }
        }
        // un « 1 MARR » dont on a tout vidé n'affirme plus rien
        if (array_key_exists('mariage.date', $champs) || array_key_exists('mariage.lieu', $champs)) {
            $b = Gedcom::blocs($l, 1, 'MARR')[0] ?? null;
            if ($b && $b[1] === 1 && rtrim($l[$b[0]]) === '1 MARR') {
                array_splice($l, $b[0], 1);
            }
        }
        $this->g->remplacer($id, $l);
        $this->resume[] = "Famille $id — union modifiée";
    }

    private function unionRetirer(array $op): void
    {
        $id = $this->id($op, 'famille', 'FAM');
        if ($this->liens($id, 'CHIL')) {
            throw new OpErreur('cette union a des enfants : changez plutôt leur père ou leur mère.');
        }
        foreach ([...$this->liens($id, 'HUSB'), ...$this->liens($id, 'WIFE')] as $c) {
            $this->enleverLigne($c, "1 FAMS $id");
        }
        $this->g->supprimer($id);
        $this->resume[] = "Famille $id — union retirée";
    }

    // ── Fiabilité et sources citées sur la fiche ──

    private static function niveau(array $op): int
    {
        if (!in_array($op['niveau'] ?? null, [0, 1, 2, 3], true)) {
            throw new OpErreur('« niveau » : de 0 à 3.');
        }
        return $op['niveau'];
    }

    private function fiabiliteDefinir(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        $quay = '2 QUAY ' . self::niveau($op);
        $l = $this->g->lignes($id);
        $b = Gedcom::blocs($l, 1, 'SOUR')[0] ?? null;
        if (!$b) {
            array_push($l, '1 SOUR Appréciation personnelle', $quay);
        } elseif ($q = Gedcom::blocs($l, 2, 'QUAY', $b[0], $b[0] + $b[1])[0] ?? null) {
            $l[$q[0]] = $quay;
        } else {
            array_splice($l, $b[0] + $b[1], 0, [$quay]);
        }
        $this->g->remplacer($id, $l);
        $this->resume[] = $this->nomComplet($id) . ' — fiabilité notée';
    }

    private function sourceNoter(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        $l = [...$this->g->lignes($id), '1 SOUR ' . self::requis($op, 'texte')];
        if (isset($op['niveau'])) {
            $l[] = '2 QUAY ' . self::niveau($op);
        }
        $this->g->remplacer($id, $l);
        $this->resume[] = $this->nomComplet($id) . ' — source notée';
    }

    private function sourceRetirer(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        $l = $this->g->lignes($id);
        $b = Gedcom::blocs($l, 1, 'SOUR')[(int) ($op['rang'] ?? -1)] ?? throw new OpErreur('source introuvable.');
        array_splice($l, $b[0], $b[1]);
        $this->g->remplacer($id, $l);
        $this->resume[] = $this->nomComplet($id) . ' — source retirée';
    }

    // ── Médias ──

    /** Titre et commentaire exactement tels que saisis. */
    private function mediaDefinir(array $op): void
    {
        $id = $this->id($op, 'id', 'OBJE');
        $titre = self::texte($op, 'titre');
        $note = self::texte($op, 'note', 20000, true);
        $l = $this->g->lignes($id);
        foreach (['TITL', 'NOTE'] as $tag) {
            foreach ([2, 1] as $n) {
                foreach (array_reverse(Gedcom::blocs($l, $n, $tag)) as [$debut, $long]) {
                    array_splice($l, $debut, $long);
                }
            }
        }
        if ($titre !== '') {
            $file = Gedcom::blocs($l, 1, 'FILE')[0] ?? null;
            array_splice($l, $file ? $file[0] + $file[1] : count($l), 0, [($file ? '2' : '1') . " TITL $titre"]);
        }
        if ($note !== '') {
            $l = [...$l, ...Gedcom::enLignes(1, 'NOTE', $note)];
        }
        $this->g->remplacer($id, $l);
        $this->resume[] = "Média $id — description modifiée";
    }

    private function mediaRetirer(array $op): void
    {
        $cible = $this->id($op, 'cible', 'INDI', 'FAM');
        $media = $this->id($op, 'media', 'OBJE');
        $this->enleverLigne($cible, "1 OBJE $media");
        if (!$this->reference($media)) {
            $this->g->supprimer($media);
        }
        $this->resume[] = $this->quoi($cible) . ' — média retiré';
    }

    /** Une ligne « 1 _DOSSIER Actes/1919 » : sur la personne le dossier, sur le média sa place. */
    private function dossiersDefinir(array $op): void
    {
        $id = $this->id($op, 'personne', 'INDI');
        $poser = function (string $fiche, array $chemins): void {
            $l = array_values(array_filter($this->g->lignes($fiche), fn($x) => !str_starts_with($x, '1 _DOSSIER ')));
            foreach ($chemins as $c) {
                $c = self::texte(['dossier' => $c], 'dossier');
                if ($c !== '') {
                    $l[] = "1 _DOSSIER $c";
                }
            }
            $this->g->remplacer($fiche, $l);
        };
        if (!is_array($op['dossiers'] ?? null) || !is_array($op['places'] ?? [])) {
            throw new OpErreur('« dossiers » : une liste ; « places » : média → dossier.');
        }
        $poser($id, $op['dossiers']);
        foreach ($op['places'] ?? [] as $media => $chemin) {
            $poser($this->id(['media' => $media], 'media', 'OBJE'), [$chemin]);
        }
        $this->resume[] = $this->nomComplet($id) . ' — médias rangés';
    }
}
