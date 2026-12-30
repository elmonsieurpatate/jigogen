<?php
declare(strict_types=1);
require_once __DIR__ . '/notes_lib.php';

// Le suivi des recherches d'un compte : des dossiers, les pistes qu'ils
// contiennent et des tâches. Partagé entre api/suivi.php (l'application) et
// api/dot.php (Dot). Les refus sortent en NoteErreur.

const SUIVI_GENRES = ['dossier', 'piste', 'tache'];
const SUIVI_STATUTS = ['a_faire', 'en_cours', 'fait', 'ignore'];   // ignore : suggestion écartée
const MAX_SUIVI = 2000;

function suiviTable(): void
{
    db()->exec("CREATE TABLE IF NOT EXISTS suivi (
        id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        user_id    INT UNSIGNED NOT NULL,
        genre      VARCHAR(10) NOT NULL,
        parent_id  INT UNSIGNED NULL,
        titre      VARCHAR(200) NOT NULL,
        details    TEXT NOT NULL,
        statut     VARCHAR(10) NOT NULL DEFAULT 'a_faire',
        personne   VARCHAR(32) NULL,
        echeance   DATE NULL,
        corbeille  TINYINT(1) NOT NULL DEFAULT 0,
        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        KEY (user_id),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4");
}

/** Tout, sauf la corbeille (sauf si on la demande). */
function listeSuivi(int $userId, bool $corbeille = false): array
{
    $q = db()->prepare('SELECT id, genre, parent_id, titre, details, statut, personne, echeance, updated_at
                        FROM suivi WHERE user_id = ? AND corbeille = ? ORDER BY id');
    $q->execute([$userId, (int) $corbeille]);
    return $q->fetchAll();
}

function unSuivi(int $userId, mixed $id): array
{
    $q = db()->prepare('SELECT * FROM suivi WHERE user_id = ? AND id = ?');
    $q->execute([$userId, (int) $id]);
    return $q->fetch() ?: throw new NoteErreur('Élément de suivi introuvable.', 404);
}

/** Les champs reçus, vérifiés. Seuls ceux présents changent. */
function champsSuivi(int $userId, string $genre, array $s): array
{
    $v = [];
    if (array_key_exists('titre', $s)) {
        $v['titre'] = titreNote($s['titre']);
    }
    if (array_key_exists('details', $s)) {
        $v['details'] = mb_substr(is_string($s['details']) ? trim($s['details']) : '', 0, 5000);
    }
    if (array_key_exists('statut', $s)) {
        $v['statut'] = in_array($s['statut'], SUIVI_STATUTS, true) ? $s['statut']
            : throw new NoteErreur('« statut » : ' . implode(', ', SUIVI_STATUTS) . '.');
    }
    if (array_key_exists('personne', $s)) {
        $p = $s['personne'];
        $v['personne'] = !$p ? null : (is_string($p) && preg_match('~^@[^@\s]{1,30}@$~', $p) ? $p
            : throw new NoteErreur('« personne » : un identifiant comme @I12@.'));
    }
    if (array_key_exists('echeance', $s)) {
        $e = $s['echeance'];
        $v['echeance'] = !$e ? null : (is_string($e) && preg_match('~^(\d{4})-(\d\d)-(\d\d)$~', $e, $m)
            && checkdate((int) $m[2], (int) $m[3], (int) $m[1]) ? $e : throw new NoteErreur('« echeance » : AAAA-MM-JJ.'));
    }
    if (array_key_exists('parent', $s)) {
        // une piste ou une tâche se range dans un dossier ; un dossier reste à la racine
        $parent = null;
        if ($s['parent'] && $genre !== 'dossier') {
            $d = unSuivi($userId, $s['parent']);
            $parent = $d['genre'] === 'dossier' ? (int) $d['id'] : throw new NoteErreur('« parent » n’est pas un dossier.');
        }
        $v['parent_id'] = $parent;
    }
    return $v;
}

/** creer, modifier, supprimer (corbeille) ou restaurer ; rend l'élément. */
function ecrireSuivi(int $userId, array $s): array
{
    $action = $s['action'] ?? '';
    if ($action === 'creer') {
        $genre = in_array($s['genre'] ?? '', SUIVI_GENRES, true) ? $s['genre']
            : throw new NoteErreur('« genre » : ' . implode(', ', SUIVI_GENRES) . '.');
        $q = db()->prepare('SELECT COUNT(*) FROM suivi WHERE user_id = ?');
        $q->execute([$userId]);
        if ((int) $q->fetchColumn() >= MAX_SUIVI) {
            throw new NoteErreur('Trop d’éléments de suivi.', 413);
        }
        $v = ['user_id' => $userId, 'genre' => $genre] + champsSuivi($userId, $genre, $s + ['titre' => '', 'details' => '']);
        $colonnes = implode(', ', array_keys($v));
        $trous = implode(', ', array_fill(0, count($v), '?'));
        db()->prepare("INSERT INTO suivi ($colonnes) VALUES ($trous)")->execute(array_values($v));
        return unSuivi($userId, db()->lastInsertId());
    }
    $n = unSuivi($userId, $s['id'] ?? 0);
    $v = match ($action) {
        'modifier'  => champsSuivi($userId, $n['genre'], $s),
        'supprimer' => ['corbeille' => 1],
        'restaurer' => ['corbeille' => 0],
        default     => throw new NoteErreur('« action » : creer, modifier, supprimer ou restaurer.'),
    };
    foreach ($v as $colonne => $valeur) {          // les noms de colonnes viennent du code, jamais de la requête
        db()->prepare("UPDATE suivi SET $colonne = ? WHERE user_id = ? AND id = ?")->execute([$valeur, $userId, $n['id']]);
    }
    return unSuivi($userId, $n['id']);
}
