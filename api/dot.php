<?php
declare(strict_types=1);
require __DIR__ . '/arbres.php';
require_once __DIR__ . '/espaces_lib.php';
require __DIR__ . '/fichiers.php';
require __DIR__ . '/sauvegardes.php';
require __DIR__ . '/dot_lib.php';
require __DIR__ . '/dot_ops.php';
require __DIR__ . '/suivi_lib.php';
require_once __DIR__ . '/entourage_lib.php';

// L'API de l'assistant. Mode d'emploi : README_DOT.md.
//   GET  ?action=personnes&q=   |  fiche&id=  |  sources  |  export  |  media&p=  |  historique
//   POST {"action":"connexion", "identifiant", "mot_de_passe"}  |  {"action":"deconnexion"}
//   POST {"operations":[...], "verifier":true|false}
//   POST multipart : file, cible, titre, description      (cible : fiche, famille ou note:12)
//   GET  ?action=notes | note&id=   ·   POST {"note": {"action": "creer"|"modifier"|"ajouter"|"deplacer", …}}
//   GET  ?action=mediatheque        ·   POST {"classer": {…} | [{…}, …]}   (dossier, corbeille, personnes)
//   GET  ?action=suivi              ·   POST {"suivi": {"action": "creer"|"modifier"|"supprimer"|"restaurer", …}}

const COPIES_GARDEES = 20;
const JOURNAL_GARDE = 100;

$methode = $_SERVER['REQUEST_METHOD'];
$multipart = isset($_FILES['file']);
if($methode==='POST'&&!$multipart){
    try{$raw=(string)file_get_contents('php://input');$corps=json_decode($raw,true,512,JSON_THROW_ON_ERROR);}
    catch(JsonException){respond(400,['error'=>'invalid_json']);}
    if(!is_array($corps)||!str_starts_with(ltrim($raw),'{'))respond(400,['error'=>'invalid_json']);
}else $corps=[];
// sans clé, c'est le cookie qui authentifie : l'en-tête maison bloque le CSRF
if ($methode === 'POST' && dotCle() === '') {
    exigerMarque();
}
dotTables();

if (($corps['action'] ?? '') === 'connexion') {
    throttle('dot-connexion', 10);
    $q = db()->prepare('SELECT * FROM assistants WHERE login = ? AND enabled = 1');
    $q->execute([field($corps, 'identifiant')]);
    $a = $q->fetch();
    if (!$a || !password_verify(field($corps, 'mot_de_passe'), $a['password_hash'])) {
        respond(401, ['error' => 'bad_credentials', 'message' => 'Identifiant ou mot de passe incorrect.']);
    }
    startSession();
    session_regenerate_id(true);
    $_SESSION = ['dot' => (int) $a['owner_id'], 'dot_empreinte' => preuveSession($a['password_hash'])];
    respond(200);
}
if (($corps['action'] ?? '') === 'deconnexion') {
    logOut();
    respond(200);
}

