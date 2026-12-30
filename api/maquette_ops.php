<?php
declare(strict_types=1);

// Ce que les formulaires de la v4 enregistrent : la fiche telle qu'elle est
// saisie, les événements, les sources citées, les liens et les personnes d'un
// média. Réservé au propriétaire (voir OpsFiche::FICHE). Utilisé par Operations.

trait OpsMaquette
{
    /** Les champs que la norme n'a pas : une balise « _ » par champ. */
    private const EXTRAS = ['alias' => '_ALIAS', 'domicile' => '_DOMICILE', 'generation' => '_GENERATION',
        'sosa' => '_SOSA', 'certitude' => '_FIABILITE'];
    private const TAGS_EVENEMENT = ['BIRT', 'MARR', 'DEAT', ...self::EVENEMENTS];

    /** Pose (ou retire, si vide) « niveau TAG » juste sous un bloc donné. */
    private static function sousLigne(array $l, int $debut, int $long, string $tag, string $valeur): array
    {
        $niveau = (int) $l[$debut] + 1;
        $bloc = array_slice($l, $debut, $long);
        foreach (array_reverse(Gedcom::blocs($bloc, $niveau, $tag)) as [$d, $n]) {
            array_splice($bloc, $d, $n);
        }
        if ($valeur !== '') {
            array_push($bloc, ...Gedcom::enLignes($niveau, $tag, $valeur));
        }
        array_splice($l, $debut, $long, $bloc);
        return $l;
    }

    /** Pareil, directement dans l'enregistrement (niveau 1). */
    private static function champ(array $l, string $tag, string $valeur): array
    {
        $place = null;
        foreach (array_reverse(Gedcom::blocs($l, 1, $tag)) as [$d, $n]) {
            array_splice($l, $d, $n);
            $place = $d;
        }
        if ($valeur !== '') {
            array_splice($l, $place ?? count($l), 0, Gedcom::enLignes(1, $tag, $valeur));
        }
        return $l;
    }

    // ── La fiche ──

    private function ficheDefinir(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        $champs = self::aplatir($op['champs'] ?? []);
        if ($champs) {
            // ce qui est envoyé remplace ce qui est là : la version de l'arbre protège des croisements
            $this->ecrire($id, $champs, $this->champs($id), false);
        }
        $l = $this->g->lignes($id);
        foreach (self::EXTRAS as $cle => $tag) {
            if (array_key_exists($cle, $op)) {
                $l = self::champ($l, $tag, self::texte($op, $cle));
            }
        }
        if (array_key_exists('resume', $op)) {
            // les notes partagées (« @N1@ ») restent ; les autres sont remplacées par le résumé saisi
            foreach (array_reverse(Gedcom::blocs($l, 1, 'NOTE')) as [$d, $n]) {
                if (!str_starts_with(Gedcom::valeur($l[$d]), '@')) {
                    array_splice($l, $d, $n);
                }
            }
            $texte = self::texte($op, 'resume', 20000, true);
            if ($texte !== '') {
                array_push($l, ...Gedcom::enLignes(1, 'NOTE', $texte));
            }
        }
        $this->g->remplacer($id, $l);
        $this->resume[] = $this->nomComplet($id) . ' — fiche modifiée';
    }

    // ── Événements ──

    /** @return array{0:int,1:int} le n-ième bloc « 1 TAG » */
    private function bloc(string $id, string $tag, mixed $rang): array
    {
        return Gedcom::blocs($this->g->lignes($id), 1, $tag)[(int) $rang] ?? throw new OpErreur('événement introuvable.');
    }

