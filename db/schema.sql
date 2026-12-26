-- À importer une fois dans la base dédiée (phpMyAdmin ou mysql en SSH).

CREATE TABLE users (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    email         VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    settings      JSON NULL,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE trees (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id    INT UNSIGNED NOT NULL UNIQUE,
    filename   VARCHAR(255) NOT NULL DEFAULT '',
    gedcom     LONGTEXT NOT NULL,
    version    INT UNSIGNED NOT NULL DEFAULT 1,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE tree_versions (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tree_id    INT UNSIGNED NOT NULL,
    gedcom     LONGTEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (tree_id) REFERENCES trees(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE media (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    tree_id     INT UNSIGNED NOT NULL,
    path        VARCHAR(500) NOT NULL,
    stored_name CHAR(32) NOT NULL UNIQUE,
    mime        VARCHAR(100) NOT NULL,
    size        INT UNSIGNED NOT NULL,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY (tree_id),
    FOREIGN KEY (tree_id) REFERENCES trees(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Limite les tentatives de connexion et d'inscription par adresse IP.
CREATE TABLE attempts (
    id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    ip         VARCHAR(45) NOT NULL,
    action     VARCHAR(20) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY (ip, action, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Accès de l'assistant (api/dot_lib.php les crée aussi au premier usage) :
-- tables `assistants` et `dot_journal`.
