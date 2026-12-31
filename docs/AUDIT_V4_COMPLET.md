# Jigo Tree V4 — audit fonctionnel, données, architecture et corrections

**31 décembre 2026 — audit de la branche V4 `claude/festive-mendel-e3fqbq`, commit `92469ca056ac31d0bcb9a343dcd0aea6ad6996f3`.** La version publique de `/v4/` a été comparée au code de cette branche. Les correctifs sont isolés dans une branche dédiée, pas dans celle de production. Les données utilisées dans les tests sont entièrement fictives. Aucun arbre réel, fichier utilisateur, réglage ou algorithme de disposition de l'arbre n'a été changé.

## 1. Verdict

Il ne s'agit pas d'un problème de thème ni d'une simple absence de media queries. Les anomalies les plus graves sont liées au modèle GEDCOM, à la perte de provenance des sources, à la gestion des écritures et à l'identité des éléments affichés. L'interface héritait aussi de comportements de la maquette : menus qui n'ouvrent pas la création annoncée, formulaires qui se réinitialisent, document plein écran sans bouton fermer sur téléphone, recherche qui ignore les transcriptions, pages de gestion incorporées dans des cadres.

Un score de production global ne serait pas honnête : accès authentifié à la V4 réelle, Safari/iPhone physique, MariaDB et restauration réelle n'ont pas été vérifiés. Les résultats ci-dessous distinguent la reproduction, la correction testée sur des données fictives et les risques identifiés statiquement.

## 2. Méthode et résultats avant correction

- Comparaison du HTML, CSS et scripts de la V4 déployée avec le dépôt. Pendant l'audit, cinq fichiers ont changé en ligne ; le second instantané correspondait à la branche de référence.
- **96 contrôles de mise en page** à 320/375/390/430/768/1280 px sur 16 écrans, puis **64** sur le deuxième instantané. Chromium mobile émulé, et bureau. Textes longs, noms composés, liens d'archives longs, fiches incomplètes, médias, notes, tâches.
- **15 scénarios fonctionnels** par instantané avec le véritable JavaScript/CSS V4 côté navigateur et un service API de test simulant réussite/refus. Pas de mutation de production.
- Moteur PHP 8.3 réel (environnement WebAssembly), GEDCOM synthétique, 30 assertions existantes et cas ciblés. Tests unitaires JS du dépôt et projection du GEDCOM.
- Le premier instantané faisait déborder dossiers/tâches jusqu'à 1495 px sur un écran de 320 px ; jusqu'à 1703 px sur une vue de 1280 px. La nouvelle CSS de Claude a corrigé ce débordement global dans les 64 mesures du deuxième instantané. Ne pas attribuer cette correction à cette branche. D'autres défauts restaient : titre comprimé à 46 px pour un libellé de 73 px, textes de documents 469 px tronqués à 150 px, édition d'une personne sans nom bloquée, cibles tactiles de 18–22 px, etc.

## 3. Registre des problèmes critiques et corrections

