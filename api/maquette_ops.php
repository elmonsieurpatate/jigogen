<?php
declare(strict_types=1);

// Ce que les formulaires de la v4 enregistrent : la fiche telle qu'elle est
// saisie, les événements, les sources citées, les liens et les personnes d'un
// média. Réservé au propriétaire (voir OpsFiche::FICHE). Utilisé par Operations.

trait OpsMaquette
{
    /** Les champs que la norme n'a pas : une balise « _ » par champ. */
    private const EXTRAS = ['alias' => '_ALIAS', 'domicile' => '_DOMICILE', 'generation' => '_GENERATION',
        'sosa' => '_SOSA', 'certitude' => '_FIABILITE', 'situation' => '_JIGO_SITUATION'];
    private const TAGS_EVENEMENT = ['BIRT', 'MARR', 'DEAT', ...self::EVENEMENTS];

    /** Pose (ou retire, si vide) « niveau TAG » juste sous un bloc donné. */
    private static function sousLigne(array $l, int $debut, int $long, string $tag, string $valeur): array
    {
        $niveau = (int) $l[$debut] + 1;
        $bloc = array_slice($l, $debut, $long);
        if($tag==='TEXT') {
            $b=Gedcom::blocs($bloc,$niveau,'TEXT')[0]??null;
            if($b||$valeur!=='') array_splice($bloc,$b[0]??count($bloc),$b[1]??0,$valeur===''?[]:Gedcom::enLignes($niveau,'TEXT',$valeur));
            array_splice($l,$debut,$long,$bloc);return $l;
        }
        foreach (array_reverse(Gedcom::blocs($bloc, $niveau, $tag)) as [$d, $n]) {
            // Modification du texte d'une propriété, non des métadonnées imbriquées.
            // PLAC peut contenir MAP, NOTE et SOUR ; DATE/PAGE aussi des preuves.
            if ($valeur !== '' && in_array($tag,['PLAC','DATE','PAGE'],true)) {
                $autres = [];
                $ignorer = false;
                foreach (array_slice($bloc,$d+1,$n-1) as $ligne) {
                    if ((int)$ligne === $niveau+1) $ignorer = (bool)preg_match('~^\d+ (?:CONT|CONC)(?: |$)~',$ligne);
                    if (!$ignorer) $autres[]=$ligne;
                }
                array_splice($bloc,$d,$n,[...Gedcom::enLignes($niveau,$tag,$valeur),...$autres]);
                array_splice($l,$debut,$long,$bloc);
                return $l;
            }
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
                $valeur = self::texte($op, $cle);
                if ($cle === 'situation' && !in_array($valeur, ['','non_renseigne','celibataire','marie','veuf','divorce','separe','autre'], true)) throw new OpErreur('Situation familiale inconnue.');
                $l = self::champ($l, $tag, $valeur);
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
        $valeurs = [];
        foreach (['date'=>'DATE','lieu'=>'PLAC','certitude'=>'_FIABILITE','details'=>'NOTE'] as $champ=>$sous) {
            if (!array_key_exists($champ,$op)) continue;
            $valeurs[$sous]=$champ==='date'?self::date($op,$champ):self::texte($op,$champ,$champ==='details'?20000:250,$champ==='details');
        }
        if ($tag==='EVEN'&&array_key_exists('nom',$op)) $valeurs=['TYPE'=>self::texte($op,'nom')]+$valeurs;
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
            if ($ancienne && $source === '') {
                throw new OpErreur('Retirez la citation précise depuis Sources et citations, pour ne pas effacer sa cote et sa transcription.');
            }
            $deja = array_filter(Gedcom::blocs($l, 2, 'SOUR', $d, $d + $n), fn($b) => Gedcom::valeur($l[$b[0]]) === $source);
            if ($source !== '' && !$deja) array_splice($l, $d + $n, 0, ["2 SOUR $source"]);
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

    /** Positions de chaque occurrence d'une source dans un enregistrement, dans l'ordre GEDCOM. */
    private static function occurrences(array $l, string $source): array
    {
        return array_values(array_filter(array_keys($l), fn($i) => preg_match('~^\d+ SOUR ' . preg_quote($source, '~') . '\s*$~', $l[$i])));
    }

    private static function occurrence(array $positions, array $op): ?int
    {
        if (array_key_exists('rangCitation', $op)) {
            if (!is_int($op['rangCitation']) || !isset($positions[$op['rangCitation']])) {
                throw new OpErreur('Citation introuvable : rechargez la fiche.');
            }
            return $positions[$op['rangCitation']];
        }
        if (count($positions) > 1) throw new OpErreur('Plusieurs citations de cette source : choisissez une occurrence précise.');
        return $positions[0] ?? null;
    }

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
        $cibleLignes = $this->g->lignes($id);
        $nouvelle = ($op['nouvelleCitation']??false) === true;
        if($nouvelle && array_key_exists('rangCitation',$op))throw new OpErreur('Choisissez une nouvelle citation ou une occurrence existante.');
        $d = $nouvelle ? null : self::occurrence(self::occurrences($cibleLignes, $source), $op);
        // Une cote est propre à une citation. Les métadonnées du registre sont communes.
        $champsSource = ['TITL' => $titre, '_TYPE' => self::texte($op, 'genre'), '_DATE' => self::texte($op, 'date', 60),
            'REPO' => self::texte($op, 'depot'), '_URL' => $lien, 'NOTE' => self::texte($op, 'note', 20000, true)];
        if(array_key_exists('transcriptionSource',$op)) $champsSource['TEXT']=self::texte($op,'transcriptionSource',20000,true);
        $modifications = $op['champsSource'] ?? array_keys($champsSource);
        if (!is_array($modifications) || array_diff($modifications, array_keys($champsSource))) throw new OpErreur('Champs source invalides.');
        $nombre = 0;
        foreach ([...$this->g->ids('INDI'), ...$this->g->ids('FAM')] as $porteur) $nombre += count(self::occurrences($this->g->lignes($porteur), $source));
        if ($nombre > 1 && $modifications && ($op['modifierSourcePartagee'] ?? false) !== true) {
            throw new OpErreur('Ce registre possède plusieurs citations. Confirmez la modification de la source commune, ou modifiez seulement cette citation.');
        }
        foreach ($champsSource as $tag => $v) {
            if (!in_array($tag, $modifications, true)) continue;
            // un dépôt décrit par sa propre fiche (« 1 REPO @R1@ ») n'est pas écrasé
            if ($tag === 'REPO' && preg_grep('~^1 REPO @~', $l)) {
                continue;
            }
            if($tag==='TEXT') {
                $b=Gedcom::blocs($l,1,'TEXT')[0]??null;
                if($b||$v!=='')array_splice($l,$b[0]??count($l),$b[1]??0,$v===''?[]:Gedcom::enLignes(1,'TEXT',$v));
            } else $l = self::champ($l, $tag, $v);
        }
        $this->g->remplacer($source, $l);
        $l = $cibleLignes;
        if ($d === null) {
            $l[] = "1 SOUR $source";
            $d = count($l) - 1;
        }
        $niveau = (int) $l[$d];
        for ($n = 1; $d + $n < count($l) && (int) $l[$d + $n] > $niveau; $n++);
        if (array_key_exists('cote', $op)) $l = self::sousLigne($l, $d, $n, 'PAGE', self::texte($op, 'cote'));
        if (array_key_exists('noteCitation', $op)) {
            for ($n = 1; $d + $n < count($l) && (int) $l[$d + $n] > $niveau; $n++);
            $l = self::sousLigne($l, $d, $n, 'NOTE', self::texte($op, 'noteCitation', 20000, true));
        }
        if (array_key_exists('texteCitation',$op)) {
            $texte=self::texte($op,'texteCitation',20000,true);
            for($n=1;$d+$n<count($l)&&(int)$l[$d+$n]>$niveau;$n++);
            $data=Gedcom::blocs($l,$niveau+1,'DATA',$d,$d+$n)[0]??null;
            if(!$data&&$texte!=='') { array_splice($l,$d+$n,0,[($niveau+1).' DATA',...Gedcom::enLignes($niveau+2,'TEXT',$texte)]); }
            elseif($data) {
                $l=self::sousLigne($l,$data[0],$data[1],'TEXT',$texte);
                if($texte===''&&($apres=Gedcom::blocs($l,$niveau+1,'DATA',$d)[0]??null)&&$apres[1]===1)array_splice($l,$apres[0],1);
            }
        }
        $this->g->remplacer($id, $l);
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
            $i = self::occurrence(self::occurrences($l, $source), $op);
            if ($i === null) throw new OpErreur('Citation introuvable.');
            for ($n = 1; $i + $n < count($l) && (int) $l[$i + $n] > (int) $l[$i]; $n++);
            array_splice($l, $i, $n);
            $this->g->remplacer($id, $l);
            // La source elle-même demeure au catalogue, même sans citation.
        }
        $this->resume[] = $this->quoi($id) . ' — source retirée';
    }