$dot = requireAssistant();
$owner=(int)$dot['owner_id'];
if($methode==='GET'&&($_GET['action']??'')==='espaces')respond(200,['espaces'=>array_values(array_filter(listeEspaces($owner),fn($e)=>$e['role']==='owner'))]);
if($methode==='POST'&&isset($corps['espace'])){
    if(($corps['espace']['action']??'')!=='creer')respond(422,['error'=>'unknown_action']);
    respond(201,['espace'=>creerEspace($owner,$corps['espace']['nom']??null)]);
}
$scope=espaceDemande($owner,'HTTP_X_DOT_TREE');
$e=droitEspace($owner,$scope);
if(!$e||$e['role']!=='owner')respond(403,['error'=>'forbidden']);
if($methode==='POST')verrouCompte($scope);
$dot['owner_id']=$scope;
notesTable();
suiviTable();
entourageTable();
try {
    if ($methode==='POST' && isset($corps['entourage'])) {
        if(!is_array($corps['entourage']))throw new NoteErreur('Élément entourage invalide.');
        respond(200,['element'=>ecrireEntourage((int)$dot['owner_id'],$corps['entourage'])]);
    }
    if (($_GET['action'] ?? '')==='entourage') respond(200,['entourage'=>listeEntourage((int)$dot['owner_id'])]);
    if (isset($corps['note'])) {
        ecrireNote((int) $dot['owner_id'], (array) $corps['note']);
    }
    if (isset($corps['suivi'])) {
        respond(200, ['element' => ecrireSuivi((int) $dot['owner_id'], (array) $corps['suivi'])]);
    }
    if (isset($corps['classer'])) {
        $demandes = array_is_list((array) $corps['classer']) ? (array) $corps['classer'] : [$corps['classer']];
        if(!$demandes||count($demandes)>200)throw new NoteErreur('Lot de classement : de 1 à 200 éléments.');
        db()->beginTransaction();
        try{foreach($demandes as $d){if(!is_array($d))throw new NoteErreur('Classement invalide.');classer((int)$dot['owner_id'],$d);}db()->commit();}
        catch(Throwable $e){db()->rollBack();throw $e;}
        respond(200, ['classement' => (object) listeClassement((int) $dot['owner_id'])]);
    }
    if (($_GET['action'] ?? '') === 'suivi') {
        respond(200, ['suivi' => listeSuivi((int) $dot['owner_id']), 'corbeille' => listeSuivi((int) $dot['owner_id'], true)]);
    }
    if (($_GET['action'] ?? '') === 'notes') {
        respond(200, ['notes' => listeNotes((int) $dot['owner_id'])]);
    }
    if (($_GET['action'] ?? '') === 'note') {
        respond(200, ['note' => uneNote((int) $dot['owner_id'], $_GET['id'] ?? 0)]);
    }
} catch (NoteErreur $e) {
    respond($e->statut, ['error' => 'refused', 'message' => $e->getMessage()]);
}
$arbre = arbreDe((int) $dot['owner_id']) ?? respond(409, ['error' => 'no_tree', 'message' => 'Aucun arbre enregistré.']);

if ($methode !== 'POST') {
    lire($arbre, (int) $dot['owner_id']);
}
if ($multipart) {
    deposer($dot, $arbre);
}
if (!isset($corps['operations']) || !is_array($corps['operations'])) {
    respond(422, ['error' => 'no_operations', 'message' => 'Il manque « operations ».']);
}
$essai=($corps['verifier']??false)===true;
$version=$corps['version']??null;$mutation=$corps['mutation']??null;
if((!$essai&&!is_int($version))||($version!==null&&!is_int($version)))respond(428,['error'=>'version_required','message'=>'Relisez la version de l’arbre, vérifiez puis envoyez cette version.']);
if((!$essai&&$mutation===null)||($mutation!==null&&(!is_string($mutation)||!preg_match('~^[0-9a-f]{32}$~D',$mutation))))respond(428,['error'=>'mutation_required','message'=>'Identifiant d’envoi unique de 32 caractères hexadécimaux requis.']);
ecrire($dot,$corps['operations'],$essai,json_encode($corps['operations'],JSON_UNESCAPED_UNICODE|JSON_THROW_ON_ERROR),$version,$mutation);

// ── Lecture ──────────────────────────────────────────────────────────────

function resume(Operations $o, string $id): array
{
    return ['id' => $id, 'categorie' => $o->g->estEntourage($id)?'entourage':'famille'] + array_filter($o->champs($id), fn($v) => $v !== '');
}

function liens(Gedcom $g, string $id, string $tag): array
{
    $l = $g->lignes($id);
    return array_map(fn($b) => Gedcom::valeur($l[$b[0]]), Gedcom::blocs($l, 1, $tag));
}

