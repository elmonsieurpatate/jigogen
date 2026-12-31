<img src="img/logo.webp" alt="" width="96" height="96">

# JigoGen

Généalogie familiale auto-hébergée, pensée pour le téléphone. PHP sans
framework, MySQL, modules JavaScript sans compilation.

- Arbre (générations, temps, force, 3D, parenté), fiches, carte des lieux
- Bibliothèque de photos et documents, notes
- Import et export GEDCOM et .zip, sauvegardes
- Plusieurs comptes, partage par lien, personnes vivantes protégées
- Administration, sauvegarde complète du site et restauration

Installation : [INSTALL.md](INSTALL.md). Assistant : [README_DOT.md](README_DOT.md).

Les personnes sans lien familial peuvent être classées dans l’Entourage hors arbre et remises dans l’arbre sans changer d’identifiant ni perdre leur fiche. Les exports GEDCOM complets conservent leur marqueur privé ; la sauvegarde complète conserve aussi les dossiers de recherche indépendants.

L'interface courante est **V4** (`/`). Les anciens liens `/v4/` redirigent vers l’accueil en conservant leurs paramètres. L’entrée historique (`/legacy.html`) reste disponible pour les anciens liens spécialisés. V2 et V3 sont des prototypes et ne constituent pas les interfaces prises en charge pour les corrections V4.

## Développer

```bash
npm install
npm run verifier
npx playwright install chromium webkit firefox
npm run test:browser
JIGO_BROWSER=webkit npm run test:browser
JIGO_BROWSER=firefox npm run test:browser
```

Les bibliothèques tierces de `vendor/` gardent leurs licences
([liste](vendor/LICENCES.md)).
