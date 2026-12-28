# Installer Jigo Tree

Il faut un hébergement avec PHP 8.1 ou plus (pdo_mysql, mbstring, fileinfo,
zip), MySQL ou MariaDB, et HTTPS. Aucune compilation, aucune dépendance.

1. Copier les fichiers sur le serveur (ou les déployer depuis Git).
2. Créer une base de données vide et son utilisateur.
3. Ouvrir `https://votre-site/installer.html` et remplir le formulaire : il crée les tables et votre compte.

La configuration, les photos, les sauvegardes et les sessions vont dans un
dossier `genea-private/` placé **à côté** du dossier public, jamais dedans.

## Changer d'hébergeur

1. Sur l'ancien : Administration › Sauvegarde complète › Télécharger.
2. Sur le nouveau : installer avec **le même e-mail administrateur**.
3. Restaurer le fichier (Administration › Sauvegarde complète).

## Déploiement dans un sous-dossier (Hostinger)

Si l'application est déployée dans `public_html/app/`, un `.htaccess` à la
racine du site réécrit les adresses vers ce dossier ; la page d'accueil est
`app/index.html`.

Pour repartir de zéro : supprimer `genea-private/config.php` et vider la base.
