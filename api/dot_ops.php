<?php
declare(strict_types=1);
require_once __DIR__ . '/gedcom.php';
require_once __DIR__ . '/fiche_ops.php';
require_once __DIR__ . '/maquette_ops.php';

// Les modifications de l'arbre, par opérations. L'assistant ne fait qu'ajouter,
// compléter et corriger : jamais supprimer, et remplacer une valeur exige de la
// citer dans « ancien ». Le propriétaire, lui, peut aussi vider et supprimer.

final class OpErreur extends RuntimeException {}

final class Operations
{
    private const MOIS = 'JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC';
    private const EVENEMENTS = ['BAPM', 'CHR', 'BURI', 'CREM', 'RESI', 'CENS', 'OCCU', 'EDUC', 'EMIG', 'IMMI', 'NATU', 'RETI', 'EVEN', 'DIV', 'ENGA'];
    private const CHAMPS = ['prenom', 'nom', 'nom_naissance', 'sexe', 'naissance.date', 'naissance.lieu',
        'deces.date', 'deces.lieu', 'deces.cause', 'profession', 'decede', 'vivant'];

    /** @var array<string,string> ref donnée par l'assistant => identifiant créé */
    private array $refs = [];
    /** @var list<string> ce qui a été fait, en français */
    public array $resume = [];

    /** Réservées au propriétaire de l'arbre. */
    private const DESTRUCTRICES = ['personne.supprimer', 'note.remplacer', 'portrait.definir', 'personne.categorie'];

    use OpsFiche, OpsMaquette;

    public function __construct(public Gedcom $g, private bool $proprietaire = false, private string $reference = '') {}

    /** @return array<string,string> les identifiants créés, par ref */
    public function appliquer(array $ops): array
    {
        if ($ops === [] || !array_is_list($ops) || count($ops) > 200) {
            throw new OpErreur('« operations » doit être une liste de 1 à 200 opérations.');
        }
        foreach ($ops as $n => $op) {
            try {
                if (!is_array($op)) {
                    throw new OpErreur('opération illisible');
                }
                $nom = $op['op'] ?? '';
                if (!$this->proprietaire && (in_array($nom, self::DESTRUCTRICES, true) || isset(self::FICHE[$nom]))) {
                    throw new OpErreur('opération réservée au propriétaire de l’arbre.');
                }
                match ($op['op'] ?? '') {
                    'personne.supprimer' => $this->personneSupprimer($op),
                    'note.remplacer'    => $this->noteRemplacer($op),
                    'portrait.definir'  => $this->portraitDefinir($op),
                    'media.ajouter'     => $this->mediaAjouter($op),
                    'personne.creer'    => $this->personneCreer($op),
                    'personne.modifier' => $this->personneModifier($op),
                    'personne.categorie' => $this->personneCategorie($op),
                    'famille.creer'     => $this->familleCreer($op),
                    'famille.lier'      => $this->familleLier($op),
                    'famille.modifier'  => $this->familleModifier($op),
                    'evenement.ajouter' => $this->evenement($op),
                    'source.creer'      => $this->sourceCreer($op),
                    'citation.ajouter'  => $this->citer($op),
                    'note.ajouter'      => $this->note($op),
                    'lien.ajouter'      => $this->lien($op),
                    'media.decrire'     => $this->mediaDecrire($op),
                    'media.rattacher'   => $this->mediaRattacher($op),
                    'source.transcrire' => $this->sourceTranscrire($op),
                    'memo.ajouter'      => $this->memo($op),
                    default             => isset(self::FICHE[$op['op'] ?? ''])
                        ? $this->{self::FICHE[$op['op']]}($op)
                        : throw new OpErreur('« op » inconnu : ' . json_encode($op['op'] ?? null)),
                };
            } catch (OpErreur $e) {
                throw new OpErreur('Opération ' . ($n + 1) . ' : ' . $e->getMessage());
            }
        }
        if (array_intersect_key($this->g->idsEntourage(),$this->g->personnesLiees())) {
            throw new OpErreur('Une personne d’entourage ne peut pas avoir de lien familial. Replacez-la d’abord dans l’arbre.');
        }
        return $this->refs;
    }

    // ── Valeurs reçues ──

    private static function texte(array $a, string $cle, int $max = 250, bool $lignes = false): string
    {
        $v = $a[$cle] ?? '';
        if (!is_string($v) && !is_int($v)) {
            throw new OpErreur("« $cle » doit être un texte.");
        }
        $v = trim(str_replace("\r\n", "\n", (string) $v));
        $interdits = $lignes ? '~[\x00-\x09\x0B-\x1F]~' : '~[\x00-\x1F]~';
        if (!mb_check_encoding($v, 'UTF-8') || preg_match($interdits, $v) || str_starts_with($v, '@')) {
            throw new OpErreur("« $cle » contient des caractères interdits.");
        }
        if (mb_strlen($v) > $max) {
            throw new OpErreur("« $cle » dépasse $max caractères.");
        }
        return $v;
    }

