<?php
declare(strict_types=1);
require_once __DIR__ . '/dot_lib.php';
require_once __DIR__ . '/notes_lib.php';
require_once __DIR__ . '/suivi_lib.php';
require_once __DIR__ . '/entourage_lib.php';
require_once __DIR__ . '/sauvegardes.php';
require_once __DIR__ . '/fichiers.php';

// La sauvegarde complète du site : un .zip avec toutes les tables (une ligne
// JSON par enregistrement) et tous les fichiers privés, sauf config.php (les
// accès à la base sont propres à chaque hébergeur).

/** Dans l'ordre d'écriture : les parents avant les enfants. */
const TABLES = ['users', 'tree_spaces', 'tree_members', 'trees', 'tree_versions', 'media', 'notes', 'classement', 'suivi', 'entourage', 'assistants', 'dot_journal'];
const FORMAT = 4;
const MAX_ARCHIVE = 10 * 1024 * 1024 * 1024; // limites cumulées, y compris les fichiers décompressés
const MAX_ENTREES = 100000;
const NOM_MEDIA = '~^media/([a-f0-9]{32})$~';
const NOM_COPIE = '~^backups/(\d+)/([^/]+)$~';

function toutesLesTables(): void
{
    db();                                   // migrations
    dotTables();
    notesTable();
    suiviTable();
    entourageTable();
}