| ID | Priorité | Anomalie reproduite ou risque | Correctif proposé et critère |
|---|---|---|---|
| DATA-01 | P0 | `api/fiche_ops.php:parentsDefinir` acceptait un cycle A→B→A ; même personne autorisée comme père et mère. `dot_ops.php:relier` pouvait aussi accepter une relation impossible. | Vérification des ascendants itérative, refus explicite des doublons et cycles pour tous les chemins de création. Tests réels PHP. |
| DATA-02 | P0 | `enleverLigne` supprimait seulement la ligne FAMC ; les sous-balises PEDI, _FIABILITE, NOTE demeuraient sous NAME. | Supprimer le bloc GEDCOM entier. Les preuves individuelles des parents conservés sont transférées explicitement, pas une preuve familiale d'un autre couple. Tests ciblés. |
| DATA-03 | P0 | `maquette_ops.php:citationDefinir/citationRetirer` agissait sur le premier SOUR ou les supprimait tous. Avec PAGE 1 (naissance), PAGE 22 (décès), PAGE 100 (autre fiche), édition de 22 écrasait 1. | Identifiant de citation = porteur + source + occurrence, protégé par version. Une seule cote modifiée ou retirée. Métadonnées de registre partagées modifiables uniquement après confirmation explicite ; ne pas effacer l'objet source en retirant une citation. Tests PHP et modèle. |
| DATA-04 | P0 | Modification du type/source d'un événement supprimait le bloc et les PAGE, QUAY, DATA/TEXT. | Le type existant ne change pas implicitement ; seules les propriétés réellement modifiées sont écrites. Ajouter une autre source préserve les anciennes. Retrait ciblé depuis Sources et citations. |
| DATA-05 | P0 | Écriture sans identifiant de compte : si une autre session est ouverte avec même version et mêmes identifiants locaux, risque d'enregistrer au mauvais arbre. (Analyse statique, aucune tentative réelle.) | `modifier.php` exige le compte chargé + version ; les deux clients transmettent le compte. Contrôle d'en-tête des autres requêtes modernes, détection de changement de compte, propagation du jeton de partage dans les cadres, limitation des messages intercadres. Test MariaDB ajouté, à exécuter. |
| DATA-06 | P0 | Identifiant GEDCOM supprimé puis réutilisable ; tâches et classements du compte pourraient viser la nouvelle personne. | Réserver les identifiants supprimés dans HEAD sans pointeur. Tester suppression/création. Une restauration d'un ancien GEDCOM reste un cas à traiter séparément. |
| DATA-07 | P1 | 31 février, 29 février non bissextile et périodes inversées acceptées. | Validation côté JS et PHP ; dates partielles/estimées encore possibles. Ne pas renormaliser une date historique non modifiée. |
| DATA-08 | P1 | Parent/enfant/fratrie : fiabilité et commentaire saisis mais absents du payload ; une fiabilité globale de FAMC s'appliquait aux deux parents. | Opération de preuve dans le même lot que l'ajout, stockage _PARENT par identifiant, preuve affichée et conservée pour le parent restant. Fratrie sans parents visible. |
| DATA-09 | P1 | Réponse de mutation réussie suivie de panne de lecture présentée comme échec ; possibilité de recréer. | Distinguer enregistrement réussi et relecture échouée, bloquer les nouvelles écritures jusqu'au rechargement. Conflit de version/compte ou résultat réseau inconnu impose une réconciliation. Identifiant d’envoi GEDCOM et accusé transactionnel conservé sept jours, une seule nouvelle tentative sûre ; blocage si résultat restant incertain. Pour les lots multimédias, l’idempotence complète reste à renforcer. |
| DATA-10 | P1 | Import de fichier dans une fiche faisait upload, ajout GEDCOM, relecture puis détection du nouveau média par différence d'identifiants, puis rattachements séparés. | Le moteur renvoie la référence créée ; rattachement multi-personnes en lot atomique GEDCOM. Rangement et création de note avec contenu, classement et personnes dans la même transaction PHP. Prévalidation des formats et tailles ; erreur partielle annoncée explicitement. Upload + DB et opérations en lot sur plusieurs fichiers ne sont pas encore une transaction unique. |
| DATA-11 | P1 | Suppression de personne faisait des suppressions ligne par ligne dans FAM ; risquait d'effacer une famille ne comportant plus qu'une personne avec mariage, source ou note. | Retrait des blocs complets ; conserver les familles avec éléments documentaires. Sauvegarde préalable préexistante conservée. Vérifier les associations externes après restauration. |

## 4. Audit des parcours utilisateur

