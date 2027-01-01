<?php
// Les droits, vérifiés par les vraies adresses de l'API, sur une base jetable.
// GENEA_TEST_DSN="mysql:host=127.0.0.1" GENEA_TEST_USER=root [GENEA_TEST_PASSWORD=…] php tests/droits.php
declare(strict_types=1);

$serveurSql = getenv('GENEA_TEST_DSN') ?: exit("GENEA_TEST_DSN manque : test non lancé.\n");
$sqlUser = getenv('GENEA_TEST_USER') ?: 'root';
$sqlPass = getenv('GENEA_TEST_PASSWORD') ?: '';
$base = 'genea_test_' . bin2hex(random_bytes(4));
$prive = sys_get_temp_dir() . "/$base";
$port = random_int(20000, 40000);

$pdo = new PDO($serveurSql, $sqlUser, $sqlPass, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$pdo->exec("CREATE DATABASE $base CHARACTER SET utf8mb4");
$pdo->exec("USE $base");
mkdir($prive, 0700, true);
file_put_contents("$prive/config.php", '<?php return ' . var_export([
    'db_dsn' => "$serveurSql;dbname=$base;charset=utf8mb4", 'db_user' => $sqlUser, 'db_password' => $sqlPass,
    'access_code' => 'mot-de-famille', 'admin_email' => 'admin@exemple.fr'], true) . ';');

// une installation d'avant les migrations : le schéma de départ et un compte existant
foreach (array_filter(array_map('trim', explode(';', preg_replace('~^--.*$~m', '', file_get_contents(__DIR__ . '/../db/schema.sql'))))) as $sql) {
    $pdo->exec($sql);
}
$creer = fn(string $email) => $pdo->prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
    ->execute([$email, password_hash('motdepasse123', PASSWORD_DEFAULT)]);
$creer('admin@exemple.fr');
$creer('ancien@exemple.fr');

$serveur = proc_open(['php', '-S', "127.0.0.1:$port", '-t', __DIR__ . '/..'], [1 => ['file', '/dev/null', 'w'], 2 => ['file', "$prive/php.log", 'w']],
    $tuyaux, null, ['GENEA_PRIVATE' => $prive] + getenv());
register_shutdown_function(function () use ($serveur, $pdo, $base, $prive) {
    proc_terminate($serveur);
    $pdo->exec("DROP DATABASE $base");
    exec('rm -rf ' . escapeshellarg($prive));
});
for ($i = 0; $i < 50 && !@fsockopen('127.0.0.1', $port); $i++) {
    usleep(100000);
}

/** Un navigateur : ses cookies, et [statut, réponse] pour chaque appel. */
function navigateur(int $port, array $entetes = []): Closure
{
    $cookies = [];
    return function (string $chemin, ?array $corps = null) use ($port, $entetes, &$cookies): array {
        $h = $entetes;
        if ($cookies) {
            $h[] = 'Cookie: ' . implode('; ', $cookies);
        }
        if ($corps !== null) {
            array_push($h, 'Content-Type: application/json', 'X-Requested-With: genea');
        }
        $contexte = stream_context_create(['http' => ['method' => $corps === null ? 'GET' : 'POST', 'header' => $h,
            'content' => $corps === null ? '' : json_encode((object) $corps), 'ignore_errors' => true]]);
        $reponse = file_get_contents("http://127.0.0.1:$port/api/$chemin", false, $contexte);
        foreach ($http_response_header as $ligne) {
            if (preg_match('~^Set-Cookie: ([^=]+)=([^;]*)~i', $ligne, $m)) {
                $cookies[$m[1]] = "$m[1]=$m[2]";
            }
        }
        preg_match('~ (\d{3})~', $http_response_header[0], $m);
        return [(int) $m[1], json_decode((string) $reponse, true) ?? []];
    };
}

/** Envoie un fichier comme le ferait un formulaire : [statut, réponse]. */
function deposer(int $port, string $chemin, array $champs, string $contenu, array $entetes): array
{
    $h = curl_init("http://127.0.0.1:$port/api/$chemin");
    $fichier = tempnam(sys_get_temp_dir(), 'genea');
    file_put_contents($fichier, $contenu);
    curl_setopt_array($h, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => $entetes,
        CURLOPT_POSTFIELDS => $champs + ['file' => new CURLFile($fichier, 'application/octet-stream', 'x.bin')]]);
    $reponse = curl_exec($h);
    unlink($fichier);
    return [curl_getinfo($h, CURLINFO_RESPONSE_CODE), json_decode((string) $reponse, true) ?? []];
}

$total = 0;
function verifie(bool $ok, string $nom): void
{
    global $total;
    if (!$ok) {
        fwrite(STDERR, "  ✗ $nom\n");
        exit(1);
    }
    $total++;
    echo "  ✓ $nom\n";
}
$connexion = fn(string $email) => ['email' => $email, 'password' => 'motdepasse123'];

$admin = navigateur($port);
$ancien = navigateur($port);
$nouveau = navigateur($port);
verifie($admin('login.php', $connexion('admin@exemple.fr'))[0] === 200, 'l’administrateur se connecte après la migration');
verifie($ancien('login.php', $connexion('ancien@exemple.fr'))[0] === 200, 'un compte d’avant reste actif');

verifie($nouveau('register.php', $connexion('nouveau@exemple.fr'))[0] === 202, 'inscription sans mot d’accès, mise en attente');
verifie($nouveau('me.php')[0] === 401, 'elle n’ouvre aucune session');
[$s, $r] = $nouveau('login.php', $connexion('nouveau@exemple.fr'));
verifie($s === 403 && $r['error'] === 'account_pending', 'connexion refusée tant qu’elle attend');
verifie($nouveau('login.php', ['email' => 'nouveau@exemple.fr', 'password' => 'faux-mot-de-passe'])[1]['error'] === 'bad_credentials', 'mauvais mot de passe : l’état du compte reste caché');

foreach ([[$nouveau, 401, 'un inconnu'], [$ancien, 403, 'un propriétaire']] as [$qui, $attendu, $nom]) {
    verifie($qui('comptes.php')[0] === $attendu, "$nom ne voit pas les comptes");
    verifie($qui('comptes.php', ['id' => 3, 'action' => 'accepter'])[0] === $attendu, "$nom ne valide personne");
}

$liste = $admin('comptes.php')[1]['comptes'];
$id = array_column($liste, 'id', 'email')['nouveau@exemple.fr'];
verifie(count($liste) === 2 && $liste[0]['status'] === 'pending', 'la demande est en tête, l’administrateur absent de la liste');
verifie($admin('comptes.php', ['id' => 1, 'action' => 'suspendre'])[0] === 409, 'l’administrateur ne peut pas être suspendu');
verifie($admin('comptes.php', ['id' => $id, 'action' => 'reactiver'])[0] === 409, 'une action hors de propos est refusée');
verifie($admin('comptes.php', ['id' => $id, 'action' => 'accepter'])[0] === 200, 'accepter');
verifie($nouveau('login.php', $connexion('nouveau@exemple.fr'))[0] === 200, 'le compte accepté se connecte');
verifie($nouveau('tree.php', ['user' => $id, 'filename' => 'a.ged', 'gedcom' => "0 HEAD\n0 TRLR\n", 'version' => 0])[0] === 200, 'et crée son arbre');
verifie($ancien('tree.php')[1]['gedcom'] === null, 'un autre compte n’en voit rien');

