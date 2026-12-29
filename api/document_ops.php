<?php
declare(strict_types=1);

// Les documents, réservés au propriétaire : un document est une fiche SOUR, à
// laquelle se rattachent des fichiers (OBJE) et des personnes (citations). Ce que
// le GEDCOM ne prévoit pas va dans des balises « _ », gardées à l'export.

trait OpsDocument
{
    private const DOCUMENT = [
        'document.definir' => 'documentDefinir', 'document.personnes' => 'documentPersonnes',
        'document.fichiers' => 'documentFichiers', 'document.fusionner' => 'documentFusionner', 'document.retirer' => 'documentRetirer',
    ];
    /** champ reçu => balise de niveau 1 */
    private const CHAMPS_DOCUMENT = [
        'titre' => 'TITL', 'auteur' => 'AUTH', 'depot' => 'REPO', 'cote' => '_COTE', 'type' => '_TYPE', 'date' => '_DATE',
        'lieu' => '_PLAC', 'note' => 'NOTE', 'transcription' => 'TEXT', 'certitude' => '_QUAY', 'verifier' => '_VERIFIER', 'dossier' => '_DOSSIER',
    ];

    private static function posees(array $l, string $tag, string $v): array
    {
        foreach (array_reverse(Gedcom::blocs($l, 1, $tag)) as [$debut, $long]) {
            array_splice($l, $debut, $long);
        }
        return $v === '' ? $l : [...$l, ...Gedcom::enLignes(1, $tag, $v)];
    }

    private static function lu(array $l, string $tag): string
    {
        $b = Gedcom::blocs($l, 1, $tag)[0] ?? null;
        return $b ? Gedcom::texteDe($l, $b[0]) : '';
    }

    /** Les identifiants d'une liste reçue, tous d'un des types donnés. */
    private function ids(array $op, string $cle, string ...$types): array
    {
        $l = $op[$cle] ?? [];
        if (!is_array($l) || count($l) > 100) {
            throw new OpErreur("« $cle » : une liste d'identifiants.");
        }
        return array_map(fn($v) => $this->id([$cle => $v], $cle, ...$types), array_values($l));
    }

    private function lierFichier(string $source, string $media): void
    {
        if (!in_array("1 OBJE $media", $this->g->lignes($source), true)) {
            $this->ajouterLigne($source, "1 OBJE $media");
        }
    }

    /** Sans « id » : un nouveau document. Avec un média : il devient un document. */
    private function documentDefinir(array $op): void
    {
        if (empty($op['id'])) {
            $id = $this->g->creer('SOUR', 'S', ['1 TITL ' . self::requis($op, 'titre')]);
        } else {
            $id = $this->id($op, 'id', 'SOUR', 'OBJE');
            if ($this->g->existe($id, 'OBJE')) {
                $media = $id;
                $id = $this->g->creer('SOUR', 'S', ['1 TITL ' . self::requis($op, 'titre')]);
                foreach ([$media, ...$this->ids($op, 'avec', 'OBJE')] as $m) {
                    $this->lierFichier($id, $m);
                }
            }
        }
        $this->nouveau($op, $id);
        $l = $this->g->lignes($id);
        foreach (self::CHAMPS_DOCUMENT as $champ => $tag) {
            if (!array_key_exists($champ, $op)) {
                continue;
            }
            $v = match ($champ) {
                'note', 'transcription' => self::texte($op, $champ, 20000, true),
                'date' => self::date($op, $champ),
                'certitude' => $op[$champ] === '' ? '' : (string) self::niveau(['niveau' => $op[$champ]]),
                'verifier' => $op[$champ] ? 'oui' : '',
                default => self::texte($op, $champ),
            };
            if ($champ === 'titre' && $v === '') {
                throw new OpErreur('« titre » est obligatoire.');
            }
            $l = self::posees($l, $tag, $v);
        }
        $this->g->remplacer($id, $l);
        $this->resume[] = 'Document « ' . self::lu($l, 'TITL') . " » enregistré ($id)";
    }

    /** Les fichiers d'un document : ses lignes « 1 OBJE ». */
    private function fichiersDe(string $id): array
    {
        return preg_match_all('~^\d OBJE (@[^@]+@)\s*$~m', implode("\n", $this->g->lignes($id)), $m) ? $m[1] : [];
    }