    private static function requis(array $a, string $cle, int $max = 250, bool $lignes = false): string
    {
        $v = self::texte($a, $cle, $max, $lignes);
        return $v !== '' ? $v : throw new OpErreur("« $cle » est obligatoire.");
    }

    /** Réutilisation du validateur civil pour les dates des fiches de recherche. */
    public static function verifierDateGedcom(string $date): string { return self::date(['date'=>$date], 'date'); }

    private static function date(array $a, string $cle): string
    {
        $v = self::texte($a, $cle, 60);
        $d = '(?:(?:\d{1,2} )?(?:' . self::MOIS . ') )?\d{3,4}';
        if ($v !== '' && !preg_match("~^(?:(?:ABT|CAL|EST|BEF|AFT) )?$d$|^BET $d AND $d$|^FROM $d(?: TO $d)?$~", $v)) {
            throw new OpErreur("date « $v » : format GEDCOM attendu (12 JAN 1919, JAN 1919, 1919, ABT 1919).");
        }
        if ($v !== '') {
            preg_match_all('~(?<![A-Z0-9])(?:(\d{1,2}) )?(?:(' . self::MOIS . ') )?(\d{3,4})(?!\d)~', $v, $dates, PREG_SET_ORDER | PREG_UNMATCHED_AS_NULL);
            $mois = array_flip(explode('|', self::MOIS));
            $bornes = [];
            foreach ($dates as [, $jour, $m, $an]) {
                $numero = $m === null ? 1 : $mois[$m] + 1;
                $j = $jour === null ? 1 : (int) $jour;
                if (!checkdate($numero, $j, (int) $an)) throw new OpErreur("date civile impossible : $v.");
                // Une date partielle couvre l'année ou le mois entier.
                $dernierMois = $m === null ? 12 : $numero;
                $dernierJour = $jour === null ? 31 : $j;
                while (!checkdate($dernierMois, $dernierJour, (int) $an)) $dernierJour--;
                $bornes[] = [(int) $an * 10000 + $numero * 100 + $j, (int) $an * 10000 + $dernierMois * 100 + $dernierJour];
            }
            if (count($bornes) === 2 && $bornes[0][0] > $bornes[1][1]) throw new OpErreur("intervalle inversé : $v.");
        }
        return $v;
    }

    private static function lienWeb(array $a, string $cle): string
    {
        $v = self::texte($a, $cle, 500);
        if ($v !== '' && !preg_match('~^https?://\S+$~i', $v)) {
            throw new OpErreur("« $cle » doit commencer par https://");
        }
        return $v;
    }

    /** Un identifiant du fichier (@I3@) ou la ref d'un élément créé plus haut. */
    private function id(array $a, string $cle, string ...$types): string
    {
        $v = $a[$cle] ?? '';
        $id = is_string($v) ? ($this->refs[$v] ?? $v) : '';
        foreach ($types as $type) {
            if ($this->g->existe($id, $type)) {
                return $id;
            }
        }
        throw new OpErreur("« $cle » : " . json_encode($v) . ' introuvable (' . implode(' ou ', $types) . ').');
    }

    private function nouveau(array $op, string $id): void
    {
        $ref = self::texte($op, 'ref', 40);
        if ($ref !== '') {
            $this->refs[$ref] = $id;
        }
    }

    /** { "naissance": { "date": "..." } } ou { "naissance.date": "..." } */
    private static function aplatir(mixed $champs): array
    {
        if (!is_array($champs)) {
            return [];
        }
        $plat = [];
        foreach ($champs as $cle => $v) {
            if (is_array($v)) {
                foreach ($v as $sous => $w) {
                    $plat["$cle.$sous"] = $w;
                }
            } else {
                $plat[$cle] = $v;
            }
        }
        return $plat;
    }

    // ── Personnes ──

    public function nomComplet(string $id): string
    {
        $c = $this->champs($id);
        return trim($c['prenom'] . ' ' . $c['nom']) . " ($id)";
    }

    /** Les blocs NAME : [principal, de naissance ou null]. */
    private static function noms(array $l): array
    {
        $noms = [];
        foreach (Gedcom::blocs($l, 1, 'NAME') as [$debut, $long]) {
            $type = '';
            foreach (Gedcom::blocs($l, 2, 'TYPE', $debut, $debut + $long) as [$t]) {
                $type = strtolower(Gedcom::valeur($l[$t]));
            }
            $noms[] = ['debut' => $debut, 'long' => $long, 'type' => $type];
        }
        $marie = array_values(array_filter($noms, fn($n) => $n['type'] === 'married'))[0] ?? null;
        $naissance = array_values(array_filter($noms, fn($n) => in_array($n['type'], ['birth', 'maiden'], true)))[0] ?? null;
        return $marie ? [$marie, $naissance] : [$noms[0] ?? null, null];
    }

    /** « Prénom /Nom/ » => [prénom, nom] */
    private static function decouper(string $nom): array
    {
        return preg_match('~^(.*?)\s*/([^/]*)/~', $nom, $m) ? [trim($m[1]), trim($m[2])] : [trim($nom), ''];
    }