/** Écrit l'archive dans `$zip` (chemin d'un fichier à créer). */
function archiver(string $zip, bool $tolereFichierAbsent = false): void
{
    toutesLesTables();
    $z = new ZipArchive();
    if ($z->open($zip, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
        throw new RuntimeException("impossible de créer $zip");
    }
    $temporaires = $empreintes = [];
    $ajouter = function(string $fichier,string $nom) use ($z,&$empreintes): void {
        $hash = hash_file('sha256',$fichier);
        if (!$hash || !$z->addFile($fichier,$nom)) throw new RuntimeException('fichier de sauvegarde illisible');
        $empreintes[$nom] = $hash;
    };
    try {
        // Le verrou exclusif du socle HTTP empêche tout changement pendant l'export.
        foreach (TABLES as $table) {
            $temporaires[] = $fichier = "$zip.$table";
            $sortie = fopen($fichier, 'w');
            if (!$sortie) throw new RuntimeException('fichier temporaire inaccessible');
            try {
                foreach (db()->query("SELECT * FROM $table") as $ligne) {
                    $json = json_encode($ligne, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR) . "\n";
                    if (fwrite($sortie,$json)!==strlen($json)) throw new RuntimeException('écriture partielle de sauvegarde');
                }
            } finally { fclose($sortie); }
            $ajouter($fichier,"tables/$table.jsonl");
        }
        foreach (db()->query('SELECT stored_name FROM media') as $m) {
            $chemin = mediaDir() . '/' . $m['stored_name'];
            if (!is_file($chemin)) {
                if (!$tolereFichierAbsent) throw new RuntimeException('document manquant : export incomplet refusé');
                continue;
            }
            $ajouter($chemin,'media/' . $m['stored_name']);
            $z->setCompressionName('media/' . $m['stored_name'], ZipArchive::CM_STORE);
        }
        foreach (glob(privateDir() . '/backups/*/*.ged') ?: [] as $copie) {
            $ajouter($copie,'backups/' . basename(dirname($copie)) . '/' . basename($copie));
        }
        $code=accessCode();
        if (!$z->addFromString('access_code.txt',$code)) throw new RuntimeException('code d’accès non sauvegardé');
        $empreintes['access_code.txt']=hash('sha256',$code);
        if (is_file(privateDir() . '/vues.json')) $ajouter(privateDir() . '/vues.json','vues.json');
        if (!$z->addFromString('manifeste.json',json_encode(['application'=>'genea','format'=>FORMAT,'date'=>date('c'),
            'admin'=>strtolower((string)(config()['admin_email']??'')), 'sha256'=>$empreintes], JSON_THROW_ON_ERROR))) throw new RuntimeException('manifeste non sauvegardé');
        if (!$z->close()) throw new RuntimeException('écriture de l’archive impossible');
    } finally { foreach ($temporaires as $fichier) @unlink($fichier); }
}

/** Les lignes d'une table de l'archive, une à une. */
function lignes(ZipArchive $z, string $table): Generator
{
    $flux = $z->getStream("tables/$table.jsonl");
    if ($flux === false && in_array($table,['entourage','tree_spaces','tree_members'],true)) return; // archives historiques (formats 1/2), contrôlées avant restauration
    if ($flux === false) throw new RuntimeException("table manquante : $table");
    try {
        while (($ligne = fgets($flux, 64 * 1024 * 1024)) !== false) {
            $record = json_decode($ligne, true, 16, JSON_THROW_ON_ERROR);
            if (!is_array($record) || array_is_list($record)) throw new RuntimeException('ligne de sauvegarde invalide');
            yield $record;
        }
    } finally { fclose($flux); }
}

/** Ouvre et contrôle l'archive avant de toucher à quoi que ce soit. */
function ouvrirArchive(string $zip): ZipArchive
{
    $z = new ZipArchive();
    try {
        if ($z->open($zip, ZipArchive::CHECKCONS) !== true || $z->numFiles > MAX_ENTREES) throw new RuntimeException('archive illisible');
        $manifeste = json_decode((string)$z->getFromName('manifeste.json'),true,32,JSON_THROW_ON_ERROR);
        if (($manifeste['application'] ?? '') !== 'genea' || !in_array($manifeste['format']??0,[1,2,3,FORMAT],true)) throw new RuntimeException('format inconnu');
        $requis = ['manifeste.json','access_code.txt',...array_map(fn($t)=>"tables/$t.jsonl",array_filter(TABLES,fn($t)=>($t!=='entourage'||$manifeste['format']>=3)&&(!in_array($t,['tree_spaces','tree_members'],true)||$manifeste['format']>=4)))];
        $total=0; $noms=[];
        for($i=0;$i<$z->numFiles;$i++){
            $stat=$z->statIndex($i); $nom=$stat['name'];
            if (isset($noms[$nom])) throw new RuntimeException('entrée dupliquée');
            $noms[$nom]=true; $total+=$stat['size'];
            if ($total>MAX_ARCHIVE || $stat['size']>MAX_ARCHIVE || $stat['size']<0) throw new RuntimeException('archive trop volumineuse');
            if (!in_array($nom,[...$requis,'vues.json'],true) && !preg_match(NOM_MEDIA,$nom) &&
                !(preg_match(NOM_COPIE,$nom,$m) && preg_match(NOM_SAUVEGARDE,$m[2]))) throw new RuntimeException('entrée inattendue');
            // Les anciens formats contiennent un CRC ZIP ; les nouvelles archives ont aussi un hash SHA256 par entrée.
            if ($nom==='manifeste.json') continue;
            $flux=$z->getStream($nom);
            if (!$flux) throw new RuntimeException('entrée illisible');
            $ctx=hash_init('sha256'); $crc=hash_init('crc32b'); $lus=0;
            while (!feof($flux)) {
                $bloc=fread($flux,1024*1024); if($bloc===false || ($bloc===''&&!feof($flux))) throw new RuntimeException('lecture partielle');
                $lus+=strlen($bloc);hash_update($ctx,$bloc);hash_update($crc,$bloc);
                if($lus>$stat['size']) throw new RuntimeException('taille falsifiée');
            }
            fclose($flux);
            $sha=hash_final($ctx); $controle=hash_final($crc);
            if ($lus!==$stat['size'] || $controle!==sprintf('%08x',$stat['crc'])) throw new RuntimeException('entrée corrompue');
            if ($manifeste['format']>=2 && !hash_equals((string)($manifeste['sha256'][$nom]??''),$sha)) throw new RuntimeException('empreinte incorrecte');
        }
        if (array_diff($requis,array_keys($noms))) throw new RuntimeException('archive incomplète');
        $cles = ['users'=>['id','email','password_hash'],'tree_spaces'=>['scope_id','owner_id','name'],'tree_members'=>['scope_id','member_id','role'],'trees'=>['id','user_id','filename','gedcom','version'],
            'tree_versions'=>['id','tree_id','gedcom'],'media'=>['id','tree_id','path','stored_name','mime','size'],
            'notes'=>['id','user_id','dossier','titre','contenu','version'],'classement'=>['user_id','cle'],
            'suivi'=>['id','user_id','genre','titre','details','statut'],'entourage'=>['id','user_id','version','fiche'],'assistants'=>['owner_id','login','password_hash','token_hash','enabled'],
            'dot_journal'=>['id','tree_id','resume','demande','avant','apres_hash','medias']];
        $admin=false;
        foreach(TABLES as $t) foreach(lignes($z,$t) as $ligne){
            if(array_diff($cles[$t],array_keys($ligne))) throw new RuntimeException('colonnes requises manquantes');
            if($t==='users' && is_string($ligne['email']) && isAdmin($ligne['email']))$admin=true;
            if($t==='media'){
                $nom='media/'.$ligne['stored_name']; $stat=$z->statName($nom);
                if (!preg_match(NOM_MEDIA,$nom) || !$stat || (int)$ligne['size']!==$stat['size'] || !isset(TYPES[$ligne['mime']])) throw new RuntimeException('document manquant/invalide');
            }
        }
        if (!$admin) respond(422,['error'=>'other_admin']);
        if (isset($noms['vues.json']) && !is_array(json_decode((string)$z->getFromName('vues.json'),true,32,JSON_THROW_ON_ERROR))) throw new RuntimeException('vues invalides');
        return $z;
    } catch (Throwable $e) {
        @$z->close();
        respond(422, ['error'=>'bad_archive','message'=>'Sauvegarde incomplète ou corrompue. Aucune donnée modifiée.']);
    }
}

/** Remplace toute la base : tout ou rien. */
function restaurerTables(ZipArchive $z): void
{
    foreach (array_reverse(TABLES) as $table) {
        db()->exec("DELETE FROM $table");
    }
    foreach (TABLES as $table) {
        // les colonnes connues ici seulement : les noms ne viennent jamais de l'archive
        $connues = array_column(db()->query("SHOW COLUMNS FROM $table")->fetchAll(), 'Field');
        $requetes = [];
        foreach (lignes($z, $table) as $ligne) {
            $colonnes = array_values(array_intersect($connues, array_keys($ligne)));
            $cle = implode(',', $colonnes);
            $requetes[$cle] ??= db()->prepare("INSERT INTO $table ($cle) VALUES ("
                . implode(',', array_fill(0, count($colonnes), '?')) . ')');
            $requetes[$cle]->execute(array_map(fn($c) => $ligne[$c], $colonnes));
        }
    }
}

function extraire(ZipArchive $z, string $nom, string $vers): void
{
    $source = $z->getStream($nom);
    if ($source===false) throw new RuntimeException('entrée illisible');
    $ecrit=file_put_contents($vers,$source);fclose($source);
    $stat=$z->statName($nom);
    if ($ecrit===false || $ecrit!==$stat['size']) throw new RuntimeException('extraction partielle');
}

function effacerDossierRestauration(string $d): void
{
    if (!is_dir($d)) return;
    foreach (scandir($d) ?: [] as $nom) {
        if ($nom==='.'||$nom==='..') continue;
        $p="$d/$nom";
        if (is_dir($p)&&!is_link($p)) effacerDossierRestauration($p); else @unlink($p);
    }
    @rmdir($d);
}

/** Prépare les fichiers sans toucher aux originaux ; bascule récupérable sous le verrou maintenance. */
function restaurer(string $zip): void
{
    toutesLesTables();
    $z = ouvrirArchive($zip);
    $stage=privateDir().'/restore-'.bin2hex(random_bytes(12));
    $old="$stage/ancien"; $new="$stage/nouveau";
    $renommes=[]; $installees=[]; $ok=false; $snapshot=$stage.'/avant.zip';
    if(!mkdir($old,0700,true)||!mkdir($new.'/media',0700,true)||!mkdir($new.'/backups',0700,true)) throw new RuntimeException('espace temporaire inaccessible');
    try {
        for($i=0;$i<$z->numFiles;$i++) {
            $nom=$z->getNameIndex($i);
            if(preg_match(NOM_MEDIA,$nom)) {
                extraire($z,$nom,"$new/$nom");
            } elseif(preg_match(NOM_COPIE,$nom,$m)&&preg_match(NOM_SAUVEGARDE,$m[2])){
                $dossier=dirname("$new/$nom");if(!is_dir($dossier)&&!mkdir($dossier,0700,true))throw new RuntimeException('dossier inaccessible');
                extraire($z,$nom,"$new/$nom");
            } elseif(in_array($nom,['access_code.txt','vues.json'],true)) extraire($z,$nom,"$new/$nom");
        }
        $finfo=new finfo(FILEINFO_MIME_TYPE);
        foreach(lignes($z,'media') as $m)if($finfo->file($new.'/media/'.$m['stored_name'])!==$m['mime'])throw new RuntimeException('type de document incohérent dans la sauvegarde');
        $epoch=bin2hex(random_bytes(32));
        if(file_put_contents("$new/session-epoch.txt",$epoch)!==strlen($epoch))throw new RuntimeException('session non réinitialisée');
        // La copie préalable reste hors de l'arbre restauré, y compris après un succès.
        archiver($snapshot,true);
        db()->beginTransaction();
        restaurerTables($z);
        foreach (['media','backups','access_code.txt','vues.json','session-epoch.txt'] as $nom) {
            $dest=privateDir().'/'.$nom;
            if(file_exists($dest)) {
                if(!rename($dest,"$old/$nom"))throw new RuntimeException('déplacement ancien impossible');
                $renommes[]=$nom;
            }
            if(file_exists("$new/$nom")) {
                if(!rename("$new/$nom",$dest))throw new RuntimeException('installation fichier impossible');
                $installees[]=$nom;
            }
        }
        db()->commit(); $ok=true;
    } catch (Throwable $e) {
        if(db()->inTransaction())db()->rollBack();
        foreach(array_reverse($installees) as $nom) @rename(privateDir().'/'.$nom,"$new/$nom");
        foreach(array_reverse($renommes) as $nom) @rename("$old/$nom",privateDir().'/'.$nom);
        throw $e;
    } finally {
        $z->close();
        if($ok){
            // Conserver au moins la dernière sauvegarde pré-restauration, sans l'effacer avant d'avoir la suivante.
            $dest=privateDir().'/avant-restauration.zip';
            if(rename($snapshot,$dest))effacerDossierRestauration($stage);
            // Si le renommage échoue, laisser le staging et la copie intacts pour récupération.
        } elseif(!$renommes && !$installees) effacerDossierRestauration($stage);
        // En cas d'échec durant la bascule, conserver tous les fichiers temporaires pour récupération.
    }
}