    private function evenementDefinir(array $op): void
    {
        $id = $this->cible($op);
        $tag = self::requis($op, 'type', 10);
        if (!in_array($tag, self::TAGS_EVENEMENT, true)) {
            throw new OpErreur('« type » : ' . implode(', ', self::TAGS_EVENEMENT) . '.');
        }
        $l = $this->g->lignes($id);
        if (($op['rang'] ?? null) === null) {
            $rang = count(Gedcom::blocs($l, 1, $tag));
            $l[] = "1 $tag";
            $this->g->remplacer($id, $l);
        } else {
            $rang = (int) $op['rang'];
        }
        [$d] = $this->bloc($id, $tag, $rang);
        $l = $this->g->lignes($id);
        $l[$d] = preg_replace('~^(1 \S+) Y$~', '$1', $l[$d]);
        $valeurs = ['DATE' => self::date($op, 'date'), 'PLAC' => self::texte($op, 'lieu'),
            '_FIABILITE' => self::texte($op, 'certitude'), 'NOTE' => self::texte($op, 'details', 20000, true)];
        if ($tag === 'EVEN') {
            $valeurs = ['TYPE' => self::texte($op, 'nom')] + $valeurs;
        }
        foreach ($valeurs as $sous => $v) {
            [$d, $n] = Gedcom::blocs($l, 1, $tag)[$rang];
            $l = self::sousLigne($l, $d, $n, $sous, $v);
        }
        if (array_key_exists('source', $op)) {
            [$d, $n] = Gedcom::blocs($l, 1, $tag)[$rang];
            $source = $op['source'] === '' ? '' : $this->id($op, 'source', 'SOUR');
            $ancienne = null;
            foreach (Gedcom::blocs($l, 2, 'SOUR', $d, $d + $n) as $b) {
                if (str_starts_with(Gedcom::valeur($l[$b[0]]), '@')) {
                    $ancienne = $b;
                    break;
                }
            }
            if ($ancienne && Gedcom::valeur($l[$ancienne[0]]) !== $source) {
                array_splice($l, $ancienne[0], $ancienne[1], $source === '' ? [] : ["2 SOUR $source"]);
            } elseif (!$ancienne && $source !== '') {
                array_splice($l, $d + $n, 0, ["2 SOUR $source"]);
            }
        }
        // un événement sans aucun détail affirme quand même qu'il a eu lieu
        [$d, $n] = Gedcom::blocs($l, 1, $tag)[$rang];
        if ($n === 1 && preg_match('~^1 (BIRT|DEAT|MARR|DIV)$~', $l[$d])) {
            $l[$d] .= ' Y';
        }
        $this->g->remplacer($id, $l);
        $this->resume[] = $this->quoi($id) . " — événement $tag enregistré";
    }

    private function evenementRetirer(array $op): void
    {
        $id = $this->cible($op);
        $tag = self::requis($op, 'type', 10);
        if (!in_array($tag, self::TAGS_EVENEMENT, true)) {
            throw new OpErreur('type d’événement inconnu.');
        }
        [$d, $n] = $this->bloc($id, $tag, $op['rang'] ?? 0);
        $l = $this->g->lignes($id);
        array_splice($l, $d, $n);
        $this->g->remplacer($id, $l);
        $this->resume[] = $this->quoi($id) . " — événement $tag retiré";
    }

    // ── Sources citées ──

    /** La source (créée au besoin) et sa citation sur la fiche : une personne ou une famille. */
    private function citationDefinir(array $op): void
    {
        $id = $this->cible($op);
        $titre = self::requis($op, 'titre');
        $valeur = $op['source'] ?? '';
        $source = is_string($valeur) && str_starts_with($valeur, '@') ? $this->id($op, 'source', 'SOUR') : '';
        if ($source === '') {
            $source = $this->g->creer('SOUR', 'S');
            if (preg_match('~^inline:(\d+)$~', (string) $valeur, $m)) {   // « 1 SOUR texte » devient une vraie source
                $l = $this->g->lignes($id);
                $b = Gedcom::blocs($l, 1, 'SOUR')[(int) $m[1]] ?? throw new OpErreur('source introuvable.');
                $l[$b[0]] = "1 SOUR $source";
                $this->g->remplacer($id, $l);
            }
            $this->nouveau($op, $source);
        }
        $lien = self::lienWeb($op, 'url');
        $l = $this->g->lignes($source);
        foreach (['TITL' => $titre, '_TYPE' => self::texte($op, 'genre'), '_DATE' => self::texte($op, 'date', 60),
            'REPO' => self::texte($op, 'depot'), '_URL' => $lien] as $tag => $v) {
            // un dépôt décrit par sa propre fiche (« 1 REPO @R1@ ») n'est pas écrasé
            if ($tag === 'REPO' && preg_grep('~^1 REPO @~', $l)) {
                continue;
            }
            $l = self::champ($l, $tag, $v);
        }
        $l = self::champ($l, 'NOTE', self::texte($op, 'note', 20000, true));
        $this->g->remplacer($source, $l);
        $l = $this->g->lignes($id);
        $citations = array_values(array_filter(array_keys($l), fn($i) => preg_match('~^[1-3] SOUR ' . preg_quote($source, '~') . '$~', $l[$i])));
        if (!$citations) {
            $l[] = "1 SOUR $source";
            $citations = [count($l) - 1];
        }
        $d = $citations[0];
        $niveau = (int) $l[$d];
        for ($n = 1; $d + $n < count($l) && (int) $l[$d + $n] > $niveau; $n++);
        $this->g->remplacer($id, self::sousLigne($l, $d, $n, 'PAGE', self::texte($op, 'cote')));
        $this->resume[] = $this->quoi($id) . " — source $source enregistrée";
    }