    /** Enlève d'un enregistrement les blocs « n TAG @cible@ », à tout niveau. */
    private function delier(string $rec, string $tag, string $cible): void
    {
        $l = $this->g->lignes($rec);
        for ($n = 4; $n >= 1; $n--) {
            foreach (array_reverse(Gedcom::blocs($l, $n, $tag)) as [$debut, $long]) {
                if (trim(Gedcom::valeur($l[$debut])) === $cible) {
                    array_splice($l, $debut, $long);
                }
            }
        }
        $this->g->remplacer($rec, $l);
    }

    private function cite(string $rec, string $tag, string $cible): bool
    {
        return (bool) preg_match('~^\d ' . $tag . ' ' . preg_quote($cible, '~') . '\s*$~m', implode("\n", $this->g->lignes($rec)));
    }

    /** Ceux qui sont rattachés au document, et avec quel rôle : la liste remplace l'ancienne. */
    private function documentPersonnes(array $op): void
    {
        $id = $this->id($op, 'id', 'SOUR');
        $voulus = [];
        foreach (is_array($op['personnes'] ?? null) ? $op['personnes'] : [] as $p) {
            $voulus[$this->id((array) $p, 'id', 'INDI')] = self::texte((array) $p, 'role', 60);
        }
        $fichiers = $this->fichiersDe($id);
        $retirer = function (string $rec) use ($id, $fichiers): void {
            $this->delier($rec, 'SOUR', $id);
            foreach ($fichiers as $f) {
                $this->delier($rec, 'OBJE', $f);
            }
        };
        $lie = fn(string $rec) => $this->cite($rec, 'SOUR', $id) || array_filter($fichiers, fn($f) => $this->cite($rec, 'OBJE', $f));
        $couverts = [];
        foreach ($this->g->ids('FAM') as $fam) {
            if (!$lie($fam)) {
                continue;
            }
            $couple = [...$this->liens($fam, 'HUSB'), ...$this->liens($fam, 'WIFE')];
            if (array_diff($couple, array_keys($voulus))) {
                $retirer($fam);
            } else {
                $couverts += array_fill_keys($couple, true);
            }
        }
        foreach ($this->g->ids('INDI') as $p) {
            if (!$lie($p)) {
                continue;
            }
            if (!isset($voulus[$p])) {
                $retirer($p);
            } else {
                $couverts[$p] = true;
            }
        }
        foreach ($voulus as $p => $role) {
            if (!isset($couverts[$p]) || ($role !== '' && !$this->cite($p, 'SOUR', $id))) {
                $this->ajouterLigne($p, "1 SOUR $id");
            }
            $this->noterRole($p, $id, $role);
        }
        $this->resume[] = "Document $id — " . count($voulus) . ' personne(s) rattachée(s)';
    }

    /** « _ROLE » sous la première citation du document. */
    private function noterRole(string $personne, string $source, string $role): void
    {
        $l = $this->g->lignes($personne);
        foreach ($l as $i => $ligne) {
            if (!preg_match('~^(\d) SOUR ' . preg_quote($source, '~') . '\s*$~', $ligne, $m)) {
                continue;
            }
            $n = (int) $m[1] + 1;
            for ($j = $i + 1; $j < count($l) && (int) $l[$j] >= $n; $j++) {
                if (str_starts_with($l[$j], "$n _ROLE ")) {
                    array_splice($l, $j, 1);
                    break;
                }
            }
            if ($role !== '') {
                array_splice($l, $i + 1, 0, ["$n _ROLE $role"]);
            }
            $this->g->remplacer($personne, $l);
            return;
        }
    }

    /** Un média qu'on détache : supprimé seulement si aucun autre document ne le tient. */
    private function detacher(string $source, string $media): void
    {
        $ailleurs = array_filter($this->g->ids('SOUR'), fn($s) => $s !== $source && $this->cite($s, 'OBJE', $media));
        if ($ailleurs) {
            $this->delier($source, 'OBJE', $media);
            return;
        }
        foreach ([...$this->g->ids('SOUR'), ...$this->g->ids('INDI'), ...$this->g->ids('FAM')] as $rec) {
            $this->delier($rec, 'OBJE', $media);
        }
        $this->g->supprimer($media);
    }