    private static function sousValeur(array $l, string $tag, string $sous): string
    {
        $b = Gedcom::blocs($l, 1, $tag)[0] ?? null;
        $s = $b ? (Gedcom::blocs($l, 2, $sous, $b[0], $b[0] + $b[1])[0] ?? null) : null;
        return $s ? Gedcom::texteDe($l, $s[0]) : '';
    }

    /** @return array<string,string> les champs modifiables d'une personne */
    public function champs(string $id): array
    {
        $l = $this->g->lignes($id);
        [$principal, $naissance] = self::noms($l);
        [$prenom, $nom] = $principal ? self::decouper(Gedcom::valeur($l[$principal['debut']])) : ['', ''];
        $premier = fn(string $tag) => ($b = Gedcom::blocs($l, 1, $tag)[0] ?? null) ? Gedcom::texteDe($l, $b[0]) : '';
        return [
            'prenom' => $prenom,
            'nom' => $nom,
            'nom_naissance' => $naissance ? self::decouper(Gedcom::valeur($l[$naissance['debut']]))[1] : '',
            'sexe' => $premier('SEX'),
            'naissance.date' => self::sousValeur($l, 'BIRT', 'DATE'),
            'naissance.lieu' => self::sousValeur($l, 'BIRT', 'PLAC'),
            'deces.date' => self::sousValeur($l, 'DEAT', 'DATE'),
            'deces.lieu' => self::sousValeur($l, 'DEAT', 'PLAC'),
            'deces.cause' => self::sousValeur($l, 'DEAT', 'CAUS'),
            'profession' => $premier('OCCU'),
            'decede' => Gedcom::blocs($l, 1, 'DEAT') ? 'oui' : '',
            'vivant' => $premier('_VIVANT'),
        ];
    }

    private static function lignesNom(string $prenom, string $nom, string $type = ''): array
    {
        $l = ['1 NAME ' . trim("$prenom /$nom/")];
        if ($prenom !== '') {
            $l[] = "2 GIVN $prenom";
        }
        if ($nom !== '') {
            $l[] = "2 SURN $nom";
        }
        if ($type !== '') {
            $l[] = "2 TYPE $type";
        }
        return $l;
    }

    /** Remplace (ou ajoute) « 2 sous valeur » dans le premier bloc « 1 tag ». */
    private static function poser(array $l, string $tag, string $sous, string $valeur): array
    {
        $b = Gedcom::blocs($l, 1, $tag)[0] ?? null;
        if (!$b && $valeur === '') {
            return $l;
        }
        if (!$b) {
            return array_merge($l, ["1 $tag", "2 $sous $valeur"]);
        }
        $l[$b[0]] = "1 $tag";                                     // « 1 DEAT Y » devient un bloc
        $s = Gedcom::blocs($l, 2, $sous, $b[0], $b[0] + $b[1])[0] ?? null;
        if ($valeur === '') {
            if ($s) {
                array_splice($l, $s[0], $s[1]);
            }
        } elseif ($s) {
            $l[$s[0]] = "2 $sous $valeur";                        // ses sources restent dessous
        } else {
            array_splice($l, $sous === 'DATE' ? $b[0] + 1 : $b[0] + $b[1], 0, ["2 $sous $valeur"]);
        }
        return $l;
    }

