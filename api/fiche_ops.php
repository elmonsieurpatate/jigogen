<?php
declare(strict_types=1);

// Ce que seul le propriétaire fait depuis une fiche : filiation, unions,
// fiabilité, sources et rangement des médias. Utilisé par Operations.

trait OpsFiche
{
    private const FICHE = [
        'parents.definir' => 'parentsDefinir', 'fratrie.ajouter' => 'fratrieAjouter', 'fratrie.retirer' => 'fratrieRetirer',
        'union.definir' => 'unionDefinir', 'union.retirer' => 'unionRetirer',
        'fiabilite.definir' => 'fiabiliteDefinir', 'source.noter' => 'sourceNoter', 'source.retirer' => 'sourceRetirer',
        'source.definir' => 'sourceDefinir', 'media.definir' => 'mediaDefinir', 'media.retirer' => 'mediaRetirer', 'dossiers.definir' => 'dossiersDefinir',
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
        $l = $this->g->lignes($id);
        // Une référence GEDCOM peut porter des sous-balises : retirer le bloc entier.
        for ($i = count($l) - 1; $i > 0; $i--) {
            if (rtrim($l[$i]) !== $ligne) continue;
            $niveau = (int) $l[$i];
            $fin = $i + 1;
            while ($fin < count($l) && (int) $l[$fin] > $niveau) $fin++;
            array_splice($l, $i, $fin - $i);
        }
        $this->g->remplacer($id, $l);
    }

    private function reference(string $ligne): bool
    {
        return (bool) preg_match('~^\d+ \S+ ' . preg_quote($ligne, '~') . '\s*$~m', str_replace("\r", '', $this->g->texte()));
    }

    // ── Filiation ──

    /** Parcourt les ascendants sans récursion, y compris les arbres importés imparfaits. */
    private function verifierParent(string $enfant, string $parent): void
    {
        // Les GEDCOM importés peuvent n'avoir que le lien CHIL côté famille.
        $famillesParEnfant = [];
        foreach ($this->g->ids('FAM') as $fam) foreach ($this->liens($fam,'CHIL') as $child) $famillesParEnfant[$child][] = $fam;
        $vus = [];
        $pile = [$parent];
        while ($pile) {
            $id = array_pop($pile);
            if ($id === $enfant) throw new OpErreur('Cette filiation créerait un cycle dans les ancêtres.');
            if (isset($vus[$id])) continue;
            $vus[$id] = true;
            foreach (array_unique([...$this->liens($id, 'FAMC'),...($famillesParEnfant[$id]??[])]) as $fam) {
                array_push($pile, ...$this->liens($fam, 'HUSB'), ...$this->liens($fam, 'WIFE'));
            }
        }
    }