function lire(array $arbre, int $proprietaire): never
{
    $g = new Gedcom($arbre['gedcom']);
    $o = new Operations($g);
    switch ($_GET['action'] ?? '') {
        case 'personnes':
            $sans = fn(string $s) => mb_strtolower(function_exists('transliterator_transliterate')
                ? transliterator_transliterate('Any-Latin; Latin-ASCII', $s) : $s);
            $mots = preg_split('~\s+~', $sans((string) ($_GET['q'] ?? '')), -1, PREG_SPLIT_NO_EMPTY);
            $liste = [];
            foreach ($g->ids('INDI') as $id) {
                $p = resume($o, $id);
                $foin = $sans(implode(' ', $p));
                if (array_filter($mots, fn($m) => !str_contains($foin, $m)) === []) {
                    $liste[] = $p;
                }
            }
            respond(200, ['total' => count($liste), 'personnes' => $liste]);

        case 'fiche':
            $id = (string) ($_GET['id'] ?? '');
            if (!preg_match('~^@[^@]+@$~', $id) || !$g->existe($id)) {
                respond(404, ['error' => 'not_found', 'message' => 'Identifiant inconnu.']);
            }
            $fiche = ['id' => $id, 'version'=>(int)$arbre['version'], 'lignes' => $g->lignes($id)];
            if ($g->existe($id, 'INDI')) {
                $fiche['categorie'] = $g->estEntourage($id)?'entourage':'famille';
                $fiche['champs'] = $o->champs($id);
                foreach (['FAMC' => 'familles_parents', 'FAMS' => 'familles_couple'] as $tag => $cle) {
                    $fiche[$cle] = array_map(fn($f) => [
                        'id' => $f,
                        'mari' => array_map(fn($p) => resume($o, $p), liens($g, $f, 'HUSB'))[0] ?? null,
                        'femme' => array_map(fn($p) => resume($o, $p), liens($g, $f, 'WIFE'))[0] ?? null,
                        'enfants' => array_map(fn($p) => resume($o, $p), liens($g, $f, 'CHIL')),
                        'lignes' => $g->lignes($f),
                    ], liens($g, $id, $tag));
                }
            }
            $refs = [];
            preg_match_all('~^\d (?:SOUR|OBJE) (@[^@]+@)$~m', implode("\n", $g->lignes($id)), $m);
            foreach (array_unique($m[1]) as $ref) {
                $refs[$ref] = $g->lignes($ref);
                // les fichiers et liens rattachés à l'acte lui-même
                preg_match_all('~^1 OBJE (@[^@]+@)$~m', implode("\n", $refs[$ref]), $o2);
                foreach ($o2[1] as $media) {
                    $refs[$media] = $g->lignes($media);
                }
            }
            $fiche['references'] = (object) $refs;
            respond(200, $fiche);

        case 'sources':
            respond(200, ['sources' => array_map(fn($s) => ['id' => $s, 'lignes' => $g->lignes($s)], $g->ids('SOUR'))]);

        case 'mediatheque':
            $medias = [];
            foreach ($g->ids('OBJE') as $id) {
                $medias[] = ['cle' => "o$id", 'id' => $id, 'lignes' => $g->lignes($id)];
            }
            respond(200, ['medias' => $medias, 'notes' => listeNotes($proprietaire), 'classement' => (object) listeClassement($proprietaire)]);

        case 'export':
            header('Content-Type: text/plain; charset=utf-8');
            header('Content-Disposition: attachment; filename="arbre.ged"');
            header('Cache-Control: no-store');
            echo $arbre['gedcom'];
            exit;

        case 'media':
            $m = mediaDe((int) $arbre['id'], (string) ($_GET['p'] ?? '')) ?? respond(404, ['error' => 'not_found']);
            servirMedia($m, 'no-store');

        case 'historique':
            $q = db()->prepare('SELECT id, created_at, resume, annule_at FROM dot_journal WHERE tree_id = ? ORDER BY id DESC');
            $q->execute([$arbre['id']]);
            respond(200, ['historique' => array_map(fn($j) => ['resume' => explode("\n", $j['resume'])] + $j, $q->fetchAll())]);

        default:
            respond(200, ['personnes' => count($g->ids('INDI')), 'personnesFamille'=>count($g->ids('INDI'))-count($g->idsEntourage()), 'personnesHorsArbre'=>count($g->idsEntourage()), 'familles' => count($g->ids('FAM')),
                'sources' => count($g->ids('SOUR')), 'version' => (int) $arbre['version']]);
    }
}

// ── Écriture ─────────────────────────────────────────────────────────────

/**
 * Relit l'arbre en le verrouillant, applique $modifier, puis enregistre et
 * note au journal. Tout ou rien.
 * @param callable(Operations):array $modifier rend ce qu'on ajoute à la réponse
 */