    private function ecrire(string $id, array $voulus, array $ancien, bool $neuve): array
    {
        $actuels = $this->champs($id);
        $changes = [];
        foreach ($voulus as $champ => $brut) {
            if (!in_array($champ, self::CHAMPS, true)) {
                throw new OpErreur("champ inconnu « $champ ». Champs : " . implode(', ', self::CHAMPS) . '.');
            }
            $v = match (true) {
                str_ends_with($champ, '.date') => self::date([$champ => $brut], $champ),
                $champ === 'decede' => match ($brut) { true, 'oui' => 'oui', false, '', 'non' => '', default => throw new OpErreur('« decede » : booléen true/false ou oui/non.') },
                default => self::texte([$champ => $brut], $champ),
            };
            if (($champ === 'prenom' || $champ === 'nom' || $champ === 'nom_naissance') && str_contains($v, '/')) {
                throw new OpErreur("« $champ » ne doit pas contenir « / ».");
            }
            if ($champ === 'sexe' && !in_array($v, ['M', 'F', 'U', ''], true)) {
                throw new OpErreur('« sexe » : M, F ou U.');
            }
            // ce que voient les visiteurs : au propriétaire seul d'en décider
            if ($champ === 'vivant' && (!$this->proprietaire || !in_array($v, ['oui', 'non', ''], true))) {
                throw new OpErreur('« vivant » : réservé au propriétaire (oui, non ou vide).');
            }
            if ($v === $actuels[$champ]) {
                continue;
            }
            if ($v === '' && !$this->proprietaire) {
                if ($neuve) {
                    continue;
                }
                throw new OpErreur("« $champ » : vider un champ n'est pas permis.");
            }
            if ($actuels[$champ] !== '' && !($champ === 'sexe' && $actuels[$champ] === 'U')
                && ($ancien[$champ] ?? null) !== $actuels[$champ]) {
                throw new OpErreur("« $champ » contient déjà « {$actuels[$champ]} ». Pour le remplacer, indique "
                    . "cette valeur dans « ancien », seulement si une source le justifie.");
            }
            $changes[$champ] = $v;
        }

        $l = $this->g->lignes($id);
        if (array_intersect_key($changes, ['prenom' => 1, 'nom' => 1, 'nom_naissance' => 1])) {
            $prenom = $changes['prenom'] ?? $actuels['prenom'];
            $nom = $changes['nom'] ?? $actuels['nom'];
            $jeune = $changes['nom_naissance'] ?? $actuels['nom_naissance'];
            [$principal, $naissance] = self::noms($l);
            $neufs = self::lignesNom($prenom, $nom, $jeune !== '' ? 'married' : '');
            // les sous-lignes qu'on ne connaît pas (sources, surnoms...) restent
            $reste = fn(?array $b) => $b === null ? [] : array_values(array_filter(
                array_slice($l, $b['debut'] + 1, $b['long'] - 1),
                fn($x) => !preg_match('~^2 (GIVN|SURN|TYPE)\b~', $x)));
            $neufs = array_merge($neufs, $reste($principal));
            if ($jeune !== '') {
                $neufs = array_merge(self::lignesNom($prenom, $jeune, 'birth'), $reste($naissance), $neufs);
            }
            $enlever = [];
            foreach (array_filter([$principal, $naissance]) as $b) {
                $enlever += array_flip(range($b['debut'], $b['debut'] + $b['long'] - 1));
            }
            $place = $enlever ? min(array_keys($enlever)) : 1;
            $avant = array_values(array_diff_key(array_slice($l, 0, $place, true), $enlever));
            $apres = array_values(array_diff_key(array_slice($l, $place, null, true), $enlever));
            $l = array_merge($avant, $neufs, $apres);
        }
        foreach (['sexe' => 'SEX', 'profession' => 'OCCU', 'vivant' => '_VIVANT'] as $champ => $tag) {
            if (isset($changes[$champ])) {
                $b = Gedcom::blocs($l, 1, $tag)[0] ?? null;
                if ($b && $changes[$champ] === '') {
                    array_splice($l, $b[0], $b[1]);
                } elseif ($b) {
                    $l[$b[0]] = "1 $tag {$changes[$champ]}";
                } else {
                    $l[] = "1 $tag {$changes[$champ]}";
                }
            }
        }
        foreach (['naissance.date' => ['BIRT', 'DATE'], 'naissance.lieu' => ['BIRT', 'PLAC'], 'deces.date' => ['DEAT', 'DATE'],
                  'deces.lieu' => ['DEAT', 'PLAC'], 'deces.cause' => ['DEAT', 'CAUS']] as $champ => [$tag, $sous]) {
            if (isset($changes[$champ])) {
                $l = self::poser($l, $tag, $sous, $changes[$champ]);
            }
        }
        if (($changes['decede'] ?? null) === 'oui' && !Gedcom::blocs($l, 1, 'DEAT')) {
            $l[] = '1 DEAT Y';
        }
        if (($changes['decede'] ?? null) === '' && ($b = Gedcom::blocs($l, 1, 'DEAT')[0] ?? null)) {
            array_splice($l, $b[0], $b[1]);              // « en vie » : le décès disparaît
        }
        $this->g->remplacer($id, $l);
        $dit = [];
        foreach ($changes as $champ => $v) {
            $dit[] = $v === '' ? "$champ effacé" : ($actuels[$champ] === '' ? "$champ : $v" : "$champ : {$actuels[$champ]} → $v");
        }
        return $dit;
    }

    private function personneCreer(array $op): void
    {
        $champs = self::aplatir($op['champs'] ?? []);
        if (self::texte($champs, 'prenom') === '' && self::texte($champs, 'nom') === '') {
            throw new OpErreur('il faut au moins un prénom ou un nom.');
        }
        $id = $this->g->creer('INDI', 'I');
        $this->ecrire($id, $champs, [], true);
        $categorie=$op['categorie']??'famille';
        if(!in_array($categorie,['famille','entourage'],true))throw new OpErreur('Choisissez Famille ou Entourage.');
        if($categorie==='entourage'){if(!$this->proprietaire)throw new OpErreur('La catégorie est réservée au propriétaire de l’arbre.');$l=$this->g->lignes($id);$l[]='1 _JIGO_ENTOURAGE Y';$this->g->remplacer($id,$l);}
        $this->nouveau($op, $id);
        $this->resume[] = 'Personne ajoutée : ' . $this->nomComplet($id);
    }

    private function personneModifier(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        $dit = $this->ecrire($id, self::aplatir($op['champs'] ?? []), self::aplatir($op['ancien'] ?? []), false);
        if ($dit) {
            $this->resume[] = $this->nomComplet($id) . ' — ' . implode(' ; ', $dit);
        }
    }

