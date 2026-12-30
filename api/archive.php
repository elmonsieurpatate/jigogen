<?php
declare(strict_types=1);
require_once __DIR__ . '/dot_lib.php';
require_once __DIR__ . '/notes_lib.php';
require_once __DIR__ . '/suivi_lib.php';
require_once __DIR__ . '/sauvegardes.php';

// La sauvegarde complète du site : un .zip avec toutes les tables (une ligne
// JSON par enregistrement) et tous les fichiers privés, sauf config.php (les
// accès à la base sont propres à chaque hébergeur).

/** Dans l'ordre d'écriture : les parents avant les enfants. */
const TABLES = ['users', 'trees', 'tree_versions', 'media', 'notes', 'classement', 'suivi', 'assistants', 'dot_journal'];
const FORMAT = 1;
const NOM_MEDIA = '~^media/([a-f0-9]{32})$~';
const NOM_COPIE = '~^backups/(\d+)/([^/]+)$~';

function toutesLesTables(): void
{
    db();                                   // migrations
    dotTables();
    notesTable();
    suiviTable();
}

/** Écrit l'archive dans `$zip` (chemin d'un fichier à créer). */
function archiver(string $zip): void
{
    toutesLesTables();
    $z = new ZipArchive();
    if ($z->open($zip, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
        throw new RuntimeException("impossible de créer $zip");
    }
    $z->addFromString('manifeste.json', json_encode(['application' => 'genea', 'format' => FORMAT,
        'date' => date('c'), 'admin' => strtolower((string) (config()['admin_email'] ?? ''))]));
    $temporaires = [];
    foreach (TABLES as $table) {
        $temporaires[] = $fichier = "$zip.$table";
        $sortie = fopen($fichier, 'w');
        foreach (db()->query("SELECT * FROM $table") as $ligne) {
            fwrite($sortie, json_encode($ligne, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR) . "\n");
        }
        fclose($sortie);
        $z->addFile($fichier, "tables/$table.jsonl");
    }
    foreach (db()->query('SELECT stored_name FROM media') as $m) {
        $chemin = mediaDir() . '/' . $m['stored_name'];
        if (is_file($chemin)) {
            $z->addFile($chemin, 'media/' . $m['stored_name']);
            $z->setCompressionName('media/' . $m['stored_name'], ZipArchive::CM_STORE);
        }
    }
    foreach (glob(privateDir() . '/backups/*/*.ged') ?: [] as $copie) {
        $z->addFile($copie, 'backups/' . basename(dirname($copie)) . '/' . basename($copie));
    }
    $z->addFromString('access_code.txt', accessCode());
    if (is_file(privateDir() . '/vues.json')) {
        $z->addFile(privateDir() . '/vues.json', 'vues.json');
    }
    $ecrit = $z->close();
    array_map('unlink', $temporaires);
    if (!$ecrit) {
        throw new RuntimeException('écriture de l’archive impossible');
    }
}

/** Les lignes d'une table de l'archive, une à une. */
function lignes(ZipArchive $z, string $table): Generator
{
    $flux = $z->getStream("tables/$table.jsonl");
    if ($flux === false) {
        return;
    }
    while (($ligne = fgets($flux)) !== false) {
        yield json_decode($ligne, true, 16, JSON_THROW_ON_ERROR);
    }
    fclose($flux);
}

/** Ouvre et contrôle l'archive avant de toucher à quoi que ce soit. */
function ouvrirArchive(string $zip): ZipArchive
{
    $z = new ZipArchive();
    $manifeste = $z->open($zip) === true ? json_decode((string) $z->getFromName('manifeste.json'), true) : null;
    if (($manifeste['application'] ?? '') !== 'genea' || ($manifeste['format'] ?? 0) !== FORMAT) {
        respond(422, ['error' => 'bad_archive']);
    }
    // sans le compte administrateur de ce serveur, on s'enfermerait dehors
    foreach (lignes($z, 'users') as $u) {
        if (isAdmin($u['email'])) {
            return $z;
        }
    }
    respond(422, ['error' => 'other_admin']);
}

/** Remplace toute la base : tout ou rien. */
function restaurerTables(ZipArchive $z): void
{
    db()->beginTransaction();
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
    db()->commit();
}

function extraire(ZipArchive $z, string $nom, string $vers): void
{
    $source = $z->getStream($nom);
    if ($source === false || file_put_contents($vers, $source) === false) {
        throw new RuntimeException("extraction impossible : $nom");
    }
    fclose($source);
}

/** Restaure tout. Les photos d'abord : elles s'ajoutent sans rien écraser. */
function restaurer(string $zip): void
{
    toutesLesTables();
    $z = ouvrirArchive($zip);
    $noms = array_map(fn($i) => (string) $z->getNameIndex($i), range(0, $z->numFiles - 1));
    if (!is_dir(mediaDir())) {
        mkdir(mediaDir(), 0700, true);
    }
    $medias = [];
    foreach ($noms as $nom) {
        if (preg_match(NOM_MEDIA, $nom, $m)) {
            extraire($z, $nom, mediaDir() . '/' . $m[1]);
            $medias[$m[1]] = true;
        }
    }
    $anciens = db()->query('SELECT stored_name FROM media')->fetchAll(PDO::FETCH_COLUMN);
    restaurerTables($z);
    array_map('unlink', glob(privateDir() . '/backups/*/*.ged') ?: []);
    foreach ($noms as $nom) {
        if (preg_match(NOM_COPIE, $nom, $m) && preg_match(NOM_SAUVEGARDE, $m[2])) {
            $dossier = backupDir((int) $m[1]);
            if (!is_dir($dossier)) {
                mkdir($dossier, 0700, true);
            }
            extraire($z, $nom, "$dossier/$m[2]");
        }
    }
    file_put_contents(accessCodeFile(), trim((string) $z->getFromName('access_code.txt')), LOCK_EX);
    $vues = $z->getFromName('vues.json');
    if ($vues !== false) {
        file_put_contents(privateDir() . '/vues.json', $vues, LOCK_EX);
    }
    foreach ($anciens as $ancien) {
        if (!isset($medias[$ancien])) {
            @unlink(mediaDir() . '/' . $ancien);
        }
    }
    $z->close();
}
