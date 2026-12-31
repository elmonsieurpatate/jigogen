<?php
declare(strict_types=1);
require_once __DIR__ . '/lib.php';

// L'arbre d'un compte : la seule porte vers la table « trees » en lecture, et
// les copies d'avant modification.

const MAX_GEDCOM = 10 * 1024 * 1024;
const VERSIONS_GARDEES = 30;

/**
 * L'arbre du compte (id, filename, gedcom, version), ou null s'il n'en a pas.
 * $verrou : à demander dans une transaction, avant d'écrire.
 */
function arbreDe(int $userId, bool $verrou = false): ?array
{
    $q = db()->prepare('SELECT id, filename, gedcom, version FROM trees WHERE user_id = ?' . ($verrou ? ' FOR UPDATE' : ''));
    $q->execute([$userId]);
    return $q->fetch() ?: null;
}

/** Le réglage de référence du propriétaire, sous le même verrou de compte que la mutation. */
function referenceDuCompte(int $uid): string
{
    $q=db()->prepare('SELECT settings FROM users WHERE id=?');$q->execute([$uid]);
    $moi=json_decode((string)$q->fetchColumn(),true)['moi']??'';
    return is_string($moi)?$moi:'';
}

/** Garde le contenu d'avant ; les plus anciennes copies s'effacent. */
function garderVersion(int $treeId, string $gedcom): void
{
    db()->prepare('INSERT INTO tree_versions (tree_id, gedcom) VALUES (?, ?)')->execute([$treeId, $gedcom]);
    db()->prepare('DELETE FROM tree_versions WHERE tree_id = ? AND id NOT IN (SELECT id FROM (
                       SELECT id FROM tree_versions WHERE tree_id = ? ORDER BY id DESC LIMIT ' . VERSIONS_GARDEES . ') AS gardees)')
        ->execute([$treeId, $treeId]);
}