    /** Le père et la mère de quelqu'un (vide : aucun) : il passe dans la famille de ce couple. */
    private function parentsDefinir(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        [$pere, $mere] = array_map(fn($r) => empty($op[$r]) ? '' : $this->id($op, $r, 'INDI'), ['pere', 'mere']);
        if ($pere !== '' && $pere === $mere) {
            throw new OpErreur('Les deux parents doivent être des personnes distinctes.');
        }
        foreach (array_filter([$pere, $mere]) as $parent) $this->verifierParent($id, $parent);
        if (count($this->liens($id, 'FAMC')) > 1) {
            throw new OpErreur('Plusieurs filiations sont enregistrées : choisissez explicitement la famille avant de la modifier.');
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
            // Toute attribution à une fratrie exige une portée explicite.
            if ($ancienne !== '' && !$couple($ancienne) && count($this->liens($ancienne,'CHIL')) > 1 && ($op['fratrie']??null) !== true) {
                throw new OpErreur('Cette fratrie sans parents a plusieurs membres. Confirmez fratrie=true pour attribuer les mêmes parents à tous, après vérification.');
            }
            $cible = array_values($deja)[0] ?? ($ancienne !== '' && !$couple($ancienne) ? $ancienne : $this->g->creer('FAM', 'F'));
            foreach (['HUSB' => $pere, 'WIFE' => $mere] as $tag => $parent) {
                if ($parent !== '' && !in_array($parent, $couple($cible), true)) {
                    foreach ($this->liens($cible, 'CHIL') as $enfant) $this->verifierParent($enfant, $parent);
                    $this->ajouterLigne($cible, "1 $tag $parent");
                    $this->ajouterLigne($parent, "1 FAMS $cible");
                }
            }
        }
        $preuves = [];
        if ($ancienne !== '' && $ancienne !== $cible) {
            $l = $this->g->lignes($id);
            foreach (Gedcom::blocs($l,1,'FAMC') as [$d,$n]) if (Gedcom::valeur($l[$d]) === $ancienne) {
                foreach (Gedcom::blocs($l,2,'_PARENT',$d,$d+$n) as [$p,$long]) {
                    if (in_array(Gedcom::valeur($l[$p]),$voulus,true)) array_push($preuves,...array_slice($l,$p,$long));
                }
            }
            $this->enleverLigne($ancienne, "1 CHIL $id");
            $this->enleverLigne($id, "1 FAMC $ancienne");
            $this->oublierSiVide($ancienne);
        }
        if ($cible !== '') {
            $this->ajouterLigne($cible, "1 CHIL $id");
            $this->ajouterLigne($id, "1 FAMC $cible");
            if ($preuves) {
                $l=$this->g->lignes($id);
                foreach (Gedcom::blocs($l,1,'FAMC') as [$d,$n]) if (Gedcom::valeur($l[$d])===$cible) array_splice($l,$d+$n,0,$preuves);
                $this->g->remplacer($id,$l);
            }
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
        if ($id === $autre) throw new OpErreur('Une personne ne peut pas être son propre frère ou sa propre sœur.');
        $fam = $this->liens($id, 'FAMC')[0] ?? '';
        if ($fam === '') {
            $fam = $this->g->creer('FAM', 'F');
            $this->relier($fam, 'enfant', $id);
        }
        $this->relier($fam, 'enfant', $autre);
    }

    private function fratrieRetirer(array $op): void
    {
        $fam = $this->id($op,'famille','FAM');
        $enfant = $this->id($op,'enfant','INDI');
        if ($this->liens($fam,'HUSB') || $this->liens($fam,'WIFE')) throw new OpErreur('Modifiez la filiation pour retirer un lien entre frères et sœurs ayant des parents.');
        if (count($this->liens($fam,'CHIL')) > 2) throw new OpErreur('Cette fratrie a plusieurs membres. Une suppression détacherait aussi les autres liens.');
        $this->enleverLigne($fam,"1 CHIL $enfant");
        $this->enleverLigne($enfant,"1 FAMC $fam");
        foreach ($this->liens($fam,'CHIL') as $reste) {
            $this->enleverLigne($fam,"1 CHIL $reste");
            $this->enleverLigne($reste,"1 FAMC $fam");
        }
        $this->oublierSiVide($fam);
        $this->resume[] = "Fratrie $fam — lien retiré";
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
    /** Édition de la source elle-même, sans toucher à ses citations ni à ses médias. */
    private function sourceDefinir(array $op): void
    {
        $id=$this->id($op,'id','SOUR');
        $l=$this->g->lignes($id);
        foreach (['titre'=>'TITL','description'=>'NOTE','texte'=>'TEXT','lien'=>'_URL'] as $champ=>$tag) {
            if (!array_key_exists($champ,$op)) continue;
            $valeur=$champ==='lien'?self::lienWeb($op,$champ):self::texte($op,$champ,$champ==='texte'?20000:($champ==='description'?5000:250),in_array($champ,['texte','description'],true));
            if ($champ==='titre' && $valeur==='') throw new OpErreur('Titre obligatoire.');
            foreach(array_reverse(Gedcom::blocs($l,1,$tag)) as [$debut,$long])array_splice($l,$debut,$long);
            if($valeur!=='')$l=[...$l,...Gedcom::enLignes(1,$tag,$valeur)];
        }
        $this->g->remplacer($id,$l);
        $this->resume[]="Source $id — document modifié";
    }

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