    private function citationRetirer(array $op): void
    {
        $id = $this->cible($op);
        $source = is_string($op['source'] ?? null) ? $op['source'] : '';
        $l = $this->g->lignes($id);
        if (preg_match('~^inline:(\d+)$~', $source, $m)) {
            $b = Gedcom::blocs($l, 1, 'SOUR')[(int) $m[1]] ?? throw new OpErreur('source introuvable.');
            array_splice($l, $b[0], $b[1]);
            $this->g->remplacer($id, $l);
        } else {
            $source = $this->id($op, 'source', 'SOUR');
            for ($i = count($l) - 1; $i > 0; $i--) {
                if (!isset($l[$i]) || !preg_match('~^[1-3] SOUR ' . preg_quote($source, '~') . '$~', $l[$i])) {
                    continue;
                }
                for ($n = 1; $i + $n < count($l) && (int) $l[$i + $n] > (int) $l[$i]; $n++);
                array_splice($l, $i, $n);
            }
            $this->g->remplacer($id, $l);
            // une source qui ne porte ni pièce ni transcription et que personne ne cite disparaît
            if (!$this->reference($source) && !preg_grep('~^1 (OBJE|TEXT)\b~', $this->g->lignes($source))) {
                $this->g->supprimer($source);
            }
        }
        $this->resume[] = $this->quoi($id) . ' — source retirée';
    }

    // ── Liens ──

    /** Fiabilité et commentaire d'une union (sur la famille) ou d'une filiation (sur l'enfant). */
    private function lienDefinir(array $op): void
    {
        $fam = $this->id($op, 'famille', 'FAM');
        $certitude = self::texte($op, 'certitude');
        $note = self::texte($op, 'note', 20000, true);
        if (empty($op['enfant'])) {
            $l = self::champ($this->g->lignes($fam), '_FIABILITE', $certitude);
            $this->g->remplacer($fam, self::champ($l, 'NOTE', $note));
        } else {
            $enfant = $this->id($op, 'enfant', 'INDI');
            $l = $this->g->lignes($enfant);
            foreach (['_FIABILITE' => $certitude, 'NOTE' => $note] as $tag => $v) {
                foreach (Gedcom::blocs($l, 1, 'FAMC') as [$d, $n]) {
                    if (Gedcom::valeur($l[$d]) === $fam) {
                        $l = self::sousLigne($l, $d, $n, $tag, $v);
                        break;
                    }
                }
            }
            $this->g->remplacer($enfant, $l);
        }
        $this->resume[] = "Famille $fam — lien décrit";
    }

    // ── Médias ──

    /** Les personnes sur la fiche desquelles figure ce média. */
    private function mediaLier(array $op): void
    {
        $media = $this->id($op, 'id', 'OBJE');
        if (!is_array($op['personnes'] ?? null)) {
            throw new OpErreur('« personnes » : une liste.');
        }
        $voulues = array_map(fn($p) => $this->id(['p' => $p], 'p', 'INDI'), $op['personnes']);
        foreach ($this->g->ids('INDI') as $id) {
            $present = in_array("1 OBJE $media", $this->g->lignes($id), true);
            if (in_array($id, $voulues, true)) {
                $this->ajouterLigne($id, "1 OBJE $media");
            } elseif ($present) {
                $this->enleverLigne($id, "1 OBJE $media");
            }
        }
        $this->resume[] = "Média $media — personnes associées";
    }
}