    private function personneCategorie(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        $cat = self::texte($op, 'categorie');
        if (!in_array($cat, ['famille', 'entourage'], true)) throw new OpErreur('Choisissez Famille ou Entourage.');
        $hors = $cat === 'entourage';
        if ($hors === $this->g->estEntourage($id)) return;
        if ($hors) {
            if (isset($this->g->personnesLiees()[$id])) throw new OpErreur('Cette personne possède des liens familiaux. Elle doit rester dans l’arbre.');
            if ($id === $this->g->referenceFamiliale($this->reference)) throw new OpErreur('Choisissez d’abord une autre personne de référence de l’arbre.');
        }
        $l = $this->g->lignes($id);
        foreach (array_reverse(Gedcom::blocs($l, 1, '_JIGO_ENTOURAGE')) as [$d,$n]) array_splice($l,$d,$n);
        if ($hors) $l[] = '1 _JIGO_ENTOURAGE Y';
        $this->g->remplacer($id,$l);
        $this->resume[] = $this->nomComplet($id) . ' — catégorie : ' . ($hors ? 'Entourage (hors arbre)' : 'Famille (arbre)');
    }

    // ── Familles ──

    private function ajouterLigne(string $id, string $ligne): void
    {
        $l = $this->g->lignes($id);
        if (!in_array($ligne, $l, true)) {
            $this->g->remplacer($id, array_merge($l, [$ligne]));
        }
    }

    private function relier(string $fam, string $role, string $personne): void
    {
        $tag = ['mari' => 'HUSB', 'femme' => 'WIFE', 'enfant' => 'CHIL'][$role]
            ?? throw new OpErreur('« role » : mari, femme ou enfant.');
        $deja = array_map(fn($b) => Gedcom::valeur($this->g->lignes($fam)[$b[0]]),
            Gedcom::blocs($this->g->lignes($fam), 1, $tag));
        if (in_array($personne, $deja, true)) {
            return;
        }
        $parents = [...$this->liens($fam, 'HUSB'), ...$this->liens($fam, 'WIFE')];
        if ($tag === 'CHIL') {
            foreach ($parents as $parent) $this->verifierParent($personne, $parent);
        } else {
            if (in_array($personne, $parents, true)) throw new OpErreur('Les deux conjoints doivent être distincts.');
            foreach ($this->liens($fam, 'CHIL') as $enfant) $this->verifierParent($enfant, $personne);
        }
        if ($tag !== 'CHIL' && $deja) {
            throw new OpErreur("la famille $fam a déjà un $role ({$deja[0]}).");
        }
        if ($tag === 'CHIL' && Gedcom::blocs($this->g->lignes($personne), 1, 'FAMC')) {
            throw new OpErreur($this->nomComplet($personne) . ' a déjà des parents. Signale-le à Julien au lieu de les changer.');
        }
        $this->ajouterLigne($fam, "1 $tag $personne");
        $this->ajouterLigne($personne, '1 ' . ($tag === 'CHIL' ? 'FAMC' : 'FAMS') . " $fam");
        $this->resume[] = $this->nomComplet($personne) . " rattaché(e) à la famille $fam comme $role";
    }

    private function familleCreer(array $op): void
    {
        $enfants = $op['enfants'] ?? [];
        if (!is_array($enfants) || (empty($op['mari']) && empty($op['femme']))) {
            throw new OpErreur('il faut « mari » ou « femme », et « enfants » est une liste.');
        }
        $id = $this->g->creer('FAM', 'F');
        $this->resume[] = "Famille ajoutée : $id";
        foreach (['mari', 'femme'] as $role) {
            if (!empty($op[$role])) {
                $this->relier($id, $role, $this->id($op, $role, 'INDI'));
            }
        }
        foreach ($enfants as $e) {
            $this->relier($id, 'enfant', $this->id(['enfant' => $e], 'enfant', 'INDI'));
        }
        $this->nouveau($op, $id);
    }

    private function familleLier(array $op): void
    {
        $this->relier($this->id($op, 'famille', 'FAM'), self::texte($op, 'role'), $this->id($op, 'personne', 'INDI'));
    }

    private function familleModifier(array $op): void
    {
        $id = $this->id($op, 'id', 'FAM');
        $champs = self::aplatir($op['champs'] ?? []);
        $ancien = self::aplatir($op['ancien'] ?? []);
        foreach ($champs as $champ => $brut) {
            $sous = ['mariage.date' => 'DATE', 'mariage.lieu' => 'PLAC'][$champ]
                ?? throw new OpErreur('champs de famille : mariage.date, mariage.lieu.');
            $v = $sous === 'DATE' ? self::date($champs, $champ) : self::texte($champs, $champ);
            $actuel = self::sousValeur($this->g->lignes($id), 'MARR', $sous);
            if ($v === $actuel || $v === '') {
                continue;
            }
            if ($actuel !== '' && ($ancien[$champ] ?? null) !== $actuel) {
                throw new OpErreur("« $champ » contient déjà « $actuel » : indique-le dans « ancien » pour le remplacer.");
            }
            $this->g->remplacer($id, self::poser($this->g->lignes($id), 'MARR', $sous, $v));
            $this->resume[] = "Famille $id — $champ : " . ($actuel === '' ? $v : "$actuel → $v");
        }
    }