// Dot : sa clé suit l’état du compte
verifie($nouveau('dot-admin.php', ['action' => 'generer'])[0] === 403, 'seul l’administrateur crée une clé');
$cle = $admin('dot-admin.php', ['action' => 'generer'])[1]['secrets']['cle'];
$pdo->exec("UPDATE assistants SET owner_id = $id");
$dot = navigateur($port, ["Authorization: Bearer $cle"]);
verifie($dot('dot.php')[0] === 200, 'la clé lit l’arbre de son propriétaire');

verifie($admin('comptes.php', ['id' => $id, 'action' => 'suspendre'])[0] === 200, 'suspendre');
verifie(!isset($nouveau('tree.php')[1]['gedcom']), 'sa session ne donne plus son arbre');
verifie($nouveau('media.php', ['supprimer' => 'media/x.jpg'])[0] === 401, 'ni le droit d’écrire');
verifie($nouveau('backups.php')[0] === 401 && $nouveau('notes.php')[0] === 401, 'ni ses sauvegardes, ni ses notes');
verifie($dot('dot.php')[0] === 401, 'et sa clé Dot s’arrête');
verifie($admin('comptes.php', ['id' => $id, 'action' => 'reactiver'])[0] === 200 && $dot('dot.php')[0] === 200, 'réactiver rend l’accès');

verifie($admin('delete-account.php', ['password' => 'motdepasse123'])[0] === 403, 'l’administrateur ne peut pas se supprimer');
$pdo->exec("DELETE FROM users WHERE email = 'admin@exemple.fr'");
verifie(navigateur($port)('register.php', $connexion('admin@exemple.fr'))[0] === 409, 'et son adresse ne se réclame pas par l’inscription');

// ── Comportement des écritures, figé avant toute refonte ───────────────
$pdo->prepare("INSERT INTO users (email, password_hash, status) VALUES ('auteur@exemple.fr', ?, 'active')")->execute([password_hash('motdepasse123', PASSWORD_DEFAULT)]);
$auteur = navigateur($port);
$auteur('login.php', $connexion('auteur@exemple.fr'));
$uid = (int) $pdo->query("SELECT id FROM users WHERE email = 'auteur@exemple.fr'")->fetchColumn();
$session = ['X-Requested-With: genea', 'Cookie: ' . (function () use ($port) {
    $c = stream_context_create(['http' => ['method' => 'POST', 'header' => "Content-Type: application/json\r\nX-Requested-With: genea", 'content' => '{"email":"auteur@exemple.fr","password":"motdepasse123"}']]);
    file_get_contents("http://127.0.0.1:$port/api/login.php", false, $c);
    preg_match('~Set-Cookie: (genea=[^;]+)~i', implode("\n", $http_response_header), $m);
    return $m[1];
})()];
$image = base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==');
verifie(deposer($port, 'media.php', ['path' => 'media/a.png'], $image, $session)[1]['error'] === 'no_tree', 'pas de fichier sans arbre');
$auteur('tree.php', ['user' => $uid, 'filename' => 'a.ged', 'gedcom' => "0 HEAD\n0 @I1@ INDI\n1 NAME A /B/\n0 TRLR\n", 'version' => 0]);
verifie(deposer($port, 'media.php', ['path' => 'media/a.png'], $image, $session)[0] === 201, 'déposer une image');
verifie(deposer($port, 'media.php', ['path' => 'media/a.png'], $image, $session)[0] === 409, 'un chemin ne s’écrase pas');
verifie(deposer($port, 'media.php', ['path' => '../x.png'], $image, $session)[0] === 422, 'chemin refusé');
verifie(deposer($port, 'media.php', ['path' => 'media/b.png'], '<?php echo 1;', $session)[0] === 415, 'type refusé d’après le contenu');
verifie($auteur('media.php?liste')[1]['chemins'] === ['media/a.png'], 'le fichier est listé');
verifie($ancien('media.php?p=media/a.png')[0] === 404, 'et invisible d’un autre compte');

$mutation=['user'=>$uid,'version'=>1,'mutation'=>str_repeat('a',32),'operations'=>[['op'=>'personne.modifier','id'=>'@I1@','champs'=>['profession'=>'potier']]]];
[$s,$r]=$auteur('modifier.php',$mutation);
verifie($s === 200 && $r['version'] === 2, 'modifier par opérations');
[$s,$rejeu]=$auteur('modifier.php',$mutation);
verifie($s===200&&$rejeu['version']===2&&$auteur('tree.php')[1]['version']===2,'le même envoi a un accusé identique sans seconde écriture');
$mutation['operations'][0]['champs']['profession']='autre';
verifie($auteur('modifier.php',$mutation)[0]===409,'une autre opération ne réutilise pas le même identifiant');
verifie($auteur('modifier.php', ['user' => $uid, 'version' => 1, 'operations' => []])[0] === 409, 'une version périmée est refusée');
verifie($auteur('modifier.php', ['user' => $uid + 1, 'version' => 2, 'operations' => []])[0] === 401, 'un autre compte ne peut pas écrire');
verifie((int) $pdo->query("SELECT COUNT(*) FROM tree_versions v JOIN trees t ON t.id = v.tree_id WHERE t.user_id = $uid")->fetchColumn() === 1, 'l’arbre d’avant est gardé');
$avantNotes=count($auteur('notes.php')[1]['notes']);
verifie($auteur('notes.php',['action'=>'creer','titre'=>'Invalide','personnes'=>['pas-un-identifiant']])[0]===422,'classement incorrect refuse la création de note');
verifie(count($auteur('notes.php')[1]['notes'])===$avantNotes,'pas de note orpheline après rejet');
$avantDocs=count($auteur('notes.php')[1]['notes']);
[$status,$doc]=$auteur('notes.php',['action'=>'creer','titre'=>'Lien dans les images','lien'=>'https://example.invalid/document','classement'=>'p:@I1@:images','personnes'=>['@I1@'],'description'=>'Description libre','texte'=>'Texte libre']);
verifie($status===201&&(int)$doc['note']['dossier']===3&&$doc['note']['contenu']==='https://example.invalid/document','lien réel en tant que document indépendant');
$docId=$doc['note']['id'];$classe=$auteur('classement.php')[1]['classement']['n'.$docId];
verifie($classe['description']==='Description libre'&&$classe['texte']==='Texte libre'&&$classe['dossier']==='p:@I1@:images','description, texte et dossier arbitraire persistants');
verifie($auteur('classement.php',['cle'=>'n'.$docId,'texte_html'=>'<b>Gras</b><i>Italique</i><a href="https://example.invalid/preuve">Lien</a><script>alert(1)</script><a href="javascript:alert(2)">Interdit</a>'])[0]===200,'mise en forme des documents enregistrée');
$riche=$auteur('classement.php')[1]['classement']['n'.$docId]['texte_html'];
verifie(str_contains($riche,'<b>Gras</b>')&&str_contains($riche,'<i>Italique</i>')&&str_contains($riche,'https://example.invalid/preuve')&&!str_contains($riche,'script')&&!str_contains($riche,'alert('),'HTML conservé et nettoyé sur le serveur');