| Écran / parcours | Avant | Correction |
|---|---|---|
| Connexion, registration, accès partagé et premier arbre | La V4 renvoyait vers l'ancienne application si aucun arbre chargé ; lien de partage non conservé sur certaines navigations. | Porte d'entrée native V4 avec API existante, demande de compte validée par administrateur, accès visiteur, création arbre vide/import ; session et partage explicites. À tester sur une installation vierge. |
| Recherche globale et sélection de personnes | Homonymes indiscernables ; date/lieu/variantes omis dans le sélecteur. | Afficher naissance/décès, lieu, alias. Champ de recherche accent-insensible. Ne pas fusionner automatiquement des personnes. |
| Personnes / fiche / modification | Nom et prénom tous deux obligatoires même pour Inconnu ; formulaire HTML bloqué avant appel serveur. | Édition de fiches incomplètes, au moins l'un des deux à la création. Erreur métier dans le formulaire, saisie conservée. |
| Famille | Fratries sans parents invisibles ; preuves de filiation perdues. | Fratries et liens distincts ; vérification des relations avant écriture. Les filiations multiples/importées complexes ne sont pas écrasées sans action explicite. |
| Chronologie | Date impossible acceptée ; modifier une source pouvait supprimer la preuve ; une seule source affichée. | Dates validées, toutes les citations d'un événement visibles, modification limitée aux champs touchés. |
| Sources | Plusieurs citations fusionnées en une ; QUAY remplacée par « Référence indiquée » ; texte TEXT et DATA/TEXT ignorés ; lecteur ne pouvait pas ouvrir la source. | Catalogue avec nombre de citations/personnes ; liste de citations distinctes, contexte, cote, preuve, transcription. Fiche source lisible en mode visiteur. |
| Actes | Galerie sans dossier documentaire ; lien seul passait à l'ancienne application ; filtre ne couvrait pas les recensements/militaires. | Détail réunissant personnes, références, liens originaux, pièces, transcription, indication explicite des fichiers absents. Recherche par contenu et type dans la liste. Zoom dans la visionneuse. |
| Médiathèque / recherche | Saisie d'un mot présent seulement dans la transcription : 0 résultat ; OBJE lié par SOUR invisible dans la fiche. | Index incluant texte, lien, titre, chemin et associations directes ou par source/union. Filtre optionnel parents, conjoints, enfants, fratrie : le résultat indique par qui il est lié. Les liens indirects restent distincts des liens directs modifiables. |
| Dossiers | Arborescence se repliait après redessin mobile ; dossiers d'une personne indexés par position. | État ouvert conservé, dossiers identifiés par référence GEDCOM stable, anciennes URL numériques gérées ; rangement transactionnel des notes. |
| Notes / médias | Fermer masqué mobile ; renommage refusé réinitialisait la saisie ; note visiteur éditable malgré bouton de sauvegarde masqué. | Fermer visible, brouillon préservé et erreur dans la fenêtre, lecture seule vraiment non éditable. |
| Visionneuse | Pas de zoom explicite, balayage parfois déclenché par défilement/zoom ; aperçu PDF limité à 30 sans indication. | Boutons agrandir/réduire, geste horizontal distinct, lien original, nombre total annoncé, cache des miniatures borné. |
| Retour/naviguer | Retour depuis Chronologie quittait la fiche plutôt que l'onglet précédent ; URL directe relue après l'état historique numérique. | Onglets dans l'historique, hash prioritaire, vérification des identifiants, pas d'ouverture d'indice invalide. |
| Nouveau | Union, Acte, Source, Dossier média, Importer ouvraient seulement une liste. | Choix guidé d'une fiche puis ouverture du formulaire correspondant ; création dossier ou sélecteur de fichiers direct. |
| Tâches / recherche | Débordement important dans l'instantané initial ; erreur conserve la saisie dans la version de référence. | Contrôles de mise en page, texte long, accès par personne ; pas de régression des actions réussies. Maintenant lot proposition→tâche atomique ; refus laissé visible. |
| Arbre / carte / parenté / import / sauvegardes / administration | Cadres hérités, contexte de partage omis, dialogue à l'écran mobile et recherche fragile. | Contextes et messages vérifiés, garde sur vues inconnues, mêmes sélecteurs dans les cadres. **Les moteurs de calcul/placement de l'arbre et leurs bibliothèques ne sont pas modifiés.** |

## 5. CSS et qualité du code

Le fichier `v4/style.css` faisait environ 55 Ko avec les règles de nombreux écrans ; plusieurs modules de rendu étaient des chaînes HTML très denses (environ 42 Ko pour la médiathèque et 24 Ko pour la fiche). Au lieu de multiplier les surcharges, la feuille principale importe maintenant huit fichiers par responsabilité dans l'ordre initial : socle, navigation, accueil, personnes, recherches, médiathèque, visionneuse et cadres.

- Extraire le parseur de dates dans `v4/date.js` et la projection GEDCOM dans `v4/modele-v4.js`, testables sans DOM ; séparer les utilitaires/sanitisation média dans `media-util.js`.
- Supprimer les anciennes fonctions de prototype et le stockage IndexedDB de blobs inutilisé (données serveur uniquement). Ne pas introduire deux bibliothèques pour une fonction déjà couverte.
- Titre complet dans le contenu mobile au lieu de le comprimer entre cinq boutons ; textes des vignettes lisibles, boutons tactiles plus grands ; fermeture de document accessible ; formulaire avec zone centrale défilante, pied et hauteur visible (clavier), piège clavier/fermeture Escape, texte de formulaire à 16px.
- Pas de changement de couleurs arbitraire, de moteur d'arbre, de structure des données historiques importées, ni de remplacement massif de framework.
- À poursuivre : isoler le rendu des formulaires et de la médiathèque de la coordination d'état ; éviter le remplacement intégral de `innerHTML` à chaque action, éviter les observateurs DOM globaux, sauvegarder les brouillons par identifiant stable. Le découpage actuel réduit des responsabilités mais ne constitue pas une réécriture complète.

## 6. Vérification et critères impératifs avant déploiement

### Exécuté