    // ── Événements, sources, notes, liens ──

    private function cible(array $op): string
    {
        return $this->id($op, 'cible', 'INDI', 'FAM');
    }

    /** Un fichier, un lien ou un mémo va sur une fiche… ou directement sur l'acte. */
    private function cibleDeMedia(array $op): string
    {
        return $this->id($op, 'cible', 'INDI', 'FAM', 'SOUR');
    }

    private function quoi(string $id): string
    {
        if ($this->g->existe($id, 'SOUR')) {
            return "source $id";
        }
        return $this->g->existe($id, 'INDI') ? $this->nomComplet($id) : "famille $id";
    }

    private function evenement(array $op): void
    {
        $id = $this->cible($op);
        $type = self::requis($op, 'type', 10);
        if (!in_array($type, self::EVENEMENTS, true)) {
            throw new OpErreur('« type » : ' . implode(', ', self::EVENEMENTS) . '.');
        }
        $bloc = ["1 $type"];
        if ($type === 'OCCU' && ($v = self::texte($op, 'valeur')) !== '') {
            $bloc = ["1 OCCU $v"];
        }
        if (($v = self::texte($op, 'intitule')) !== '') {
            $bloc[] = "2 TYPE $v";
        }
        if (($v = self::date($op, 'date')) !== '') {
            $bloc[] = "2 DATE $v";
        }
        if (($v = self::texte($op, 'lieu')) !== '') {
            $bloc[] = "2 PLAC $v";
        }
        if (($v = self::texte($op, 'description', 5000, true)) !== '') {
            $bloc = array_merge($bloc, Gedcom::enLignes(2, 'NOTE', $v));
        }
        $this->g->remplacer($id, array_merge($this->g->lignes($id), $bloc));
        $this->resume[] = $this->quoi($id) . " — événement $type ajouté";
    }

    private function sourceCreer(array $op): void
    {
        $lignes = ['1 TITL ' . self::requis($op, 'titre')];
        foreach (['auteur' => 'AUTH', 'depot' => 'REPO'] as $cle => $tag) {
            if (($v = self::texte($op, $cle)) !== '') {
                $lignes[] = "1 $tag $v";
            }
        }
        $note = trim(self::texte($op, 'note', 5000, true) . "\n" . self::lienWeb($op, 'lien'));
        if ($note !== '') {
            $lignes = array_merge($lignes, Gedcom::enLignes(1, 'NOTE', $note));
        }
        $id = $this->g->creer('SOUR', 'S', $lignes);
        $this->nouveau($op, $id);
        $this->resume[] = "Source ajoutée : {$op['titre']} ($id)";
    }

    private function citer(array $op): void
    {
        $id = $this->cible($op);
        $source = $this->id($op, 'source', 'SOUR');
        $sur = self::texte($op, 'sur', 10);
        $n = $sur === '' ? 1 : 2;
        $bloc = ["$n SOUR $source"];
        if (($v = self::texte($op, 'page')) !== '') {
            $bloc[] = ($n + 1) . " PAGE $v";
        }
        if (($v = self::texte($op, 'transcription', 20000, true)) !== '') {
            $bloc[] = ($n + 1) . ' DATA';
            $bloc = array_merge($bloc, Gedcom::enLignes($n + 2, 'TEXT', $v));
        }
        if (isset($op['certitude'])) {
            if (!in_array($op['certitude'], [0, 1, 2, 3], true)) {
                throw new OpErreur('« certitude » : 0 (non fiable), 1 (douteuse), 2 (probable) ou 3 (prouvée).');
            }
            $bloc[] = ($n + 1) . " QUAY {$op['certitude']}";
        }
        $l = $this->g->lignes($id);
        if ($sur === '') {
            $l = array_merge($l, $bloc);
        } else {
            if (!in_array($sur, ['BIRT', 'DEAT', 'MARR', ...self::EVENEMENTS], true)) {
                throw new OpErreur('« sur » : BIRT, DEAT, MARR ou un type d\'événement.');
            }
            $b = Gedcom::blocs($l, 1, $sur)[0] ?? throw new OpErreur("pas d'événement $sur sur cette fiche.");
            $l[$b[0]] = preg_replace('~^(1 (BIRT|DEAT|MARR)) Y$~', '$1', $l[$b[0]]);
            array_splice($l, $b[0] + $b[1], 0, $bloc);
        }
        $this->g->remplacer($id, $l);
        $this->resume[] = $this->quoi($id) . " — source $source citée" . ($sur === '' ? '' : " pour $sur");
    }