verifie($auteur('notes.php',['action'=>'creer','titre'=>'Lien interdit','lien'=>'javascript:alert(1)'])[0]===422&&count($auteur('notes.php')[1]['notes'])===$avantDocs+1,'un lien dangereux ne crée aucune entrée');
verifie($ancien('notes.php?id='.$docId)[0]===404,'aucun accès aux documents privés d’un autre arbre');
$avantSuivi=count($auteur('suivi.php')[1]['suivi']);
verifie($auteur('suivi.php',['operations'=>[['action'=>'creer','genre'=>'tache','titre'=>'Une piste'],['action'=>'creer','genre'=>'invalide']]])[0]===422,'lot de tâches invalide refusé');
verifie(count($auteur('suivi.php')[1]['suivi'])===$avantSuivi,'aucune moitié de lot de suivi conservée');
$avantArbre=$auteur('tree.php')[1];
$ent=['action'=>'creer','versionArbre'=>$avantArbre['version'],'prenom'=>'Jeanne','nom'=>'TEST HORS ARBRE','lien'=>['personne'=>'@I1@','type'=>'voisin','date'=>'1866','certitude'=>'atteste']];
[$s,$r]=$auteur('entourage.php',$ent);$entId=$r['element']['id'];
verifie($s===200&&$r['element']['version']===1&&$r['element']['liens'][0]['personne']==='@I1@','créer un profil indépendant lié à une personne');
verifie($auteur('tree.php')[1]===$avantArbre,'entourage n’écrit pas dans le GEDCOM ni sa version');
verifie($ancien('entourage.php')[1]['entourage']===[],'entourage privé, aucune fuite de données entre comptes');
verifie($ancien('entourage.php',['action'=>'modifier','id'=>$entId,'version'=>1,'nom'=>'intrus'])[0]===404,'aucun droit d’écriture dans l’entourage d’autrui');
verifie($auteur('entourage.php',['action'=>'modifier','id'=>$entId,'version'=>0,'nom'=>'périmé'])[0]===409,'la version protège la fiche');
$staleEnt=$ent;$staleEnt['versionArbre']=0;
verifie($auteur('entourage.php',$staleEnt)[0]===409,'la version de l’arbre protège les nouvelles références');
$mal=$ent;$mal['lien']['personne']='@I999@';
verifie($auteur('entourage.php',$mal)[0]===422&&count($auteur('entourage.php')[1]['entourage'])===1,'refus d’une référence absente sans créer de profil');
[$s,$r]=$auteur('entourage.php',['action'=>'rattacher','id'=>$entId,'version'=>1,'versionArbre'=>$avantArbre['version'],'personne'=>'@I1@']);
verifie($s===200&&$r['element']['integration']['personne']==='@I1@'&&$auteur('tree.php')[1]===$avantArbre,'rapprocher une identité sans créer de parenté ni doublon');


[$s, $r] = $auteur('backups.php', ['motif' => 'essai']);
verifie($s === 201 && str_ends_with($r['nom'], '_essai.ged'), 'sauvegarder');
verifie($auteur('backups.php')[1]['sauvegardes'][0]['personnes'] === 1, 'la liste compte les personnes');
verifie($ancien('backups.php?f=' . $r['nom'])[0] === 404, 'une sauvegarde ne se lit pas d’un autre compte');

$pdo->exec('DELETE FROM assistants');               // une clé pour ce compte
$pdo->exec("INSERT INTO assistants (owner_id, login, password_hash, token_hash) VALUES ($uid, 'dot', 'x', SHA2('dot_essai', 256))");
$jeton = ['Authorization: Bearer dot_essai'];
$dotAuteur=navigateur($port,$jeton);
verifie(count($dotAuteur('dot.php?action=entourage')[1]['entourage'])===1,'Dot lit les profils hors arbre du compte autorisé');
verifie($dotAuteur('dot.php',['entourage'=>['action'=>'modifier','id'=>$entId,'version'=>2,'metier'=>'Cultivatrice']])[0]===200,'Dot complète une fiche d’entourage par son API sécurisée');
$op=[['op'=>'personne.creer','ref'=>'nouveau','champs'=>['prenom'=>'Test','nom'=>'Dot']]];
verifie($dotAuteur('dot.php',['operations'=>$op])[0]===428,'Dot doit fournir une version et une mutation');
[$s,$simulation]=$dotAuteur('dot.php',['operations'=>$op,'verifier'=>true]);
verifie($s===200&&!$simulation['enregistre']&&is_int($simulation['version']),'la simulation fournit une version sans enregistrer');
$mutationDot=['operations'=>$op,'version'=>$simulation['version'],'mutation'=>bin2hex(random_bytes(16))];
[$s,$premierDot]=$dotAuteur('dot.php',$mutationDot);
[$rejeuStatut,$rejeuDot]=$dotAuteur('dot.php',$mutationDot);
verifie($s===200&&$rejeuStatut===200&&$premierDot==$rejeuDot&&$dotAuteur('dot.php')[1]['version']===$simulation['version']+1,'Dot : une réponse perdue ne crée pas une seconde personne');
$stale=$mutationDot;$stale['mutation']=bin2hex(random_bytes(16));
verifie($dotAuteur('dot.php',$stale)[0]===409,'Dot : une version périmée est refusée');

[$s, $r] = deposer($port, 'dot.php', ['cible' => '@I1@', 'titre' => 'Scan'], $image, $jeton);
verifie($s === 201 && str_starts_with($r['chemin'], 'media/dot-'), 'Dot dépose un fichier sur une fiche');
verifie(deposer($port, 'dot.php', ['cible' => '@I1@'], 'texte', $jeton)[0] === 415, 'Dot : type refusé');
verifie((bool) glob("$prive/backups/$uid/*_avant-dot.ged"), 'une copie précède l’écriture de Dot');
verifie($auteur('media.php', ['supprimer' => 'media/a.png'])[0] === 200 && !in_array('media/a.png', $auteur('media.php?liste')[1]['chemins'], true), 'supprimer un fichier');

// ── Partage par lien : mot de passe, vivants protégés ──────────────────
$fiche = "0 HEAD\n0 @I1@ INDI\n1 NAME Julie /Secret/\n1 BIRT\n2 DATE 1990\n1 OBJE\n2 FILE media/julie.png\n0 @I2@ INDI\n1 NAME Paul /Ancien/\n1 BIRT\n2 DATE 1850\n1 OBJE\n2 FILE media/paul.png\n0 TRLR\n";
verifie($auteur('tree.php', ['user' => $uid, 'filename' => 'a.ged', 'gedcom' => $fiche, 'version' => $auteur('tree.php')[1]['version']])[0] === 200, 'l’arbre à partager');
foreach (['julie', 'paul', 'libre'] as $n) {
    deposer($port, 'media.php', ['path' => "media/$n.png"], $image, $session);
}
verifie($auteur('lien.php', ['action' => 'creer', 'mot' => 'court'])[0] === 422, 'un mot de passe de lien trop court est refusé');
$lien = $auteur('lien.php', ['action' => 'creer', 'mot' => 'secret-de-lien'])[1];
verifie(strlen($lien['lien']) === 32 && $lien['masquer'] === true, 'créer un lien ; les vivants sont protégés d’office');
$j = $lien['lien'];
$visiteur = navigateur($port);
verifie($visiteur("tree.php?lien=$j")[1]['gedcom'] === null, 'sans le mot de passe, rien');
verifie($visiteur('acces.php', ['lien' => $j, 'mot' => 'faux-mot'])[0] === 403, 'mauvais mot de passe');
verifie($visiteur('acces.php', ['lien' => $j, 'mot' => 'secret-de-lien'])[0] === 200, 'le bon ouvre');
$vu = $visiteur("tree.php?lien=$j")[1]['gedcom'];
verifie(str_contains($vu, 'Paul /Ancien/') && !str_contains($vu, 'Julie') && !str_contains($vu, '1990'), 'le visiteur voit les ancêtres, pas les vivants');
verifie($visiteur("media.php?lien=$j&liste")[1]['chemins'] === ['media/paul.png'], 'seuls les fichiers des ancêtres sont listés');
verifie($visiteur("media.php?lien=$j&p=media/julie.png")[0] === 404 && $visiteur("media.php?lien=$j&p=media/libre.png")[0] === 404, 'les autres fichiers sont bloqués');
verifie($visiteur('tree.php')[1]['gedcom'] === null && $visiteur('modifier.php', ['version' => 3, 'operations' => []])[0] === 401, 'le lien ne donne ni écriture ni autre arbre');
verifie(str_contains($ancien("tree.php?lien=$j")[1]['gedcom'] ?? '', 'Julie') === false, 'un autre compte n’y gagne rien sans le mot de passe');
$auteur('lien.php', ['action' => 'masquer', 'masquer' => false]);
verifie(str_contains($visiteur("tree.php?lien=$j")[1]['gedcom'], 'Julie'), 'le propriétaire peut lever la protection');
$auteur('lien.php', ['action' => 'creer', 'mot' => 'autre-secret']);
verifie($visiteur("tree.php?lien=$j")[1]['gedcom'] === null, 'un nouveau lien ferme l’ancien');
$auteur('lien.php', ['action' => 'supprimer']);
verifie($auteur('lien.php')[1]['lien'] === null, 'supprimer le lien');

