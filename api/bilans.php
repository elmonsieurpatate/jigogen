<?php
declare(strict_types=1);
require_once __DIR__ . '/sauvegardes.php';

// Ce que chaque compte a déposé, en chiffres, pour l'administration.

/** Tous les comptes, les demandes en attente d'abord. `arbre` : null sans arbre. */
function bilanComptes(): array
{
    $lignes = db()->query("SELECT u.id, u.email, u.status, u.created_at, t.id AS tree_id, t.gedcom, t.updated_at,
                                  t.share_token,
                                  (SELECT COUNT(*) FROM media m WHERE m.tree_id = t.id) AS fichiers,
                                  (SELECT COALESCE(SUM(m.size), 0) FROM media m WHERE m.tree_id = t.id) AS octets
                           FROM users u LEFT JOIN trees t ON t.user_id = u.id
                           WHERE u.status <> 'space'
                           ORDER BY u.status <> 'pending', u.email")->fetchAll();
    return array_map(fn(array $l) => [
        'id' => (int) $l['id'], 'email' => $l['email'], 'status' => $l['status'], 'created_at' => $l['created_at'],
        'admin' => isAdmin($l['email']),
        'arbre' => $l['tree_id'] === null ? null : [
            'personnes'   => preg_match_all('~^0 @[^@]+@ INDI~m', $l['gedcom']),
            'familles'    => preg_match_all('~^0 @[^@]+@ FAM\b~m', $l['gedcom']),
            'fichiers'    => (int) $l['fichiers'],
            'octets'      => (int) $l['octets'],
            'sauvegardes' => count(sauvegardesDe((int) $l['id'])),
            'partage'     => $l['share_token'] !== null,
            'modifie'     => $l['updated_at'],
        ],
    ], $lignes);
}