    private function note(array $op): void
    {
        $id = $this->cible($op);
        $texte = self::requis($op, 'texte', 20000, true);
        $l = $this->g->lignes($id);
        // l'application ne garde qu'une note par fiche : on complète la sienne
        $b = Gedcom::blocs($l, 1, 'NOTE')[0] ?? null;
        if ($b && !str_starts_with(Gedcom::valeur($l[$b[0]]), '@')) {
            $avant = Gedcom::texteDe($l, $b[0]);
            if (str_contains($avant, $texte)) {
                return;
            }
            $autres = array_values(array_filter(array_slice($l, $b[0] + 1, $b[1] - 1),
                fn($x) => !preg_match('~^2 (CONT|CONC)\b~', $x)));
            array_splice($l, $b[0], $b[1], array_merge(Gedcom::enLignes(1, 'NOTE', "$avant\n$texte"), $autres));
        } else {
            $l = array_merge($l, Gedcom::enLignes(1, 'NOTE', $texte));
        }
        $this->g->remplacer($id, $l);
        $this->resume[] = $this->quoi($id) . ' — note complétée';
    }

    /** Un enregistrement OBJE (fichier déposé ou lien web) rattaché à une fiche. */
    public function attacher(string $cible, string $fichier, string $format, string $titre, string $description): string
    {
        $lignes = ["1 FILE $fichier", "2 FORM $format"];
        if ($titre !== '') {
            $lignes[] = "2 TITL $titre";
        }
        if ($description !== '') {
            $lignes = array_merge($lignes, Gedcom::enLignes(1, 'NOTE', $description));
        }
        $id = $this->g->creer('OBJE', 'O', $lignes);
        $this->ajouterLigne($cible, "1 OBJE $id");
        $this->resume[] = $this->quoi($cible) . ' — média ajouté : ' . ($titre !== '' ? $titre : $fichier);
        return $id;
    }

    /** Pour un fichier envoyé à part. */
    public function media(array $op, string $chemin, string $format): string
    {
        return $this->attacher($this->cibleDeMedia($op), $chemin, $format,
            self::texte($op, 'titre'), self::texte($op, 'description', 5000, true));
    }

    private function lien(array $op): void
    {
        $url = self::lienWeb($op, 'url');
        if ($url === '') {
            throw new OpErreur('« url » est obligatoire.');
        }
        $this->nouveau($op, $this->attacher($this->cibleDeMedia($op), $url, 'url',
            self::texte($op, 'titre'), self::texte($op, 'description', 5000, true)));
    }

    /** Un texte rangé dans les médias : pas de fichier, le texte est la note. */
    private function memo(array $op): void
    {
        $texte = self::requis($op, 'texte', 20000, true);
        $this->nouveau($op, $this->attacher($this->cibleDeMedia($op), 'memo:' . bin2hex(random_bytes(6)), 'txt',
            self::texte($op, 'titre') ?: 'Mémo', $texte));
    }

    private function mediaDecrire(array $op): void
    {
        $id = $this->id($op, 'id', 'OBJE');
        $l = $this->g->lignes($id);
        $titre = self::texte($op, 'titre');
        $description = self::texte($op, 'description', 5000, true);
        foreach (['titre' => ['TITL', $titre], 'description' => ['NOTE', $description]] as $cle => [$tag, $v]) {
            if ($v === '') {
                continue;
            }
            $b = null;
            foreach ([1, 2, 3] as $n) {
                if ($b = Gedcom::blocs($l, $n, $tag)[0] ?? null) {
                    break;
                }
            }
            $actuel = $b ? Gedcom::texteDe($l, $b[0]) : '';
            if ($actuel === $v) {
                continue;
            }
            if ($actuel !== '' && ($op['ancien'][$cle] ?? null) !== $actuel) {
                throw new OpErreur("« $cle » contient déjà « $actuel » : indique-le dans « ancien » pour le remplacer.");
            }
            $niveau = $b ? (int) $l[$b[0]] : ($tag === 'TITL' ? 2 : 1);
            $neuf = $tag === 'NOTE' ? Gedcom::enLignes($niveau, 'NOTE', $v) : ["$niveau TITL $v"];
            if ($b) {
                array_splice($l, $b[0], $b[1], $neuf);
            } else {
                // le titre appartient à la ligne FILE, la note à la fiche
                array_splice($l, $tag === 'TITL' ? 2 : count($l), 0, $neuf);
            }
            $this->resume[] = "Média $id — $cle modifié";
        }
        $this->g->remplacer($id, $l);
    }

    /** Rattache à un acte un média déjà présent ; il reste aussi sur sa fiche. */
    private function mediaRattacher(array $op): void
    {
        $media = $this->id($op, 'id', 'OBJE');
        $source = $this->id($op, 'source', 'SOUR');
        if (in_array("1 OBJE $media", $this->g->lignes($source), true)) {
            return;
        }
        $this->ajouterLigne($source, "1 OBJE $media");
        $this->resume[] = "Média $media rattaché à la source $source";
    }

