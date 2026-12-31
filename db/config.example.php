<?php
// À copier HORS de public_html, dans un dossier "genea-private" placé à côté :
//   domains/jigogen.turnjoy.dev/genea-private/config.php
// Le déploiement Git n'y touche pas. Ne jamais committer le vrai fichier.

return [
    'db_dsn'      => 'mysql:host=localhost;dbname=NOM_BASE;charset=utf8mb4',
    'db_user'     => 'UTILISATEUR',
    'db_password' => 'MOT_DE_PASSE',

    // Mot d'accès que tu donnes à ta famille pour consulter l'arbre.
    // Vide = personne ne peut entrer sans compte.
    'access_code' => '',

    // Compte qui a accès à admin.html.
    'admin_email' => '',
];
