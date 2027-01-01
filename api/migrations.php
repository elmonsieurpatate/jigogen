<?php
declare(strict_types=1);

// Évolutions de la base, appliquées seules après une mise à jour. db/schema.sql
// reste le point de départ ; ici on ajoute, on ne supprime rien.

const SCHEMA_CLASSEMENT = 'CREATE TABLE IF NOT EXISTS classement (
        user_id   INT UNSIGNED NOT NULL,
        cle       VARCHAR(40) NOT NULL,
        dossier   VARCHAR(60) NULL,
        corbeille TINYINT(1) NOT NULL DEFAULT 0,
        personnes TEXT NULL,
        description TEXT NULL,
        texte MEDIUMTEXT NULL,
        texte_html MEDIUMTEXT NULL,
        PRIMARY KEY (user_id, cle),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';

const MIGRATIONS = [
    // comptes validés par l'administrateur : ceux qui existent restent actifs
    1 => [
        "ALTER TABLE users ADD COLUMN status VARCHAR(10) NOT NULL DEFAULT 'active'",
        "ALTER TABLE users ALTER COLUMN status SET DEFAULT 'pending'",
    ],
    // partage d'un arbre par lien et mot de passe ; les vivants sont protégés d'office
    2 => [
        'ALTER TABLE trees ADD COLUMN share_token CHAR(32) NULL UNIQUE, ADD COLUMN share_password VARCHAR(255) NULL,
         ADD COLUMN hide_living TINYINT(1) NOT NULL DEFAULT 1',
    ],
    // titre et logo propres à chaque compte
    3 => [
        'ALTER TABLE users ADD COLUMN site_title VARCHAR(60) NULL, ADD COLUMN logo MEDIUMTEXT NULL',
    ],
    // Accusés de réception d'opérations GEDCOM : un nouvel essai du même envoi
    // ne crée pas une deuxième personne après une réponse perdue.
    4 => [
        'CREATE TABLE IF NOT EXISTS tree_mutations (
            tree_id INT UNSIGNED NOT NULL,
            mutation_id CHAR(32) NOT NULL,
            payload_hash CHAR(64) NOT NULL,
            response_json MEDIUMTEXT NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (tree_id,mutation_id),
            KEY (tree_id,created_at),
            FOREIGN KEY (tree_id) REFERENCES trees(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    ],
    5 => ['ALTER TABLE users ADD COLUMN session_generation CHAR(32) NULL'],
    // Un espace généalogique et son propriétaire sont distincts du compte.
    // Les identifiants historiques restent les portées de données primaires.
    6 => [
        'CREATE TABLE IF NOT EXISTS tree_spaces (
            scope_id INT UNSIGNED PRIMARY KEY,
            owner_id INT UNSIGNED NOT NULL,
            name VARCHAR(100) NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            KEY (owner_id),
            FOREIGN KEY (scope_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
        'CREATE TABLE IF NOT EXISTS tree_members (
            scope_id INT UNSIGNED NOT NULL,
            member_id INT UNSIGNED NOT NULL,
            role VARCHAR(10) NOT NULL,
            PRIMARY KEY(scope_id,member_id),
            KEY(member_id),
            FOREIGN KEY(scope_id) REFERENCES tree_spaces(scope_id) ON DELETE CASCADE,
            FOREIGN KEY(member_id) REFERENCES users(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4',
    ],
    // Métadonnées de documents sans changer les fichiers ni les notes existants.
    7 => [SCHEMA_CLASSEMENT,
        'ALTER TABLE classement ADD COLUMN description TEXT NULL',
        'ALTER TABLE classement ADD COLUMN texte MEDIUMTEXT NULL',
    ],
    8 => ['ALTER TABLE classement ADD COLUMN texte_html MEDIUMTEXT NULL'],
    9 => ['CREATE TABLE IF NOT EXISTS tree_imports (
        receipt CHAR(64) PRIMARY KEY,
        owner_id INT UNSIGNED NOT NULL,
        scope_id INT UNSIGNED NOT NULL,
        result_json TEXT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(owner_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY(scope_id) REFERENCES tree_spaces(scope_id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4'],
];

function versionBase(PDO $pdo): int
{
    try {
        return (int) $pdo->query('SELECT MAX(version) FROM migrations')->fetchColumn();
    } catch (PDOException) {
        return 0;                          // la table n'existe pas encore
    }
}

function migrer(PDO $pdo): void
{
    if (versionBase($pdo) >= array_key_last(MIGRATIONS)) {
        return;
    }
    // deux requêtes en même temps : une seule migre, l'autre attend
    if ((int) $pdo->query("SELECT GET_LOCK('genea_migration', 20)")->fetchColumn() !== 1) {
        throw new RuntimeException('migration en cours');
    }
    try {
        $pdo->exec('CREATE TABLE IF NOT EXISTS migrations (
            version INT UNSIGNED NOT NULL PRIMARY KEY,
            applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB');
        $faite = versionBase($pdo);
        foreach (MIGRATIONS as $version => $requetes) {
            if ($version <= $faite) {
                continue;
            }
            foreach ($requetes as $sql) {
                try {
                    $pdo->exec($sql);
                } catch (PDOException $e) {
                    if ($e->getCode() !== '42S21') {       // colonne déjà là : reprise d'une migration coupée
                        throw $e;
                    }
                }
            }
            $pdo->prepare('INSERT INTO migrations (version) VALUES (?)')->execute([$version]);
        }
    } finally {
        $pdo->query("SELECT RELEASE_LOCK('genea_migration')");
    }
}