    // ── Liens ──

    /** Fiabilité et commentaire d'une union (sur la famille) ou d'une filiation (sur l'enfant). */
    private function lienDefinir(array $op): void
    {
        $enfant = empty($op['enfant']) ? '' : $this->id($op, 'enfant', 'INDI');
        $parent = empty($op['parent']) ? '' : $this->id($op, 'parent', 'INDI');
        $fam = empty($op['famille']) && $enfant !== ''
            ? ($this->liens($enfant, 'FAMC')[0] ?? throw new OpErreur('Filiation introuvable.'))
            : $this->id($op, 'famille', 'FAM');
        $certitude = self::texte($op, 'certitude');
        $note = self::texte($op, 'note', 20000, true);
        if ($enfant === '') {
            $l = self::champ($this->g->lignes($fam), '_FIABILITE', $certitude);
            $this->g->remplacer($fam, self::champ($l, 'NOTE', $note));
        } else {
            $l = $this->g->lignes($enfant);
            if ($parent !== '') {
                if (!in_array($parent, [...$this->liens($fam,'HUSB'), ...$this->liens($fam,'WIFE')], true)) throw new OpErreur('Ce parent ne fait pas partie de cette filiation.');
                $trouve = false;
                foreach (Gedcom::blocs($l,1,'FAMC') as [$d,$n]) {
                    if (Gedcom::valeur($l[$d]) !== $fam) continue;
                    $trouve = true;
                    $bloc = null;
                    foreach (Gedcom::blocs($l,2,'_PARENT',$d,$d+$n) as $b) if (Gedcom::valeur($l[$b[0]]) === $parent) { $bloc=$b; break; }
                    $nouveau = ["2 _PARENT $parent"];
                    if ($certitude !== '') array_push($nouveau, ...Gedcom::enLignes(3,'_FIABILITE',$certitude));
                    if ($note !== '') array_push($nouveau, ...Gedcom::enLignes(3,'NOTE',$note));
                    array_splice($l,$bloc[0]??($d+$n),$bloc[1]??0,$nouveau);
                    break;
                }
                if (!$trouve) throw new OpErreur('Lien de filiation introuvable.');
                $this->g->remplacer($enfant,$l);
                $this->resume[] = "Famille $fam — lien avec $parent décrit";
                return;
            }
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