function enregistrer(array $dot, callable $modifier, bool $essai, string $demande, array $medias = [], ?int $version=null, ?string $mutation=null): array
{
    db()->beginTransaction();
    $arbre = arbreDe((int) $dot['owner_id'], true)??respond(409,['error'=>'no_tree']);
    $empreinte=hash('sha256',json_encode([$version,$demande],JSON_THROW_ON_ERROR));
    // Espace de mutations distinct des écrans utilisateur.
    $mutation=$mutation!==null?substr(hash('sha256','dot:'.$mutation),0,32):null;
    if(!$essai&&$mutation!==null){
       $q=db()->prepare('SELECT payload_hash,response_json FROM tree_mutations WHERE tree_id=? AND mutation_id=?');
       $q->execute([$arbre['id'],$mutation]);
       if($ancien=$q->fetch()){
           db()->commit();
           if(!hash_equals($ancien['payload_hash'],$empreinte))respond(409,['error'=>'conflict','message'=>'Identifiant d’envoi déjà utilisé.']);
           $resultat=json_decode($ancien['response_json'],true,512,JSON_THROW_ON_ERROR);
           if(isset($resultat['ids']))$resultat['ids']=(object)$resultat['ids'];
           return $resultat;
       }
    }
    if($version!==null&&$version!==(int)$arbre['version'])respond(409,['error'=>'conflict','message'=>'L’arbre a changé. Relisez puis vérifiez les opérations.']);
    $repondre=function(array $resultat) use($mutation,$empreinte,$arbre):array{
        if($mutation!==null){
            db()->prepare('INSERT INTO tree_mutations(tree_id,mutation_id,payload_hash,response_json) VALUES(?,?,?,?)')->execute([$arbre['id'],$mutation,$empreinte,json_encode($resultat,JSON_THROW_ON_ERROR)]);
            db()->prepare('DELETE FROM tree_mutations WHERE tree_id=? AND created_at<NOW()-INTERVAL 7 DAY')->execute([$arbre['id']]);
        }
        db()->commit();return $resultat;
    };
    // Dot agit pour le propriétaire : avant chaque écriture l'arbre est sauvegardé et l'opération annulable
    $o = new Operations(new Gedcom($arbre['gedcom']), true, referenceDuCompte((int)$dot['owner_id']));
    try {
        $reponse = $modifier($o);
    } catch (OpErreur $e) {
        db()->rollBack();
        respond(422, ['error' => 'refused', 'message' => $e->getMessage()]);
    }
    $neuf = $o->g->texte();
    if ($essai) {
        db()->rollBack();return ['enregistre'=>false,'resume'=>$o->resume,'version'=>(int)$arbre['version']]+$reponse;
    }
    if($o->resume===[])return $repondre(['enregistre'=>false,'resume'=>[],'version'=>(int)$arbre['version']]+$reponse);
    if (strlen($neuf) > MAX_GEDCOM) {
        db()->rollBack();
        respond(413, ['error' => 'tree_too_big']);
    }
    // visible dans GEDCOM > Sauvegardes de l'application
    entourageDetacher((int)$dot['owner_id'],$o->g);
    sauvegarder((int) $dot['owner_id'], $arbre['gedcom'], 'avant-dot', COPIES_GARDEES, true);
    db()->prepare('UPDATE trees SET gedcom = ?, version = version + 1 WHERE id = ?')->execute([$neuf, $arbre['id']]);
    db()->prepare('INSERT INTO dot_journal (tree_id, resume, demande, avant, apres_hash, medias) VALUES (?, ?, ?, ?, ?, ?)')
        ->execute([$arbre['id'], implode("\n", $o->resume), $demande, $arbre['gedcom'], hash('sha256', $neuf), json_encode($medias)]);
    $numero = (int) db()->lastInsertId();
    db()->prepare('DELETE FROM dot_journal WHERE tree_id = ? AND id NOT IN (SELECT id FROM (
                       SELECT id FROM dot_journal WHERE tree_id = ? ORDER BY id DESC LIMIT ' . JOURNAL_GARDE . ') AS g)')
        ->execute([$arbre['id'], $arbre['id']]);
    return $repondre(['enregistre'=>true,'journal'=>$numero,'resume'=>$o->resume,'version'=>(int)$arbre['version']+1]+$reponse);
}

function ecrire(array $dot, array $ops, bool $essai, string $demande, ?int $version, ?string $mutation): never
{
    respond(200, enregistrer($dot, fn(Operations $o) => ['ids' => (object) $o->appliquer($ops)], $essai, $demande, [], $version, $mutation));
}

