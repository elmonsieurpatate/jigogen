# Assainissement JigoGen

Les règles obligatoires sont à la racine dans `AGENTS.md`. Aucun changement fonctionnel, de schéma SQL ou de calcul des arbres n'est prévu dans ce chantier.

## Architecture UI

- `components/ui/primitives.js` : boutons, champs, étiquettes, formulaires, cartes, choix, icônes et variante DOM. `index.js` expose les mêmes fonctions aux modules ES (les écrans V4 classiques utilisent `JigoUI`).
- `components/ui/controls.css` : apparence commune des boutons, champs, surfaces et états. Les couleurs, polices, espacements et rayons sont issus des jetons du thème. Les pages ne définissent que la disposition spécifique à leur usage.
- `components/ui/theme.css` : point de regroupement du thème V4, avec les palettes existantes. `legacy.css` conserve les dispositions spécifiques des écrans historiques encore utilisés dans les cadres ; ils utilisent les mêmes contrôles, non une seconde bibliothèque.
- Les explorateurs, la visionneuse (photo et PDF) et les graphiques utilisent des états et données déclaratifs, plus de CSS écrit à la volée dans les écrans. Les coordonnées SVG sont des attributs de données graphiques ; seules les mesures géométriques du navigateur (cadre persistant, clavier tactile, menu près du clic et repères temporels) sont transmises à des propriétés CSS numériques explicitement autorisées dans le composant commun. Aucun style visuel, couleur, classe ou règle CSS n'est fabriqué à la volée.
- La garde automatique interdit le HTML de contrôle recréé et les styles en ligne dans les modules actifs (`js/`, `v4/`, assistant). Les prototypes V2/V3 et les dépendances vendoriées, non utilisés par l'interface actuelle, ne sont pas remaniés.

## Vérification

`npm run build` assemble les fichiers publics et serveur suivis par Git dans `.build/jigogen`, contrôle les références locales et produit le manifeste SHA-256. Aucune donnée familiale n'est copiée depuis la production.

`npm test` : tests unitaires, contrôles de règles CSS et composants.
`npm run test:browser` : Chrome, Firefox et WebKit sur des parcours utilisateur, tailles mobiles et ordinateur. Les tests de cohérence des formulaires s'ajoutent à ceux de navigation, sources, médias, PDF et arbres.
`npm run verifier` : build, lint, tests PHP et MariaDB jetable et, en CI, recette navigateur avec de vraies écritures puis relecture de l'arbre, création/édition de personnes et sauvegarde. La CI exécute les quatre suites avant mise en production.

Les avertissements ESLint de complexité, longueur et taille de fonctions sont documentés et ne sont pas transformés en faux succès : ils restent visibles et constituent un chantier de refactorisation métier à traiter sans changer de comportement.

## Comparaison avec db7105b

Le commit `db7105b6c3379b96085889bc02896fdc069fa768` réalise un assainissement de l'ancienne branche `master`. Sa base commune est `9c8ad93`, antérieure de 172 commits à la production au début de ce chantier. Il serait dangereux de remplacer la branche de production par ce commit : il ne couvre pas les écrans V4, les nouveaux explorateurs et la gestion multi-arbres. Les principes utiles (composants centralisés, géométrie séparée, build et recette réelle) sont conservés dans le présent chantier, appliqués à la version actuelle. La recette V4 existante couvre déjà les créations, modifications, sauvegardes et accès séparés sur mobile et ordinateur.
