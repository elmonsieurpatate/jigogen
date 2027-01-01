# JigoGen — règles de maintenance obligatoires

Le projet est en phase d’assainissement. Ne pas développer de nouvelles fonctionnalités sans demande explicite.

## Design et interface
- Interdiction de créer des styles CSS à la volée ou des attributs HTML `style="…"`. Tous les styles d’interface passent par le thème global unique, ses variables et ses feuilles communes. Aucun bloc `<style>` injecté par JavaScript.
- Interdiction de recréer des boutons, champs ou cartes sur chaque page. Utiliser uniquement les composants réutilisables de `components/ui/` et leurs classes communes.
- Tous les formulaires doivent partager la même structure, les mêmes états (erreur, attente, désactivé) et le même design, sur ordinateur et mobile.
- Réutiliser les icônes et les tokens du thème ; pas de couleurs, espacements ou tailles de composants redéfinis localement.
- Conserver les fonctionnalités, les menus, les libellés, les données et le comportement de navigation existants sauf demande explicite. Ne pas modifier les algorithmes de calcul des arbres ; les coordonnées géométriques propres au rendu restent des données de rendu, jamais un prétexte pour dupliquer le design.

## Périmètre et qualité
- Ne jamais toucher aux fichiers qui n’ont aucun rapport avec la demande en cours.
- Préférer une correction à la cause d’un problème, pas un empilement de correctifs CSS, de doublons ou de contournements.
- Tester comme un utilisateur : navigation, formulaires, retour arrière, défilement, lecture et écriture persistante, sur mobile (WebKit) et ordinateur ; pas uniquement des tests de syntaxe ou d’API.
- Avant de terminer n’importe quelle tâche, exécuter la commande de build (`npm run build`), les tests (`npm test`, `npm run test:browser`, et les tests d’intégration PHP/MariaDB via la CI). Si un test échoue, en identifier la cause et le corriger avant de répondre. Ne pas déclarer un test réussi sans l’avoir exécuté.
- Faire les tests d’écriture sur une base de test isolée ; préserver les données de production. Vérifier les assets déployés et l’absence de régression avant d’annoncer une mise en production.
