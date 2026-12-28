<?php
declare(strict_types=1);
require_once __DIR__ . '/lib.php';

// Accès de l'assistant (Dot). Il n'est PAS un utilisateur : sa session ne donne
// aucun droit sur les autres points d'entrée (comptes, remplacement ou
// suppression de l'arbre, sauvegardes). Il agit sur l'arbre de l'administrateur
// par api/dot.php seulement.

/** Créées au premier usage : rien à importer à la main sur le serveur. */
function dotTables(): void
{
    db()->exec('CREATE TABLE IF NOT EXISTS assistants (
        owner_id      INT UNSIGNED NOT NULL PRIMARY KEY,
        login         VARCHAR(40) NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        token_hash    CHAR(64) NOT NULL,
        enabled       TINYINT NOT NULL DEFAULT 1,
        last_used_at  DATETIME NULL,
        FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
    db()->exec('CREATE TABLE IF NOT EXISTS dot_journal (
        id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        tree_id    INT UNSIGNED NOT NULL,
        resume     TEXT NOT NULL,
        demande    MEDIUMTEXT NOT NULL,
        avant      LONGTEXT NOT NULL,
        apres_hash CHAR(64) NOT NULL,
        medias     TEXT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        annule_at  DATETIME NULL,
        KEY (tree_id),
        FOREIGN KEY (tree_id) REFERENCES trees(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
}

/** La clé d'API, si la requête en porte une. Certains hébergements retirent
 *  l'en-tête Authorization : X-Dot-Token est l'autre voie. */
function dotCle(): string
{
    $entete = (string) ($_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (preg_match('~^Bearer\s+(\S+)$~i', $entete, $m)) {
        return $m[1];
    }
    return (string) ($_SERVER['HTTP_X_DOT_TOKEN'] ?? '');
}

/** L'assistant authentifié (clé ou session), ou réponse 401. Désactiver ou
 *  renouveler l'accès coupe immédiatement la clé comme les sessions. */
function requireAssistant(): array
{
    $cle = dotCle();
    if ($cle !== '') {
        throttle('dot-cle', 600);
        $q = db()->prepare('SELECT a.*, u.email, u.status FROM assistants a JOIN users u ON u.id = a.owner_id
                            WHERE a.token_hash = ? AND a.enabled = 1');
        $q->execute([hash('sha256', $cle)]);
        $a = $q->fetch();
    } else {
        startSession();
        $q = db()->prepare('SELECT a.*, u.email, u.status FROM assistants a JOIN users u ON u.id = a.owner_id
                            WHERE a.owner_id = ? AND a.enabled = 1');
        $q->execute([(int) ($_SESSION['dot'] ?? 0)]);
        $a = $q->fetch();
        if ($a && !hash_equals(hash('sha256', $a['password_hash']), (string) ($_SESSION['dot_empreinte'] ?? ''))) {
            $a = false;
        }
        session_write_close();
    }
    // l'assistant d'un compte suspendu s'arrête avec lui
    if (!$a || !compteActif($a)) {
        respond(401, ['error' => 'not_logged_in', 'message' => 'Accès refusé : connecte-toi, ou demande une nouvelle clé.']);
    }
    db()->prepare('UPDATE assistants SET last_used_at = NOW() WHERE owner_id = ?')->execute([$a['owner_id']]);
    return $a;
}