function deposer(array $dot, array $arbre): never
{
    $fichier = fichierRecu($_FILES['file'], (int) $arbre['id']);
    // « note:12 » : la pièce est jointe à une note au lieu d'une fiche
    $note = preg_match('~^note:(\d+)$~', (string) ($_POST['cible'] ?? ''), $m) ? (int) $m[1] : 0;
    $chemin = ($note ? 'media/note-' : 'media/dot-') . bin2hex(random_bytes(8)) . ".{$fichier['ext']}";
    $stocke = rangerFichier($fichier);
    if ($note) {
        joindre((int) $dot['owner_id'], $note, $arbre, $chemin, $stocke, $fichier);
    }
    $champs = array_intersect_key($_POST, ['cible' => 1, 'titre' => 1, 'description' => 1]);
    $ok = false;
    register_shutdown_function(function () use (&$ok, $stocke) {
        if (!$ok) {
            effacerFichier($stocke);                  // refusé : pas de fichier orphelin
        }
    });
    $reponse = enregistrer($dot, function (Operations $o) use ($champs, $chemin, $arbre, $stocke, $fichier) {
        $id = $o->media($champs, $chemin, $fichier['ext']);
        inscrireMedia((int) $arbre['id'], $chemin, $stocke, $fichier);
        return ['media' => $id, 'chemin' => $chemin];
    }, false, json_encode($champs, JSON_UNESCAPED_UNICODE), [$chemin]);
    $ok = true;
    respond(201, $reponse);
}

// ── Notes de recherche ───────────────────────────────────────────────────

/** Créer, compléter, réécrire ou ranger une note. Aucune suppression. */
function ecrireNote(int $userId, array $n): never
{
    $contenu = is_string($n['contenu'] ?? null) ? $n['contenu']
        : (is_string($n['texte'] ?? null) ? paragraphes($n['texte']) : null);
    switch ($n['action'] ?? '') {
        case 'creer':
            respond(201, ['note' => creerNote($userId, $n['parent'] ?? null, !empty($n['dossier']), $n['titre'] ?? '', (string) $contenu)]);
        case 'modifier':
            respond(200, ['note' => modifierNote($userId, $n['id'] ?? 0, $n['version'] ?? 0, $n['titre'] ?? null, $contenu, true)]);
        case 'ajouter':
            $a = uneNote($userId, $n['id'] ?? 0);
            respond(200, ['note' => modifierNote($userId, $a['id'], $a['version'], null, $a['contenu'] . $contenu, true)]);
        case 'deplacer':
            deplacerNote($userId, $n['id'] ?? 0, $n['parent'] ?? null);
            respond(200, ['note' => uneNote($userId, $n['id'] ?? 0)]);
        default:
            throw new NoteErreur('« action » attendu : creer, modifier, ajouter ou deplacer.');
    }
}

function joindre(int $userId, int $id, array $arbre, string $chemin, string $stocke, array $fichier): never
{
    db()->beginTransaction();
    try {
        $n = uneNote($userId, $id);
        $titre = titreNote($_POST['titre'] ?? '');
        if ((int) $n['dossier'] === 1) {                  // vers un dossier : le fichier s'y range
            $note = creerNote($userId, $id, false, $titre, '', $chemin);
            inscrireMedia((int) $arbre['id'], $chemin, $stocke, $fichier);
            db()->commit();
            respond(201, ['note' => $note, 'chemin' => $chemin]);
        }
        if (in_array((int) $n['dossier'],[2,3],true)) {
            throw new NoteErreur('La cible est un fichier : choisis une note ou un dossier.');
        }
        $url = 'api/media.php?p=' . rawurlencode($chemin);
        $html = str_starts_with($fichier['mime'], 'image/')
            ? '<p><img src="' . $url . '" alt="' . htmlspecialchars($titre) . '"></p>'
            : '<p><a href="' . $url . '">📄 ' . htmlspecialchars($titre) . '</a></p>';
        if (is_string($_POST['description'] ?? null)) {
            $html .= paragraphes($_POST['description']);
        }
        $note = modifierNote($userId, $id, $n['version'], null, $n['contenu'] . $html, true);
        inscrireMedia((int) $arbre['id'], $chemin, $stocke, $fichier);
        db()->commit();
    } catch (Throwable $e) {
        if(db()->inTransaction())db()->rollBack();effacerFichier($stocke);
        if($e instanceof NoteErreur)respond($e->statut,['error'=>'refused','message'=>$e->getMessage()]);throw $e;
    }
    respond(201, ['note' => $note, 'chemin' => $chemin]);
}
