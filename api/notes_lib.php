<?php
declare(strict_types=1);
require_once __DIR__ . '/lib.php';

// Les notes de recherche : dossiers, textes et fichiers, hors du GEDCOM, propres
// à un compte. Colonne « dossier » : 0 note, 1 dossier, 2 fichier (contenu = son
// chemin media/note-…). Partagé entre api/notes.php (l'application) et api/dot.php (Dot).

const MAX_NOTE = 1024 * 1024;      // octets de HTML par note
const MAX_NOTES = 2000;

final class NoteErreur extends RuntimeException
{
    public function __construct(string $message, public readonly int $statut = 422)
    {
        parent::__construct($message);
    }
}

function notesTable(): void
{
    db()->exec('CREATE TABLE IF NOT EXISTS notes (
        id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id    INT UNSIGNED NOT NULL,
        parent_id  INT UNSIGNED NULL,
        dossier    TINYINT NOT NULL DEFAULT 0,
        titre      VARCHAR(200) NOT NULL,
        contenu    MEDIUMTEXT NOT NULL,
        avant      MEDIUMTEXT NULL,
        version    INT UNSIGNED NOT NULL DEFAULT 1,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY (user_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    // le rangement de la médiathèque de la v4 (voir classement.php)
    db()->exec(SCHEMA_CLASSEMENT);
}

/** Le rangement d'affichage de la médiathèque, par fichier ou dossier. */
function listeClassement(int $userId): array
{
    $q = db()->prepare('SELECT cle, dossier, corbeille, personnes, description, texte, texte_html FROM classement WHERE user_id = ?');
    $q->execute([$userId]);
    $tout = [];
    foreach ($q->fetchAll() as $c) {
        $tout[$c['cle']] = ['dossier' => $c['dossier'], 'corbeille' => (bool) $c['corbeille'],
            'personnes' => json_decode((string) $c['personnes']) ?? [],
            'description' => $c['description'] ?? '', 'texte' => $c['texte'] ?? '', 'texte_html' => $c['texte_html'] ?? null];
    }
    return $tout;
}

/** {"cle": "n12"|"o@O3@", "dossier"?, "corbeille"?, "personnes"?} : rien n'est effacé. */
function classer(int $userId, array $b): void
{
    $cle = $b['cle'] ?? '';
    if (!is_string($cle) || !preg_match('~^(n\d{1,10}|[os]@[^@\s]{1,30}@)$~', $cle)) {
        throw new NoteErreur('« cle » : note, fichier, média ou source de l’arbre.');
    }
    $valeurs = [];
    if (array_key_exists('dossier', $b)) {
        $d = $b['dossier'];
        if ($d !== null && (!is_string($d) || !preg_match('~^[a-zA-Z0-9:@_-]{1,60}$~', $d))) {
            throw new NoteErreur('« dossier » : identifiant de dossier refusé.');
        }
        $valeurs['dossier'] = $d;
    }
    if (array_key_exists('corbeille', $b)) {
        $valeurs['corbeille'] = (int) !empty($b['corbeille']);
    }
    if (array_key_exists('personnes', $b)) {
        $p = $b['personnes'];
        if (!is_array($p) || count($p) > 200 || array_filter($p, fn($x) => !is_string($x) || !preg_match('~^@[^@\s]{1,30}@$~', $x))) {
            throw new NoteErreur('« personnes » : une liste d’identifiants (@I12@).');
        }
        $valeurs['personnes'] = json_encode(array_values($p));
    }
    foreach (['description'=>5000,'texte'=>20000] as $champ=>$max) {
        if (array_key_exists($champ,$b)) {
            if (!is_string($b[$champ]) || mb_strlen($b[$champ])>$max) {
                throw new NoteErreur("« $champ » : texte de $max caractères maximum.");
            }
            $valeurs[$champ]=$b[$champ];
        }
    }
    if (array_key_exists('texte_html',$b)) {
        if (!is_string($b['texte_html']) || strlen($b['texte_html'])>200000) {
            throw new NoteErreur('Texte mis en forme trop long.');
        }
        $valeurs['texte_html']=nettoyer($b['texte_html']);
    }
    db()->prepare('INSERT IGNORE INTO classement (user_id, cle) VALUES (?, ?)')->execute([$userId, $cle]);
    foreach ($valeurs as $colonne => $v) {
        db()->prepare("UPDATE classement SET $colonne = ? WHERE user_id = ? AND cle = ?")->execute([$v, $userId, $cle]);
    }
}

/**
 * Ne garde qu'une liste fermée de balises et d'adresses. Tout texte enregistré
 * passe par ici : il est réaffiché tel quel dans la session du propriétaire.
 */
function nettoyer(string $html): string
{
    if (strlen($html) > MAX_NOTE) {
        throw new NoteErreur('Note trop longue.', 413);
    }
    if (trim($html) === '') {
        return '';
    }
    $doc = new DOMDocument();
    libxml_use_internal_errors(true);
    $doc->loadHTML('<?xml encoding="utf-8"?><html><body>' . $html . '</body></html>', LIBXML_NONET);
    libxml_clear_errors();
    $body = $doc->getElementsByTagName('body')->item(0);
    if (!$body) {
        return '';
    }
    filtrerNoeud($body);
    $sortie = '';
    foreach ($body->childNodes as $n) {
        $sortie .= $doc->saveHTML($n);
    }
    return trim($sortie);
}

function filtrerNoeud(DOMNode $parent): void
{
    $permis = ['p', 'div', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'strike',
        'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'hr'];
    $jetes = ['script', 'style', 'iframe', 'object', 'embed', 'template', 'svg', 'math', 'noscript'];
    foreach (iterator_to_array($parent->childNodes) as $n) {
        if ($n instanceof DOMText && !($n instanceof DOMCdataSection)) {
            continue;
        }
        if (!$n instanceof DOMElement || in_array(strtolower($n->nodeName), $jetes, true)) {
            $parent->removeChild($n);
            continue;
        }
        filtrerNoeud($n);
        $balise = strtolower($n->nodeName);
        $adresse = trim($n->getAttribute($balise === 'img' ? 'src' : 'href'));
        $fichier = (bool) preg_match('~^api/media\.php\?p=media(%2F|/)[A-Za-z0-9._-]{1,100}$~', $adresse);
        $alt = $n->getAttribute('alt');
        foreach (iterator_to_array($n->attributes) as $a) {
            $n->removeAttributeNode($a);
        }
        if ($balise === 'img' && $fichier) {
            $n->setAttribute('src', $adresse);
            $n->setAttribute('alt', $alt);
            continue;
        }
        if ($balise === 'a' && ($fichier || preg_match('~^(https?://|mailto:)~i', $adresse))) {
            $n->setAttribute('href', $adresse);
            $n->setAttribute('target', '_blank');
            $n->setAttribute('rel', 'noopener');
            continue;
        }
        if ($balise === 'img') {
            $parent->removeChild($n);
        } elseif ($balise === 'a' || !in_array($balise, $permis, true)) {
            while ($n->firstChild) {                   // balise inconnue : on garde son texte
                $parent->insertBefore($n->firstChild, $n);
            }
            $parent->removeChild($n);
        }
    }
}

/** Du texte simple (Dot) en paragraphes. */
function paragraphes(string $texte): string
{
    $blocs = preg_split('~\n\s*\n~', trim(str_replace("\r", '', $texte)), -1, PREG_SPLIT_NO_EMPTY);
    return implode('', array_map(fn($b) => '<p>' . nl2br(htmlspecialchars(trim($b), ENT_QUOTES), false) . '</p>', $blocs));
}

function titreNote(mixed $v): string
{
    $v = is_string($v) ? trim(preg_replace('~[\x00-\x1F]+~', ' ', $v) ?? '') : '';
    return mb_substr($v !== '' ? $v : 'Sans titre', 0, 200);
}

function listeNotes(int $userId): array
{
    $q = db()->prepare('SELECT id, parent_id, dossier, titre, version, updated_at, LEFT(contenu, 1500) AS debut
                        FROM notes WHERE user_id = ? ORDER BY dossier = 1 DESC, titre, id');
    $q->execute([$userId]);
    return array_map(function (array $n): array {
        $debut = (string) $n['debut'];
        unset($n['debut']);
        if ((int) $n['dossier'] === 2) {
            $n['chemin'] = $debut;
        } elseif ((int) $n['dossier'] === 3) {
            $n['lien'] = $debut;
        } elseif ((int) $n['dossier'] === 0) {
            $texte = html_entity_decode(strip_tags(str_replace('<', ' <', $debut)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
            $n['extrait'] = mb_substr(trim((string) preg_replace('~\s+~u', ' ', $texte)), 0, 160);
        }
        return $n;
    }, $q->fetchAll());
}

function uneNote(int $userId, mixed $id): array
{
    $q = db()->prepare('SELECT id, parent_id, dossier, titre, contenu, avant, version, updated_at
                        FROM notes WHERE user_id = ? AND id = ?');
    $q->execute([$userId, (int) $id]);
    return $q->fetch() ?: throw new NoteErreur('Note introuvable.', 404);
}

/** Le dossier qui reçoit : null = la racine. */
function dossierCible(int $userId, mixed $id): ?int
{
    if (!$id) {
        return null;
    }
    $d = uneNote($userId, $id);
    return (int) $d['dossier'] === 1 ? (int) $d['id'] : throw new NoteErreur('« parent » n’est pas un dossier.');
}

function creerNote(int $userId, mixed $parent, bool $dossier, mixed $titre, string $contenu = '', string $fichier = '', string $lien = ''): array
{
    if ($fichier !== '' && !preg_match('~^media/note-[A-Za-z0-9._-]{1,90}$~', $fichier)) {
        throw new NoteErreur('Chemin de fichier refusé.');
    }
    if ($lien !== '' && ($fichier !== '' || $dossier || strlen($lien)>4096 ||
        !filter_var($lien,FILTER_VALIDATE_URL) || !preg_match('~^https?://~i',$lien))) {
        throw new NoteErreur('Adresse HTTP ou HTTPS valide obligatoire.');
    }
    $q = db()->prepare('SELECT COUNT(*) FROM notes WHERE user_id = ?');
    $q->execute([$userId]);
    if ((int) $q->fetchColumn() >= MAX_NOTES) {
        throw new NoteErreur('Trop de notes.', 413);
    }
    db()->prepare('INSERT INTO notes (user_id, parent_id, dossier, titre, contenu) VALUES (?, ?, ?, ?, ?)')
        ->execute([$userId, dossierCible($userId, $parent), $lien !== '' ? 3 : ($fichier !== '' ? 2 : (int) $dossier), titreNote($titre),
            $lien !== '' ? $lien : ($fichier !== '' ? $fichier : ($dossier ? '' : nettoyer($contenu)))]);
    return uneNote($userId, db()->lastInsertId());
}

/** Titre et/ou contenu ; refusé si la note a changé depuis sa lecture. */
function modifierNote(int $userId, mixed $id, mixed $version, mixed $titre, ?string $contenu, bool $parDot): array
{
    $n = uneNote($userId, $id);
    if ((int) $version !== (int) $n['version']) {
        throw new NoteErreur('La note a été modifiée entre-temps : relis-la.', 409);
    }
    $neuf = $contenu === null || $n['dossier'] ? $n['contenu'] : nettoyer($contenu);
    // « avant » : le texte d'avant Dot, effacé dès que le propriétaire reprend la main
    $avant = $parDot ? $n['contenu'] : ($neuf === $n['contenu'] ? $n['avant'] : null);
    $q = db()->prepare('UPDATE notes SET titre = ?, contenu = ?, avant = ?, version = version + 1
                        WHERE user_id = ? AND id = ? AND version = ?');
    $q->execute([$titre === null ? $n['titre'] : titreNote($titre), $neuf, $avant, $userId, $n['id'], $n['version']]);
    if ($q->rowCount() !== 1) {
        throw new NoteErreur('La note a été modifiée entre-temps : relis-la.', 409);
    }
    return uneNote($userId, $n['id']);
}

function deplacerNote(int $userId, mixed $id, mixed $parent): void
{
    $n = uneNote($userId, $id);
    $cible = dossierCible($userId, $parent);
    // ni dans soi-même ni dans un de ses sous-dossiers
    $vus=[];
    for ($p = $cible; $p !== null;) {
        if(isset($vus[$p]))throw new NoteErreur('Ce dossier contient déjà un cycle.');
        $vus[$p]=true;
        if ($p === (int) $n['id']) {
            throw new NoteErreur('Un dossier ne peut pas aller dans lui-même.');
        }
        $parentDe = uneNote($userId, $p)['parent_id'];
        $p = $parentDe === null ? null : (int) $parentDe;
    }
    db()->prepare('UPDATE notes SET parent_id = ? WHERE user_id = ? AND id = ?')->execute([$cible, $userId, $n['id']]);
}

/** Supprime la note ou le dossier avec son contenu, et les fichiers devenus inutiles. */
function supprimerNote(int $userId, mixed $id): void
{
    $racine = (int) uneNote($userId, $id)['id'];
    $enfants = [];
    foreach (listeNotes($userId) as $n) {
        $enfants[(int) $n['parent_id']][] = (int) $n['id'];
    }
    $ids = [$racine];$vus=[$racine=>true];
    for ($i = 0; $i < count($ids); $i++) foreach($enfants[$ids[$i]]??[] as $enfant)if(!isset($vus[$enfant])){$vus[$enfant]=true;$ids[]=$enfant;}
    $textes = ''; $fichiers=[];
    db()->beginTransaction();
    try{
    foreach ($ids as $x) {
        $n = uneNote($userId, $x);
        $textes .= $n['contenu'] . $n['avant'];
        db()->prepare('DELETE FROM notes WHERE user_id = ? AND id = ?')->execute([$userId, $x]);
        db()->prepare('DELETE FROM classement WHERE user_id = ? AND cle = ?')->execute([$userId,'n'.$x]);
    }
    preg_match_all('~media(?:%2F|/)(note-[A-Za-z0-9._-]+)~', $textes, $m);
    $encore = db()->prepare('SELECT COUNT(*) FROM notes WHERE user_id = ? AND (contenu LIKE ? OR avant LIKE ?)');
    $arbre = db()->prepare('SELECT t.id FROM trees t WHERE t.user_id = ?');
    $arbre->execute([$userId]);
    $treeId = (int) $arbre->fetchColumn();
    foreach (array_unique($m[1]) as $nom) {
        $encore->execute([$userId, "%$nom%", "%$nom%"]);
        if ((int) $encore->fetchColumn() > 0) {
            continue;
        }
        $q = db()->prepare('SELECT stored_name FROM media WHERE tree_id = ? AND path = ?');
        $q->execute([$treeId, "media/$nom"]);
        foreach ($q->fetchAll() as $f) {
            $fichiers[]=$f['stored_name'];
        }
        db()->prepare('DELETE FROM media WHERE tree_id = ? AND path = ?')->execute([$treeId, "media/$nom"]);
    }
    db()->commit();
    }catch(Throwable $e){db()->rollBack();throw $e;}
    foreach($fichiers as $f)@unlink(mediaDir().'/'.$f);
}

/** Avant remplacement/effacement, préserver un inventaire de l'ancien lien et
 * détacher uniquement les références dépendantes de ses identifiants GEDCOM. */
function desassocierArbre(int $userId): void
{
    $q=db()->prepare('SELECT cle,dossier,corbeille,personnes,description,texte,texte_html FROM classement WHERE user_id=? AND (cle LIKE \'o@%\' OR cle LIKE \'s@%\' OR personnes IS NOT NULL OR dossier LIKE \'p:%\')');
    $q->execute([$userId]);$classements=$q->fetchAll();
    $q=db()->prepare('SELECT id,titre,personne FROM suivi WHERE user_id=? AND personne IS NOT NULL');
    $q->execute([$userId]);$taches=$q->fetchAll();
    $q=db()->prepare('SELECT settings FROM users WHERE id=?');$q->execute([$userId]);
    $reglages=json_decode((string)$q->fetchColumn(),true)?:[];
    if(!$classements&&!$taches&&!isset($reglages['moi']))return;
    $inventaire=json_encode(['classements'=>$classements,'taches'=>$taches,'anciennePersonneCentrale'=>$reglages['moi']??null],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR|JSON_PRETTY_PRINT);
    // Une note visible conserve les anciennes associations sans les appliquer au nouvel arbre.
    $texte="Associations de l’ancien arbre conservées à titre de référence. Les identifiants ne désignent pas nécessairement les personnes du nouvel arbre. Vérifiez-les avant de les rattacher.\n\n".$inventaire;
    if(strlen(paragraphes($texte))>MAX_NOTE)throw new NoteErreur('Trop d’associations pour une sauvegarde sûre : exportez les données avant de remplacer.',413);
    creerNote($userId,null,false,'Associations avant remplacement — '.date('Y-m-d H:i:s'),paragraphes($texte));
    db()->prepare("DELETE FROM classement WHERE user_id=? AND (cle LIKE 'o@%' OR cle LIKE 's@%')")->execute([$userId]);
    db()->prepare('UPDATE classement SET personnes=NULL WHERE user_id=?')->execute([$userId]);
    db()->prepare("UPDATE classement SET dossier=NULL WHERE user_id=? AND dossier LIKE 'p:%'")->execute([$userId]);
    db()->prepare('UPDATE suivi SET personne=NULL WHERE user_id=?')->execute([$userId]);
    unset($reglages['moi']);
    db()->prepare('UPDATE users SET settings=? WHERE id=?')->execute([json_encode((object)$reglages,JSON_THROW_ON_ERROR),$userId]);
}