    /** « ajouter » [{chemin|url, titre}], « retirer » [médias], « ordre » [médias] (les pages). */
    private function documentFichiers(array $op): void
    {
        $id = $this->id($op, 'id', 'SOUR');
        foreach ($this->ids($op, 'retirer', 'OBJE') as $m) {
            $this->detacher($id, $m);
        }
        foreach (is_array($op['ajouter'] ?? null) ? array_slice($op['ajouter'], 0, 100) : [] as $f) {
            $f = (array) $f;
            $url = self::lienWeb($f, 'url');
            $chemin = $url !== '' ? $url : self::requis($f, 'chemin');
            if ($url === '' && !preg_match('~^media/[A-Za-z0-9._-]{1,100}\.(jpg|jpeg|png|webp|gif|pdf)$~i', $chemin)) {
                throw new OpErreur('« chemin » : un fichier déjà envoyé.');
            }
            $format = $url !== '' ? 'url' : strtolower(pathinfo($chemin, PATHINFO_EXTENSION));
            $this->attacher($id, $chemin, $format, self::texte($f, 'titre'), '');
        }
        if (!empty($op['ordre'])) {
            $voulu = $this->ids($op, 'ordre', 'OBJE');
            $l = $this->g->lignes($id);
            $places = array_keys(preg_grep('~^1 OBJE @[^@]+@\s*$~', $l));
            $presents = array_map(fn($i) => trim(Gedcom::valeur($l[$i])), $places);
            $rang = [...array_intersect($voulu, $presents), ...array_diff($presents, $voulu)];
            foreach ($places as $n => $i) {
                $l[$i] = '1 OBJE ' . array_values($rang)[$n];
            }
            $this->g->remplacer($id, $l);
        }
        $this->resume[] = "Document $id — fichiers mis à jour";
    }

    /** Regroupe des doublons dans « id » : rien n'est perdu, tout s'ajoute. */
    private function documentFusionner(array $op): void
    {
        $id = $this->id($op, 'id', 'SOUR');
        foreach ($this->ids($op, 'absorber', 'SOUR', 'OBJE') as $a) {
            if ($a === $id) {
                continue;
            }
            if ($this->g->existe($a, 'OBJE')) {
                $this->lierFichier($id, $a);
                continue;
            }
            $de = $this->g->lignes($a);
            $l = $this->g->lignes($id);
            $note = self::lu($l, 'NOTE');
            $autre = self::lu($de, 'TITL');
            $ajouts = array_filter([$autre === self::lu($l, 'TITL') ? '' : "Aussi intitulé : $autre", self::lu($de, 'NOTE')],
                fn($t) => $t !== '' && !str_contains($note, $t));
            $l = self::posees($l, 'NOTE', implode("\n", array_filter([$note, ...$ajouts])));
            $texte = self::lu($l, 'TEXT');
            $neuf = self::lu($de, 'TEXT');
            if ($neuf !== '' && !str_contains($texte, $neuf)) {
                $l = self::posees($l, 'TEXT', trim("$texte\n\n$neuf"));
            }
            foreach (['AUTH', 'REPO', '_COTE', '_TYPE', '_DATE', '_PLAC', '_QUAY', '_DOSSIER'] as $tag) {
                if (self::lu($l, $tag) === '') {
                    $l = self::posees($l, $tag, self::lu($de, $tag));
                }
            }
            $l[] = "1 _ANCIEN $a";               // les liens des notes vers l'ancien restent valables
            $this->g->remplacer($id, $l);
            foreach ($this->fichiersDe($a) as $m) {
                $this->lierFichier($id, $m);
            }
            foreach ([...$this->g->ids('INDI'), ...$this->g->ids('FAM')] as $rec) {
                $this->g->remplacer($rec, preg_replace('~^(\d SOUR )' . preg_quote($a, '~') . '\s*$~', '${1}' . $id, $this->g->lignes($rec)));
            }
            $this->g->supprimer($a);
            $this->resume[] = "Document « $autre » regroupé dans $id";
        }
    }

    private function documentRetirer(array $op): void
    {
        $id = $this->id($op, 'id', 'SOUR', 'OBJE');
        if ($this->g->existe($id, 'SOUR')) {
            foreach ($this->fichiersDe($id) as $m) {
                if ($this->g->existe($m, 'OBJE')) {
                    $this->detacher($id, $m);
                }
            }
            foreach ([...$this->g->ids('INDI'), ...$this->g->ids('FAM')] as $rec) {
                $this->delier($rec, 'SOUR', $id);
            }
            $this->g->supprimer($id);
        } else {
            foreach ([...$this->g->ids('SOUR'), ...$this->g->ids('INDI'), ...$this->g->ids('FAM')] as $rec) {
                $this->delier($rec, 'OBJE', $id);
            }
            $this->g->supprimer($id);
        }
        $this->resume[] = "Document $id retiré";
    }
}