// ── Titre, logo, mot de passe ──────────────────────────────────────────
$logo = 'data:image/png;base64,' . base64_encode($image);
[$s, $r] = $auteur('profil.php', ['action' => 'marque', 'titre' => 'Chez nous', 'logo' => $logo]);
verifie($s === 200 && $r['marque']['titre'] === 'Chez nous', 'chacun choisit son titre et son logo');
verifie($auteur('tree.php')[1]['marque']['logo'] === $logo && $ancien('tree.php')[1]['marque']['titre'] === '', 'ils ne débordent pas sur un autre compte');
verifie($auteur('profil.php', ['action' => 'marque', 'titre' => 'x', 'logo' => 'data:text/html;base64,PGI+'])[0] === 422, 'un logo qui n’est pas une image est refusé');
verifie($auteur('profil.php', ['action' => 'motdepasse', 'ancien' => 'faux', 'nouveau' => 'nouveau-mot-de-passe'])[0] === 403, 'il faut l’ancien mot de passe');

// ── Administration : tout effacer d’un membre ──────────────────────────
$adresse = $pdo->query("SELECT email FROM users WHERE id = $uid")->fetchColumn();
verifie($auteur('arbres-admin.php')[0] === 403, 'les arbres des autres sont réservés à l’administrateur');
$pdo->exec('DELETE FROM attempts');          // la limite par heure est atteinte par les essais
$creer('admin@exemple.fr');               // effacé plus haut pour un autre essai
verifie($admin('login.php', $connexion('admin@exemple.fr'))[0] === 200, 'l’administrateur revient');
$une = ['arbre' => ['nom' => 'Mon arbre', 'actif' => true], 'epure' => ['actif' => false]];
verifie($auteur('vues.php', ['vues' => $une])[0] === 403, 'seul l’administrateur règle les vues');
verifie($admin('vues.php', ['vues' => $une])[0] === 200, 'l’administrateur règle les vues');
$lues = $nouveau('vues.php')[1]['vues'];
verifie($lues['arbre']['nom'] === 'Mon arbre' && $lues['epure']['actif'] === false, 'les vues réglées valent pour les visiteurs');
$aucune = array_fill_keys(['epure', 'arbre', 'arbre3', 'temps', 'force', '3d', 'parente'], ['actif' => false]);
verifie($admin('vues.php', ['vues' => $aucune])[0] === 422, 'il reste au moins une vue');
$arbres = array_column($admin('arbres-admin.php')[1]['arbres'], null, 'id');
verifie($arbres[$uid]['arbre']['personnes'] === 2 && $arbres[$uid]['arbre']['fichiers'] > 0, 'le bilan compte personnes et fichiers');
[$s, $r] = $admin('comptes.php', ['id' => $uid, 'action' => 'motdepasse']);
verifie($s === 200 && strlen($r['motdepasse']) >= 12, 'un mot de passe neuf pour un membre');
verifie($admin('comptes.php', ['id' => $uid, 'action' => 'supprimer', 'confirmation' => 'autre@exemple.fr'])[0] === 422, 'sans la bonne adresse retapée, rien ne part');
$fichiers = $pdo->query("SELECT m.stored_name FROM media m JOIN trees t ON t.id = m.tree_id WHERE t.user_id = $uid")->fetchAll(PDO::FETCH_COLUMN);
verifie($admin('comptes.php', ['id' => $uid, 'action' => 'supprimer', 'confirmation' => $adresse])[0] === 200, 'supprimer un membre');
$reste = (int) $pdo->query("SELECT (SELECT COUNT(*) FROM users WHERE id = $uid) + (SELECT COUNT(*) FROM trees WHERE user_id = $uid)")->fetchColumn();
verifie($reste === 0 && !array_filter($fichiers, fn($f) => is_file("$prive/media/$f")) && !is_dir("$prive/backups/$uid"), 'il ne reste ni compte, ni arbre, ni fichier, ni sauvegarde');
verifie($auteur('me.php')[0] === 401, 'sa session tombe');

// ── Sauvegarde complète : emporter tout, remettre tout ─────────────────
// une session d'administrateur pour les envois binaires
$h = curl_init("http://127.0.0.1:$port/api/login.php");
curl_setopt_array($h, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HEADER => true,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'X-Requested-With: genea'],
    CURLOPT_POSTFIELDS => json_encode($connexion('admin@exemple.fr'))]);