    /** La transcription d'un acte : « 1 TEXT » de la fiche SOUR (GEDCOM standard). */
    private function sourceTranscrire(array $op): void
    {
        $id = $this->id($op, 'source', 'SOUR');
        $texte = self::requis($op, 'texte', 20000, true);
        $l = $this->g->lignes($id);
        $b = Gedcom::blocs($l, 1, 'TEXT')[0] ?? null;
        $actuel = $b ? Gedcom::texteDe($l, $b[0]) : '';
        if ($actuel === $texte) {
            return;
        }
        if ($actuel !== '' && ($op['ancien'] ?? null) !== $actuel) {
            throw new OpErreur("la source $id a déjà une transcription : recopie-la dans « ancien » pour la remplacer.");
        }
        array_splice($l, $b[0] ?? count($l), $b[1] ?? 0, Gedcom::enLignes(1, 'TEXT', $texte));
        $this->g->remplacer($id, $l);
        $this->resume[] = "Source $id — transcription " . ($actuel === '' ? 'ajoutée' : 'remplacée');
    }

    // ── Propriétaire ──

    private function personneSupprimer(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        $nom = $this->nomComplet($id);
        foreach ($this->g->ids('FAM') as $fam) {
            $avant = $this->g->lignes($fam);
            foreach (['HUSB','WIFE','CHIL'] as $tag) $this->enleverLigne($fam, "1 $tag $id");
            $reste = $this->g->lignes($fam);
            if ($reste === $avant) continue;
            $membres = preg_grep('~^1 (HUSB|WIFE|CHIL) ~', $reste);
            if (count($membres) > 1 || preg_grep('~^1 (MARR|DIV|SOUR|OBJE|NOTE|EVEN)\b~', $reste)) continue;
            // Une famille sans lien ni document peut disparaître, jamais ses preuves.
            foreach ($this->g->ids('INDI') as $autre) {
                foreach (['FAMC','FAMS'] as $tag) $this->enleverLigne($autre,"1 $tag $fam");
            }
            $this->g->supprimer($fam);
        }
        $this->g->supprimer($id);
        $this->resume[] = "Personne supprimée : $nom";
    }

    private function noteRemplacer(array $op): void
    {
        $id = $this->cible($op);
        $texte = self::texte($op, 'texte', 20000, true);
        $l = $this->g->lignes($id);
        $b = Gedcom::blocs($l, 1, 'NOTE')[0] ?? null;
        $actuel = $b ? Gedcom::texteDe($l, $b[0]) : '';
        if ($actuel === $texte) {
            return;
        }
        if ($b && str_starts_with($actuel, '@')) {
            throw new OpErreur('cette note est partagée : elle se modifie dans le fichier.');
        }
        array_splice($l, $b[0] ?? count($l), $b[1] ?? 0, $texte === '' ? [] : Gedcom::enLignes(1, 'NOTE', $texte));
        $this->g->remplacer($id, $l);
        $this->resume[] = $this->quoi($id) . ' — note modifiée';
    }

    /** Un fichier déjà envoyé au serveur (media/…), à rattacher à une fiche ou à un acte. */
    /** La photo de profil : « chemin » la remplace, vide la retire. */
    private function portraitDefinir(array $op): void
    {
        $id = $this->id($op, 'id', 'INDI');
        $chemin = self::texte($op, 'chemin');
        if ($chemin !== '' && !preg_match('~^media/[A-Za-z0-9._-]{1,100}\.(jpg|jpeg|png|webp|gif)$~i', $chemin)) {
            throw new OpErreur('« chemin » : une photo déjà envoyée.');
        }
        $gardees = $anciennes = [];
        foreach ($this->g->lignes($id) as $ligne) {
            $objet = preg_match('~^1 OBJE (@[^@]+@)\s*$~', $ligne, $m) && $this->g->existe($m[1], 'OBJE') ? $m[1] : '';
            if ($objet !== '' && preg_grep('~^[1-3] TYPE portrait\s*$~i', $this->g->lignes($objet))) {
                $anciennes[] = $objet;
                continue;
            }
            $gardees[] = $ligne;
        }
        $this->g->remplacer($id, $gardees);
        foreach ($anciennes as $objet) {        // plus liée à personne : la fiche média disparaît
            if (!preg_match('~^\d+ OBJE ' . preg_quote($objet, '~') . '\s*$~m', str_replace("\r", '', $this->g->texte()))) {
                $this->g->supprimer($objet);
            }
        }
        if ($chemin !== '') {
            $format = strtolower(pathinfo($chemin, PATHINFO_EXTENSION));
            $objet = $this->g->creer('OBJE', 'O', ["1 FILE $chemin", "2 FORM $format", '3 TYPE portrait']);
            $this->ajouterLigne($id, "1 OBJE $objet");
        }
        $this->resume[] = $this->nomComplet($id) . ($chemin !== '' ? ' — photo de profil changée' : ' — photo de profil retirée');
    }

    private function mediaAjouter(array $op): void
    {
        $chemin = self::requis($op, 'chemin');
        if (!preg_match('~^media/[A-Za-z0-9._-]{1,100}\.(jpg|jpeg|png|webp|gif|pdf)$~i', $chemin, $m)) {
            throw new OpErreur('« chemin » : media/nom.jpg (ou png, webp, gif, pdf).');
        }
        $this->nouveau($op, $this->attacher($this->cibleDeMedia($op), $chemin, strtolower($m[1]), self::texte($op, 'titre'), ''));
    }
}