- Suite JS existante `npm test` passée (le test PHP intégré est ignoré lorsque le binaire PHP CLI est absent ; exécuté séparément).
- Moteur PHP 8.3 : **30 assertions existantes + 26 nouvelles** réussies sur données fictives. Régressions sur calendrier, cycles, parent distinct, conservation de preuve, citation exacte, retrait ciblé, média multi-association, non-réutilisation d'ID.
- JS : **13 assertions calendrier + 8 assertions projection** (source/fiabilité/pages, fratrie, associations indirectes).
- Au navigateur : reproductions et retests sur 16 écrans, aux tailles 320/390/768/1280 ; parcours d'édition d'une personne normale/incomplète, erreur d'édition conservée, création, homonymes, retour onglets, consultation/édition note, erreur de renommage, recherche transcription, dossier, sélection lot, tâche et lecture seule. La dernière version du site avant correctif avait déjà éliminé les débordements de page ; les défauts de saisie, fermeture et recherche ont été reproduits puis corrigés.
- Entrée réelle `v4/index.html` servie localement avec API de lecture fictive. Écrans inclus via cadres ouverts en 390/1280 px ; jeton de partage trans­mis à la lecture des médias et de l'arbre du cadre. Sources et données affichées via le vrai chargeur, non via le modèle de la seule maquette.
- Aucun test n'a enregistré sur le site.

### À exécuter avant publication (barrières de sortie)

1. `npm run verifier` **dans une instance jetable avec PHP, MariaDB, sessions et stockage réel**. Le runner contient les tests d'intégration de droits et de concurrence ; le test ajouté attend 401 pour un compte différent. Déployer PHP et clients ensemble : l'ancien client en cache qui ne transmet pas le compte doit être rechargé.
2. Sur un iPhone Safari en portrait/paysage : saisir un texte multiligne, ouvrir clavier, coller un long permalien, enregistrer/annuler ; zoomer l'acte, fermer, revenir, tester déconnexion et partage.
3. Parcours membre/admin/visiteur : nouvelles demandes approuvées/refusées, import GEDCOM + ZIP, affichage de l'arbre vide, vues de l'arbre conservées, partage protégé, personnes vivantes masquées, médias privés non accessibles, changement de compte entre deux onglets. Test serveur d'atomicité et de droits, pas seulement vérification des boutons.
4. Jeu de données plus large : homonymes, parents inconnus, remariages, sources à plusieurs événements, alias, GEDCOM avec champs non standards, documents longs et PDF de 31+ pages. Export avant/après, assertion qu'aucune donnée non touchée n'a changé. Comparer les coordonnées des arbres avant/après avec le même fichier.
5. Tests import/rangement avec erreur au 2e fichier, réponses perdues après acceptation, double-clic, réseau coupé, restauration d'un ancien GEDCOM et pièces associées. Pas de retry aveugle : idempotence GEDCOM par identifiant de mutation ; journal par fichier et idempotence de tous les uploads encore nécessaires.
6. Éliminer les défauts restants d'accessibilité (annonces de changements, contrôle tactile de toutes les cibles et lecture clavier/VoiceOver), audit de confidentialité du serveur et mesure de charge sur 400+ personnes et milliers de fichiers.

### Règles à conserver

- Sauvegarde avant toute opération destructrice ; aucun déploiement automatique de cette branche. Une seule source de vérité pour le GEDCOM et les citations, pas de copie silencieuse.
- Corriger une régression avec un test qui échoue avant et passe après, pas avec une nouvelle règle CSS de rattrapage.
- Un parcours annoncé fonctionne jusqu'au retour du serveur. En cas d'incertitude indiquer ce qui est enregistré, non enregistré, ou à vérifier.
- Ne pas déclarer « tous les bugs résolus » tant qu'une matrice réelle de validation n'est pas passée. Les preuves ci-dessus justifient un lot important de corrections à relire et valider avant production, pas une certification complète du site.

### Reproduire les tests navigateur

Sur une copie de travail (jamais sur l'arbre réel) :

```sh
npm ci
npm test
npm run verifier
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node tests/v4-browser.cjs
node tests/v4-integration.cjs
```

Le navigateur V4 (fixture fictive) a terminé les **64 vérifications de tailles et 15 scénarios** sans erreur JavaScript et sans débordement horizontal du viewport. Les asserts couvrent notamment l'inconnu, les homonymes, le retour de l'onglet, le bouton fermer, la saisie après erreur, la recherche de transcription, la protection des notes privées et la création de source depuis le menu Nouveau. Les tests de calendrier côté PHP et JS sont indépendants du service API simulé. Le test CSS empêche les répétitions exactes de sélecteurs hors media queries. Les écrans intégrés sont testés avec un serveur HTTP local en lecture seule ; cela ne prouve pas les droits et écritures en base réelle.

La configuration GitHub Actions proposée n'a aucun accès de déploiement et n'utilise aucune donnée de production.
