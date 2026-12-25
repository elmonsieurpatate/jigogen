# Installation sur Hostinger (une seule fois)

L'appli est déployée dans `public_html/app/`. Les données et les secrets sont
dans `genea-private/`, à côté de `public_html`, que le déploiement ne touche pas.

1. **hPanel** : connecter GitHub (section Git).
2. **hPanel > Bases de données** : créer une base dédiée et son utilisateur.
3. **SSH**, puis créer la config :

```bash
mkdir -p -m 700 ~/domains/genea.turnjoy.dev/genea-private
```

```bash
nano ~/domains/genea.turnjoy.dev/genea-private/config.php
```

Y coller le contenu de `db/config.example.php` et remplir les quatre valeurs.

4. Importer `db/schema.sql` dans la base (phpMyAdmin > Importer).
5. Déployer la branche dans le dossier `app`, puis ouvrir
   `https://genea.turnjoy.dev/app/compte.html`.
