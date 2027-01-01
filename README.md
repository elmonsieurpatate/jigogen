<img src="img/logo.webp" alt="" width="96" height="96">

# Jigo Tree

Généalogie familiale auto-hébergée, pensée pour le téléphone. PHP sans
framework, MySQL, modules JavaScript sans compilation.

- Arbre (générations, temps, force, 3D, parenté), fiches, carte des lieux
- Bibliothèque de photos et documents, notes
- Import et export GEDCOM et .zip, sauvegardes
- Plusieurs comptes, partage par lien, personnes vivantes protégées
- Administration, sauvegarde complète du site et restauration

Installation : [INSTALL.md](INSTALL.md). Assistant : [README_DOT.md](README_DOT.md).

## Développer

```bash
npm install
npm run verifier
```

Les bibliothèques tierces de `vendor/` gardent leurs licences
([liste](vendor/LICENCES.md)).

Le build (`npm run build`) valide le JavaScript et assemble le site dans un
dossier temporaire. `npm test` lance les tests unitaires. `npm run verifier`
inclut le build, ces tests et les parcours sur une base MariaDB jetable.
Prévoir Node 22+, Python 3, PHP CLI (MySQL, curl, mbstring, zip, GD),
MariaDB serveur et client, et Chromium. Définir CHROMIUM si le navigateur
est ailleurs que dans /usr/bin/chromium ou lancer `npx playwright-core install chromium`.
