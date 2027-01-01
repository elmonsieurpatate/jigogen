<?php
declare(strict_types=1);
require_once __DIR__ . '/lib.php';
require_once __DIR__ . '/vivants.php';
require_once __DIR__ . '/marques.php';

// Ce que voit un visiteur : par le lien de partage d'un arbre, ou avec le mot
// d'accès (l'arbre de l'administrateur). La seule porte sans compte.

const JETON = '~^[a-f0-9]{32}$~';

/** L'arbre et son propriétaire, pour un jeton de partage valide ; sinon null. */
function arbreDuJeton(string $jeton): ?array
{
    if (!preg_match(JETON, $jeton)) {
        return null;
    }
    $q = db()->prepare('SELECT t.id, t.gedcom, t.hide_living, t.share_password, t.user_id, u.settings, o.email, o.status
                        FROM trees t JOIN users u ON u.id = t.user_id
                        LEFT JOIN tree_spaces s ON s.scope_id=t.user_id
                        JOIN users o ON o.id=COALESCE(s.owner_id,u.id) WHERE t.share_token = ?');
    $q->execute([$jeton]);
    $row = $q->fetch();
    return $row && compteActif($row) ? $row : null;
}

/** La preuve gardée en session : changer le mot de passe la rend caduque. */
function preuve(array $arbre): string
{
    return hash('sha256', (string) $arbre['share_password']);
}

function ouvrirLien(string $jeton, string $mot): bool
{
    $arbre = arbreDuJeton($jeton);
    if (!$arbre || !password_verify($mot, (string) $arbre['share_password'])) {
        return false;
    }
    startSession();
    session_regenerate_id(true);
    $_SESSION['liens'][$jeton] = preuve($arbre);
    return true;
}

function lienOuvert(string $jeton): ?array
{
    startSession();
    $arbre = arbreDuJeton($jeton);
    return $arbre && hash_equals(preuve($arbre), (string) ($_SESSION['liens'][$jeton] ?? '')) ? $arbre : null;
}

/** L'arbre de l'administrateur, avec le mot d'accès et s'il n'est pas privé. */
function arbreDeFamille(): ?array
{
    if (!aLeMot()) {
        return null;
    }
    $q = db()->prepare('SELECT t.id, t.user_id, t.gedcom, t.hide_living, u.settings FROM users u JOIN trees t ON t.user_id = u.id WHERE u.email = ?');
    $q->execute([(string) (config()['admin_email'] ?? '')]);
    $row = $q->fetch();
    $reglages = $row ? (json_decode((string) $row['settings'], true) ?: []) : [];
    return $row && ($reglages['visibilite'] ?? 'public') === 'public' ? $row : null;
}

/**
 * La visite en cours : `id`, `gedcom` (vivants masqués s'il le faut), `centre`,
 * et `fichiers`, les seuls médias permis (null : tous ceux de l'arbre).
 */
function visite(string $jeton = ''): ?array
{
    $arbre = $jeton !== '' ? lienOuvert($jeton) : arbreDeFamille();
    if (!$arbre) {
        return null;
    }
    $masquer = (bool) $arbre['hide_living'];
    $gedcom = masquerVivants($arbre['gedcom'],null,$masquer);
    preg_match_all('~^\d+ FILE (.+?)\s*$~m', $gedcom, $m);
    $fichiers = array_flip($m[1]);
    return ['id' => (int) $arbre['id'], 'gedcom' => $gedcom, 'fichiers' => $fichiers,
        'marque' => marqueDe((int) $arbre['user_id']),
        'centre' => json_decode((string) $arbre['settings'], true)['moi'] ?? null];
}