preg_match_all('~^Set-Cookie: ([^;]+)~mi', (string) curl_exec($h), $m);
$entetes = ['Cookie: ' . end($m[1]), 'X-Requested-With: genea'];
$http = function (string $chemin, array $entetes, ?string $corps = null) use ($port): array {
    $h = curl_init("http://127.0.0.1:$port/api/$chemin");
    curl_setopt_array($h, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => $entetes]
        + ($corps === null ? [] : [CURLOPT_POSTFIELDS => $corps]));
    $r = (string) curl_exec($h);
    return [curl_getinfo($h, CURLINFO_RESPONSE_CODE), $r];
};
$compter = fn() => $pdo->query('SELECT (SELECT COUNT(*) FROM users), (SELECT COUNT(*) FROM trees),
    (SELECT COUNT(*) FROM media), (SELECT COUNT(*) FROM tree_versions), (SELECT SUM(CRC32(gedcom)) FROM trees)')->fetch(PDO::FETCH_NUM);
$chef = (int) $pdo->query("SELECT id FROM users WHERE email = 'admin@exemple.fr'")->fetchColumn();
$admin('tree.php', ['user' => $chef, 'filename' => 'chef.ged', 'gedcom' => "0 HEAD\n0 @I1@ INDI\n1 NAME Zoé /Éà/\n0 TRLR\n", 'version' => 0]);

$avantPromotion=$admin('tree.php')[1];
verifie($admin('entourage.php',['action'=>'creer','prenom'=>'Date invalide','naissance'=>'31/02/1838'])[0]===422,'date civile impossible refusée dans l’entourage');
verifie($admin('entourage.php',['action'=>'creer','prenom'=>'Dates inversées','naissance'=>'1860','deces'=>'1850'])[0]===422,'chronologie naissance et décès inversée refusée');
[$s,$profil]=$admin('entourage.php',['action'=>'creer','prenom'=>'Promotion','nom'=>'FICTIVE','sexe'=>'F','naissance'=>'entre 1838 et 1840','certitudeNaissance'=>'probable','certitudeIdentite'=>'probable','lieuNaissance'=>'Commune fictive','notes'=>'Conserver ces recherches']);
verifie($s===200&&$profil['element']['liens']===[]&&$admin('tree.php')[1]===$avantPromotion,'profil autonome hors arbre sans lien initial ni écriture GEDCOM');
$pid=$profil['element']['id'];$pv=$profil['element']['version'];$av=$avantPromotion['version'];
verifie($admin('entourage.php',['action'=>'integrer','id'=>$pid,'version'=>$pv,'versionArbre'=>$av+1])[0]===409,'promotion protégée contre une version d’arbre périmée');
verifie($admin('entourage.php',['action'=>'integrer','id'=>$pid,'version'=>0,'versionArbre'=>$av])[0]===409,'promotion protégée contre une version de fiche périmée');
[$s,$promotion]=$admin('entourage.php',['action'=>'integrer','id'=>$pid,'version'=>$pv,'versionArbre'=>$av]);
$integre=$promotion['element']['integration']['personne']??null;$apresPromotion=$admin('tree.php')[1];
verifie($s===200&&$integre&&$promotion['element']['notes']==='Conserver ces recherches'&&str_contains($apresPromotion['gedcom'],"0 $integre INDI")&&str_contains($apresPromotion['gedcom'],'2 DATE BET 1838 AND 1840')&&!preg_match('~^0 @[^@]+@ FAM$~m',$apresPromotion['gedcom']),'promotion atomique : une personne, dates et notes conservées, aucune famille ajoutée');
verifie($admin('entourage.php',['action'=>'integrer','id'=>$pid,'version'=>$promotion['element']['version'],'versionArbre'=>$apresPromotion['version']])[0]===409&&$admin('tree.php')[1]===$apresPromotion,'promotion répétée refusée sans doublon');
$cat=['user'=>$chef,'version'=>$apresPromotion['version'],'operations'=>[['op'=>'personne.categorie','id'=>$integre,'categorie'=>'entourage']]];
[$s,$changement]=$admin('modifier.php',$cat);$hors=$admin('tree.php')[1];
verifie($s===200&&str_replace("1 _JIGO_ENTOURAGE Y\n",'',$hors['gedcom'])===$apresPromotion['gedcom'],'classification API conserve la fiche INDI complète');
verifie($admin('modifier.php',$cat)[0]===409,'classification concurrente avec version périmée refusée');
verifie($admin('settings.php',['reglages'=>['moi'=>$integre]])[0]===422,'la référence familiale ne peut pas être un proche hors arbre');
verifie($admin('modifier.php',['user'=>$chef,'version'=>$hors['version'],'operations'=>[['op'=>'famille.creer','mari'=>'@I1@','enfants'=>[$integre]]]])[0]===422&&$admin('tree.php')[1]===$hors,'la filiation d’une personne hors arbre est refusée sans écriture partielle');
verifie($admin('entourage.php')[1]['entourage'][0]['integration']['personne']===$integre,'dossier de recherche rattaché reste associé après reclassement');
$retour=$cat;$retour['version']=$hors['version'];$retour['operations'][0]['categorie']='famille';
verifie($admin('modifier.php',$retour)[0]===200&&$admin('tree.php')[1]['gedcom']===$apresPromotion['gedcom'],'retour exact à la fiche familiale initiale sans doublon');
$cat['version']=$admin('tree.php')[1]['version'];verifie($admin('modifier.php',$cat)[0]===200,'conserver une fiche classée pour le test de sauvegarde intégrale');
$ancienProfil=['prenom'=>'Ancienne date','nom'=>'FICTIVE','naissance'=>'avant la foire','deces'=>'','metier'=>'','situation'=>'','domiciles'=>'','notes'=>'','liens'=>[],'archive'=>false,'integration'=>null];
$pdo->prepare('INSERT INTO entourage(user_id,fiche) VALUES (?,?)')->execute([$chef,json_encode($ancienProfil)]);
$legacyId=(int)$pdo->lastInsertId();
[$s,$legacy]=$admin('entourage.php',['action'=>'modifier','id'=>$legacyId,'version'=>1,'naissance'=>'avant la foire','notes'=>'Libellé conservé']);
verifie($s===200&&$legacy['element']['naissance']==='avant la foire','date historique libre inchangée conservée');
verifie($admin('entourage.php',['action'=>'modifier','id'=>$legacyId,'version'=>2,'naissance'=>'n’importe quoi'])[0]===422,'nouvelle date arbitraire refusée');
// Une seule fiche individuelle pour les anciens profils et les nouvelles relations.
$avantLot=$admin('tree.php')[1];
[$s,$profilLot]=$admin('entourage.php',['action'=>'creer','prenom'=>'Voisin','nom'=>'FICTIF','domiciles'=>"Hameau A\nHameau B",'notes'=>'Recherche du voisin']);
$lot=[['id'=>$legacyId,'version'=>2],['id'=>$profilLot['element']['id'],'version'=>$profilLot['element']['version']]];
$demandeLot=['action'=>'materialiser.tous','profils'=>$lot,'versionArbre'=>$avantLot['version']];
verifie($admin('entourage.php',['versionArbre'=>$avantLot['version']+1]+$demandeLot)[0]===409,'lot protégé contre une version d’arbre périmée');
[$s,$migre]=$admin('entourage.php',$demandeLot);$apresLot=$admin('tree.php')[1];
$idsLot=array_column(array_column($migre['element']['profils']??[],'integration'),'personne');
verifie($s===200&&count($idsLot)===2&&$apresLot['version']===$avantLot['version']+1&&substr_count($apresLot['gedcom'],'1 _JIGO_ENTOURAGE Y')===substr_count($avantLot['gedcom'],'1 _JIGO_ENTOURAGE Y')+2,'conversion atomique de deux profils hors arbre, une seule nouvelle version');
$famRecords=fn($g)=>array_values(array_filter(preg_split('/(?=^0 )/m',$g),fn($r)=>preg_match('/^0 @[^@]+@ FAM\b/',$r)));
verifie($famRecords($apresLot['gedcom'])===$famRecords($avantLot['gedcom'])&&$migre['element']['profils'][0]['naissance']==='avant la foire'&&$migre['element']['profils'][1]['notes']==='Recherche du voisin','aucune filiation ou date inventée, anciennes observations conservées');
verifie(str_contains($apresLot['gedcom'],'1 _DOMICILE Hameau A · Hameau B')&&str_contains($apresLot['gedcom'],"2 CONT Hameau B")&&$migre['element']['profils'][1]['domiciles']==="Hameau A\nHameau B",'domiciles historiques multilignes importés sans tronquer le dossier');
verifie($admin('entourage.php',['versionArbre'=>$apresLot['version']]+$demandeLot)[0]===409&&$admin('tree.php')[1]===$apresLot,'migration répétée refusée sans doublon');
$liensDemande=['action'=>'lier.personnes','sujet'=>$idsLot[0],'personnes'=>['@I1@',$idsLot[1]],'lien'=>['type'=>'voisin','certitude'=>'probable','date'=>'1861'],'versionArbre'=>$apresLot['version']];
[$s,$liensCrees]=$admin('entourage.php',$liensDemande);verifie($s===200&&array_column($liensCrees['element']['liens'],'personne')===['@I1@',$idsLot[1]]&&$admin('tree.php')[1]===$apresLot,'une personne hors arbre liée à deux fiches, GEDCOM inchangé');
verifie($admin('entourage.php',['personnes'=>['@I1@',$idsLot[0]]]+$liensDemande)[0]===422&&count($admin('entourage.php',$liensDemande)[1]['element']['liens'])===2,'auto-lien refusé et répétition sans doublon');
verifie($admin('entourage.php',['personnes'=>['@I1@','@I999999@']]+$liensDemande)[0]===422,'lot de liens avec identifiant absent refusé');
[$s,$creeCan]=$admin('entourage.php',['action'=>'creer','materialiser'=>true,'prenom'=>'Canonique','nom'=>'FICTIVE','versionArbre'=>$apresLot['version'],'lien'=>['personne'=>'@I1@','type'=>'temoin','certitude'=>'atteste']]);
$can=$creeCan['element']['integration']['personne']??null;$apresCan=$admin('tree.php')[1];
verifie($s===200&&$can&&str_contains($apresCan['gedcom'],"0 $can INDI")&&substr_count($apresCan['gedcom'],'1 _JIGO_ENTOURAGE Y')===substr_count($apresLot['gedcom'],'1 _JIGO_ENTOURAGE Y')+1&&$famRecords($apresCan['gedcom'])===$famRecords($apresLot['gedcom']),'nouvelle personne de recherche créée directement hors arbre avec son lien');
// Multi-arbres : aucune écriture dans la portée historique, droits inter-comptes.
$primaire=$admin('tree.php')[1];
[$s,$creation]=$admin('espaces.php',['action'=>'creer','nom'=>'Arbre test indépendant']);
$second=$creation['espace']['id']??0;
verifie($s===201&&$second!==$chef&&$second>0,'un second arbre sous le même compte');
$select='?arbre='.$second;
verifie($admin('me.php'.$select)[1]['id']===$chef&&$admin('me.php'.$select)[1]['espace']['id']===$second,'identité du compte distincte de celle de l’arbre');
$vide=$admin('tree.php'.$select)[1];
verifie($vide['user']===$second&&!str_contains($vide['gedcom'],'@I1@')&&$admin('tree.php')[1]===$primaire,'arbre vide et arbre historique inchangé');
verifie($admin('notes.php'.$select)[1]['notes']===[]&&$admin('entourage.php'.$select)[1]['entourage']===[]&&$admin('suivi.php'.$select)[1]['suivi']===[],'notes, entourage et suivi isolés');
verifie($ancien('tree.php'.$select)[0]===403&&$ancien('media.php'.$select.'&liste=1')[0]===403,'aucun accès à un arbre privé même avec son identifiant');
verifie($admin('espaces.php'.$select,['action'=>'inviter','email'=>'ancien@exemple.fr','role'=>'reader'])[0]===200,'partager en lecture seule');
verifie($ancien('tree.php'.$select)[0]===200&&$ancien('notes.php'.$select,['action'=>'creer','titre'=>'Interdit'])[0]===403,'lecteur autorisé à lire et jamais à écrire');
verifie($ancien('espaces.php'.$select,['action'=>'renommer','nom'=>'Intrusion'])[0]===403,'le lecteur ne peut pas renommer');
verifie($admin('espaces.php'.$select,['action'=>'inviter','email'=>'ancien@exemple.fr','role'=>'editor'])[0]===200,'autoriser une modification');
verifie($ancien('modifier.php'.$select,['user'=>$second,'version'=>$vide['version'],'operations'=>[['op'=>'personne.creer','ref'=>'nouveau','champs'=>['prenom'=>'Second','nom'=>'Test']]]])[0]===200 && $admin('tree.php')[1]===$primaire,'édition limitée à la portée sélectionnée');
$ancienId=$ancien('me.php')[1]['id'];
verifie($admin('espaces.php'.$select,['action'=>'retirer','membre'=>$ancienId])[0]===200&&$ancien('tree.php'.$select)[0]===403,'le retrait enlève immédiatement les droits');
verifie(!in_array($second,array_column($admin('comptes.php')[1]['comptes'],'id'),true),'un espace interne ne figure pas dans les comptes');
verifie(navigateur($port)('tree.php'.$select)[1]['gedcom']===null,'un lien privé sans session affiche la connexion, jamais l’arbre principal');
verifie(deposer($port,'media.php'.$select,['path'=>'media/deuxieme.png'],$image,$entetes)[0]===201,'média dans le second arbre');
verifie(!in_array('media/deuxieme.png',$admin('media.php?liste')[1]['chemins'],true)&&$admin('media.php'.$select.'&p=media/deuxieme.png')[0]===200,'média inaccessible depuis le premier arbre');
verifie($ancien('media.php'.$select.'&p=media/deuxieme.png')[0]===403,'URL directe refusée au compte non autorisé');
$cleMulti=$admin('dot-admin.php',['action'=>'generer'])[1]['secrets']['cle'];
$dotMulti=navigateur($port,['Authorization: Bearer '.$cleMulti]);
verifie($dotMulti('dot.php?action=version')[1]['version']===$primaire['version'],'ancienne API Dot reste sur le premier arbre');
verifie($dotMulti('dot.php?action=version&arbre='.$second)[1]['personnes']===1,'Dot peut sélectionner explicitement le second arbre');
verifie(in_array($second,array_column($dotMulti('dot.php?action=espaces')[1]['espaces'],'id'),true),'Dot liste les arbres possédés');
verifie($dotMulti('dot.php?action=version&arbre='.$ancienId)[0]===403,'Dot ne lit pas un arbre d’un autre propriétaire');

// ZIP portable : données synthétiques dans un seul espace, jamais les autres comptes.
$sourceScope=$admin('espaces.php',['action'=>'creer','nom'=>'Archive source'])[1]['espace']['id'];
$srcQuery='?arbre='.$sourceScope;
$gedPortable="0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n1 _JIGO_ID_RETIRE I99\n0 @I1@ INDI\n1 NAME TEST /Archive/\n1 OBJE @O1@\n1 SOUR @S1@\n0 @O1@ OBJE\n1 FILE media/acte.png\n0 @S1@ SOUR\n1 TITL Registre fictif\n0 TRLR\n";
$treeSrc=$admin('tree.php'.$srcQuery)[1];
verifie($admin('tree.php'.$srcQuery,['user'=>$sourceScope,'version'=>$treeSrc['version'],'filename'=>'portable.ged','gedcom'=>$gedPortable,'mode'=>'remplacer'])[0]===200,'arbre portable fictif avec source et image');
verifie(deposer($port,'media.php'.$srcQuery,['path'=>'media/acte.png'],$image,$entetes)[0]===201&&deposer($port,'media.php'.$srcQuery,['path'=>'media/note-image.png'],$image,$entetes)[0]===201,'deux pièces dans le seul arbre source');
$admin('settings.php'.$srcQuery,['reglages'=>['moi'=>'@I1@','visibilite'=>'public']]);
$insNote=$pdo->prepare('INSERT INTO notes(user_id,parent_id,dossier,titre,contenu,avant,version,updated_at) VALUES (?,?,?,?,?,?,?,?)');
$insNote->execute([$sourceScope,null,1,'Dossier portable','',null,2,'2026-01-01 10:00:00']);$dossierOrig=(int)$pdo->lastInsertId();
$htmlPortable='<p>Observation <img src="https://ancien.example.invalid/app/api/media.php?p=media%2Fnote-image.png&amp;arbre=999&amp;compte=999" alt="Scan"> <a href="https://example.invalid/preuve">Preuve</a></p>';
$insNote->execute([$sourceScope,$dossierOrig,0,'Note portable',$htmlPortable,'<p>Ancienne observation</p>',4,'2026-01-02 10:00:00']);$noteOrig=(int)$pdo->lastInsertId();
$insNote->execute([$sourceScope,$dossierOrig,2,'Pièce portable','media/note-image.png',null,1,'2026-01-03 10:00:00']);$pieceOrig=(int)$pdo->lastInsertId();
$insNote->execute([$sourceScope,$dossierOrig,3,'Lien portable','https://example.invalid/document',null,1,'2026-01-04 10:00:00']);$lienOrig=(int)$pdo->lastInsertId();
$pdo->prepare('INSERT INTO classement(user_id,cle,dossier,personnes,description,texte,texte_html) VALUES (?,?,?,?,?,?,?)')->execute([$sourceScope,'n'.$noteOrig,'note-'.$dossierOrig,'["@I1@"]','Description originale','Texte original','<b>Gras</b>']);
$pdo->prepare('INSERT INTO classement(user_id,cle,dossier,personnes) VALUES (?,?,?,?)')->execute([$sourceScope,'o@O1@','p:@I1@:actes','["@I1@"]']);
$suiviPortable=$pdo->prepare('INSERT INTO suivi(user_id,genre,parent_id,titre,details,statut,personne,echeance) VALUES (?,?,?,?,?,?,?,?)');
$suiviPortable->execute([$sourceScope,'dossier',null,'Recherche portable','Détails','en_cours','@I1@',null]);$suiviOrig=(int)$pdo->lastInsertId();
$suiviPortable->execute([$sourceScope,'piste',$suiviOrig,'Piste portable','Observation','a_faire','@I1@','2027-01-02']);
$suiviPortable->execute([$sourceScope,'tache',$suiviOrig,'Tâche personne supprimée','Provenance conservée','fait','@I99@',null]);
$suiviPortable->execute([$sourceScope,'dossier',null,'Enquête ancienne','Historique','ignore',null,null]);$enqueteAncienne=(int)$pdo->lastInsertId();
$classPortable=$pdo->prepare('INSERT INTO classement(user_id,cle,dossier,personnes,texte_html) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE dossier=VALUES(dossier),personnes=VALUES(personnes),texte_html=VALUES(texte_html)');
$classPortable->execute([$sourceScope,'o@O1@','enquete-'.$suiviOrig,'["@I1@"]','<a href="/app/api/media.php?p=media%2Facte.png&amp;arbre=999">Original</a>']);
$classPortable->execute([$sourceScope,'n'.$pieceOrig,'enquete-'.$enqueteAncienne,'["@I1@"]',null]);
$classPortable->execute([$sourceScope,'n'.$noteOrig,'note-'.$dossierOrig,'["@I1@","@I99@"]','<b>Gras</b>']);
$pdo->prepare('INSERT INTO classement(user_id,cle,dossier,personnes) VALUES (?,?,?,?)')->execute([$sourceScope,'n'.$lienOrig,'p:@I99@:images','["@I99@"]']);
$classPortable->execute([$sourceScope,'s@S1@','enquete-999998','["@I1@"]',null]);

$ficheEnt=$pdo->prepare('INSERT INTO entourage(user_id,fiche,version) VALUES (?,?,?)');
$ficheEnt->execute([$sourceScope,json_encode(['prenom'=>'Proche test','nom'=>'Fictif','liens'=>[],'archive'=>false]),2]);$procheOrig=(int)$pdo->lastInsertId();
$ficheEnt->execute([$sourceScope,json_encode(['prenom'=>'Témoin','nom'=>'Fictif','liens'=>[['proche'=>$procheOrig,'dossier'=>$suiviOrig,'source'=>'@S1@','media'=>'@O1@','personne'=>null,'type'=>'temoin','certitude'=>'probable']],'archive'=>false]),3]);
$pdo->prepare('UPDATE trees SET share_token=?,share_password=? WHERE user_id=?')->execute([str_repeat('f',32),password_hash('secret-archive-test',PASSWORD_DEFAULT),$sourceScope]);
$admin('espaces.php'.$srcQuery,['action'=>'inviter','email'=>'ancien@exemple.fr','role'=>'editor']);
verifie($ancien('archive-arbre-complete.php'.$srcQuery)[0]===403,'membre éditeur ne peut exporter un arbre entier');
[$status,$archivePortable]=$http('archive-arbre-complete.php'.$srcQuery,$entetes);
verifie($status===200&&str_starts_with($archivePortable,'PK'),'ZIP portable téléchargeable par propriétaire');
$zipPortable=tempnam(sys_get_temp_dir(),'jigo-portable');file_put_contents($zipPortable,$archivePortable);$zp=new ZipArchive();$zp->open($zipPortable);
$manifestPortable=json_decode($zp->getFromName('manifeste.json'),true);verifie($manifestPortable['application']==='JigoGen-arbre'&&$zp->locateName('tables/users.jsonl')===false&&$zp->locateName('tables/tree_members.jsonl')===false&&!str_contains($zp->getFromName('arbre.json'),'secret-archive-test'),'pas de compte, ACL ni secret dans le ZIP');
$zp->close();
$ancienArbres=$compter();$physAvant=count(glob("$prive/media/*")?:[]);
$z=new ZipArchive();$z->open($zipPortable);$z->addFromString('arbre.ged',$gedPortable."\n");$z->close();
verifie(deposer($port,'archive-arbre-complete.php'.$srcQuery,['name'=>'Corrompu'],file_get_contents($zipPortable),$entetes)[0]===422&&$compter()===$ancienArbres,'empreinte invalide refuse la restauration sans état partiel');
// Une référence de classement falsifiée, avec empreinte recalculée : échec après création des lignes, rollback.
file_put_contents($zipPortable,$archivePortable);$z=new ZipArchive();$z->open($zipPortable);$ligne=json_decode(explode("\n",$z->getFromName('tables/classement.jsonl'))[0],true);$ligne['dossier']='note-999999';$bad=json_encode($ligne)."\n";$z->addFromString('tables/classement.jsonl',$bad);$manifestPortable['sha256']['tables/classement.jsonl']=hash('sha256',$bad);$z->addFromString('manifeste.json',json_encode($manifestPortable));$z->close();
verifie(deposer($port,'archive-arbre-complete.php'.$srcQuery,['name'=>'Référence invalide'],file_get_contents($zipPortable),$entetes)[0]===422&&$compter()===$ancienArbres&&count(glob("$prive/media/*")?:[])===$physAvant,'référence invalide annule nouvel arbre et fichiers');unlink($zipPortable);
$uploadPortable=bin2hex(random_bytes(16));$taillePortable=strlen($archivePortable);$urlPortable='archive-arbre-complete.php'.$srcQuery.'&upload='.$uploadPortable.'&total='.$taillePortable.'&partie=';
$rawHeaders=[...$entetes,'Content-Type: application/octet-stream'];$jsonHeaders=[...$entetes,'Content-Type: application/json'];
verifie($http($urlPortable.'0',$rawHeaders,substr($archivePortable,0,100))[0]===200&&$http($urlPortable.'1',$rawHeaders,substr($archivePortable,100))[0]===200,'import portable par morceaux');
$payloadPortable=json_encode(['upload'=>$uploadPortable,'total'=>$taillePortable,'name'=>'Copie portable']);
[$status,$rPortable]=$http('archive-arbre-complete.php'.$srcQuery,$jsonHeaders,$payloadPortable);$copiePortable=json_decode($rPortable,true);$copieScope=$copiePortable['espace']['id']??0;
verifie($status===201&&$copieScope!==$sourceScope&&$copieScope>0&&$copiePortable['bilan']['medias']===2,'restauration dans un nouvel arbre');
verifie($http('archive-arbre-complete.php'.$srcQuery,$jsonHeaders,$payloadPortable)[1]===$rPortable,'réponse finale perdue : reçu d’import idempotent');
$copieQuery='?arbre='.$copieScope;$notesCopie=$admin('notes.php'.$copieQuery.'&tout=1')[1]['notes'];$notesParTitre=array_column($notesCopie,null,'titre');
$copieNote=$notesParTitre['Note portable'];$copieDossier=$notesParTitre['Dossier portable'];
verifie($copieNote['id']!==$noteOrig&&$copieDossier['id']!==$dossierOrig&&$copieNote['parent_id']===$copieDossier['id']&&str_contains($copieNote['contenu'],'api/media.php?p=media%2Fnote-image.png'),'IDs de notes et dossiers remappés et image intégrée conservée');
$classeCopie=$admin('classement.php'.$copieQuery)[1]['classement']['n'.$copieNote['id']];verifie($classeCopie['dossier']==='note-'.$copieDossier['id']&&$classeCopie['description']==='Description originale'&&$classeCopie['texte_html']==='<b>Gras</b>','classement, description et texte formaté conservés');
$suiviCopie=array_column($admin('suivi.php'.$copieQuery)[1]['suivi'],null,'titre');$entCopie=array_column($admin('entourage.php'.$copieQuery)[1]['entourage'],null,'prenom');
verifie($suiviCopie['Recherche portable']['id']!==$suiviOrig&&$suiviCopie['Piste portable']['parent_id']===$suiviCopie['Recherche portable']['id']&&$entCopie['Témoin']['liens'][0]['proche']===$entCopie['Proche test']['id']&&$entCopie['Témoin']['liens'][0]['dossier']===$suiviCopie['Recherche portable']['id'],'pistes, dossiers et liens d’entourage remappés');
$classementsCopie=$admin('classement.php'.$copieQuery)[1]['classement'];$pieceCopie=$notesParTitre['Pièce portable']['id'];
$enqueteCopie=(int)substr($classementsCopie['s@S1@']['dossier'],8);
verifie($classementsCopie['o@O1@']['dossier']==='enquete-'.$suiviCopie['Recherche portable']['id']&&str_contains($classementsCopie['o@O1@']['texte_html'],'api/media.php?p=media%2Facte.png')&&!str_contains($classementsCopie['o@O1@']['texte_html'],'arbre=999'),'enquête remappée et lien local débarrassé de l’ancien arbre');
verifie($classementsCopie['n'.$pieceCopie]['dossier']==='enquete-'.$suiviCopie['Enquête ancienne']['id']&&$suiviCopie['Enquête ancienne']['id']!==$enqueteAncienne&&$suiviCopie['Enquête ancienne']['statut']==='ignore','enquête archivée remappée');
verifie($enqueteCopie!==999998&&(int)$pdo->query("SELECT COUNT(*) FROM suivi WHERE id=$enqueteCopie AND user_id=$copieScope AND genre='dossier' AND statut='ignore'")->fetchColumn()===1,'enquête supprimée garde un emplacement unique dans la copie');
verifie($copiePortable['bilan']['references_retirees']>=4&&count($copiePortable['avertissements'])===1&&$classementsCopie['n'.$copieNote['id']]['personnes']===['@I1@','@I99@']&&$classementsCopie['n'.$notesParTitre['Lien portable']['id']]['dossier']==='p:@I99@:images'&&$suiviCopie['Tâche personne supprimée']['personne']==='@I99@','références historiques réservées conservées avec avertissement, sans rattachement à une autre personne');

verifie($http('media.php'.$copieQuery.'&p=media/acte.png',$entetes)[1]===$image&&$http('media.php'.$copieQuery.'&p=media/note-image.png',$entetes)[1]===$image,'les deux originaux réimportés octet pour octet');
verifie($admin('tree.php'.$copieQuery)[1]['gedcom']===$gedPortable&&$admin('settings.php'.$copieQuery)[1]['reglages']===['moi'=>'@I1@','visibilite'=>'prive']&&$ancien('tree.php'.$copieQuery)[0]===403,'GEDCOM à l’identique, centre conservé, copie privée sans membre');
verifie($admin('tree.php'.$srcQuery)[1]['gedcom']===$gedPortable&&$admin('notes.php'.$srcQuery.'&tout=1')[1]['notes'][0]['id']!==null,'arbre source intact');

verifie(deposer($port, 'media.php', ['path' => 'media/garde.png'], $image, $entetes)[0] === 201, 'une photo à emporter');
verifie($ancien('sauvegarde-complete.php')[0] === 403, 'la sauvegarde complète est réservée à l’administrateur');
[$s, $zip] = $http('sauvegarde-complete.php', $entetes);
verifie($s === 200 && str_starts_with($zip, 'PK'), 'tout le site en un fichier');
$entAvant=$pdo->query('SELECT * FROM entourage ORDER BY id')->fetchAll(PDO::FETCH_ASSOC);
$avant = $compter();
$faux=tempnam(sys_get_temp_dir(),'genea-test-zip-');file_put_contents($faux,$zip);
$z=new ZipArchive();$z->open($faux);$z->deleteName('tables/notes.jsonl');$z->close();
$incomplet=file_get_contents($faux);unlink($faux);$badId=bin2hex(random_bytes(16));
$bin=[...$entetes,'Content-Type: application/octet-stream'];$js=[...$entetes,'Content-Type: application/json'];
verifie($http('sauvegarde-complete.php?upload='.$badId.'&total='.strlen($incomplet).'&partie=0',$bin,$incomplet)[0]===200,'transfert d’une archive incomplète');
verifie($http('sauvegarde-complete.php',$js,json_encode(['confirmation'=>'RESTAURER','upload'=>$badId,'total'=>strlen($incomplet)]))[0]===422&&$compter()==$avant,'archive incomplète refusée sans toucher aux données');

$photo = $pdo->query('SELECT stored_name FROM media LIMIT 1')->fetchColumn();
$pdo->exec("DELETE FROM users WHERE id <> $chef");
$pdo->exec('DELETE FROM media');
unlink("$prive/media/$photo");
$binaire = [...$entetes, 'Content-Type: application/octet-stream'];
$upload=bin2hex(random_bytes(16));$taille=strlen($zip);
$url='sauvegarde-complete.php?upload='.$upload.'&total='.$taille.'&partie=';
verifie($http($url.'1',$binaire,substr($zip,100))[0]===409,'morceau hors ordre refusé');
verifie($http($url.'0',$binaire,substr($zip,0,100))[0]===200&&$http($url.'0',$binaire,substr($zip,0,100))[0]===200
    && $http($url.'1',$binaire,substr($zip,100))[0]===200,'envoi par morceaux et reprise identique');
$json = [...$entetes, 'Content-Type: application/json'];
verifie($http('sauvegarde-complete.php', $json, '{"confirmation":"oui"}')[0] === 422, 'sans confirmation, rien ne change');
[$s, $r] = $http('sauvegarde-complete.php', $json, json_encode(['confirmation'=>'RESTAURER','upload'=>$upload,'total'=>$taille]));
verifie($s === 200 && $compter() == $avant && is_file("$prive/media/$photo"), 'tout revient à l’identique');
verifie($admin('me.php')[0]===401,'toutes les sessions doivent se reconnecter après restauration');
verifie($pdo->query('SELECT * FROM entourage ORDER BY id')->fetchAll(PDO::FETCH_ASSOC)===$entAvant,'les fiches de recherche survivent à la sauvegarde complète');

echo "$total vérifications réussies\n";

if (getenv('JIGO_TEST_REEL') === '1') {
    // La restauration ci-dessus ferme les sessions ; une nouvelle connexion est attendue.
    $pdo->exec('DELETE FROM attempts');
    $env = ['JIGO_TEST_URL'=>"http://127.0.0.1:$port", 'JIGO_BROWSER'=>'chromium'] + getenv();
    $proc = proc_open(['node', __DIR__.'/v4-reelle.cjs'], [1=>STDOUT, 2=>STDERR], $pipes, __DIR__.'/..', $env);
    if (!is_resource($proc) || proc_close($proc) !== 0) exit(1);
}
