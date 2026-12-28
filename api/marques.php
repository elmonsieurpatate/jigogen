<?php
declare(strict_types=1);
require_once __DIR__ . '/lib.php';

// Le titre et le logo qu'un compte donne à son site. En colonnes à part :
// les réglages, eux, sont réécrits en bloc par l'application d'origine.

const LOGO_PERMIS = '~^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$~';
const MAX_LOGO = 100000;

/** @return array{titre: string, logo: string} vides : ceux de l'application */
function marqueDe(int $userId): array
{
    $q = db()->prepare('SELECT site_title, logo FROM users WHERE id = ?');
    $q->execute([$userId]);
    $m = $q->fetch() ?: [];
    return ['titre' => (string) ($m['site_title'] ?? ''), 'logo' => (string) ($m['logo'] ?? '')];
}
