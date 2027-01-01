# Accès de l'assistant (Dot) à JigoGen

Dot agit **à la place du propriétaire sur les données** : arbre (y compris les
retraits), scans, médiathèque et ses dossiers, notes, dossiers de recherche,
pistes et tâches. Il ne touche ni aux comptes, ni aux sauvegardes, ni au mot
d'accès, ni au partage, et ne remplace pas l'arbre par un autre fichier. Rien de
ce qu'il fait n'est définitif : l'arbre est sauvegardé et l'opération annulable,
le reste passe par la corbeille. Aucun secret ni donnée familiale ne doit être
écrit dans ce dépôt.

**Consigne à Dot** : avant de retirer ou de supprimer quelque chose, le dire à
Julien et attendre son accord.

Adresse du site : `https://jigogen.turnjoy.dev`

## 1. Obtenir et retirer l'accès (Julien)

1. Se connecter au site, puis ouvrir Administration › **Assistant Dot**.
2. **Créer l'accès** : l'identifiant, le mot de passe et la clé d'API
   s'affichent **une seule fois**. Les confier à Dot par un canal privé.
3. **Couper l'accès** bloque immédiatement la clé et les sessions ouvertes.
   **Nouveau mot de passe et nouvelle clé** remplace les anciens.

## 2. Se connecter (Dot)

**Par le navigateur** : ouvrir `/dot.html`, saisir identifiant et mot de passe.
La session dure au plus 30 jours. La page permet de chercher, mettre à jour,
envoyer un fichier et relire l'historique.

**Par l'API** : `/api/dot.php`, avec l'en-tête `Authorization: Bearer <clé>`
(ou `X-Dot-Token: <clé>` si le premier n'arrive pas).

```bash
curl -s -H "Authorization: Bearer $DOT_KEY" https://jigogen.turnjoy.dev/api/dot.php
```

## Catégorie d'une fiche individuelle

`personne.categorie` change uniquement la catégorie d'un INDI existant (`id`, `categorie`: `entourage` ou `famille`) sous le contrôle de version habituel. La personne de référence et toute personne liée à une famille doivent rester dans l'arbre. L'opération réversible conserve événements, sources, médias, notes, identifiant et dossier de recherche rattaché. Aucune parenté n'est créée ni retirée. `personnes` indique la catégorie ; l'export GEDCOM complet conserve le marqueur `_JIGO_ENTOURAGE Y`. Demander l'accord de Julien avant une telle bascule.

## 3. Lire

| Requête | Réponse |
|---|---|
| `GET /api/dot.php` | nombres de personnes, familles, sources |
| `?action=personnes&q=essai 1900` | recherche (tous les mots, sans accents) |
| `?action=fiche&id=@I1@` | champs, lignes GEDCOM, familles, sources et médias liés |
| `?action=sources` | toutes les sources |
| `?action=export` | l'arbre complet (.ged) |
| `?action=media&p=media/xxx.jpg` | un fichier |
| `?action=historique` | les mises à jour faites par Dot |

## 4. Mettre à jour

Toujours : **chercher** (éviter les doublons), **vérifier**, **appliquer**,
**relire la fiche**.

Dans la page : coller la liste dans « Opérations », **Vérifier**, puis
**Appliquer**. Par l'API :

```bash
curl -s -X POST -H "Authorization: Bearer $DOT_KEY" -H "Content-Type: application/json" \
  -d '{"verifier":true,"operations":[{"op":"personne.modifier","id":"@I1@","champs":{"profession":"Sabotier"}}]}' \
  https://jigogen.turnjoy.dev/api/dot.php
```

La réponse de vérification donne `version`. Pour appliquer, transmettre `"verifier": false`, la **même version**, et `"mutation": "…"` contenant 32 caractères hexadécimaux générés aléatoirement (par ex. `openssl rand -hex 16`). Garder ce même identifiant lors d’une réponse réseau perdue : la seconde requête reçoit le même accusé au lieu de créer un doublon. Une version différente est refusée : relire et vérifier. Une liste passe **en entier
ou pas du tout** (200 opérations au plus). `ref` nomme un élément créé pour le
réutiliser plus loin dans la même liste.

```json
[
  {"op":"personne.creer","ref":"anne","champs":{"prenom":"Anne","nom":"Essai","nom_naissance":"Modele","sexe":"F",
     "naissance":{"date":"3 MAY 1875","lieu":"Ville Fictive"}}},
  {"op":"famille.creer","ref":"fam","femme":"anne","enfants":["@I1@"]},
  {"op":"famille.modifier","id":"fam","champs":{"mariage":{"date":"1899","lieu":"Ville Fictive"}}},
  {"op":"famille.lier","famille":"fam","role":"mari","personne":"@I2@"},
  {"op":"source.creer","ref":"acte","titre":"Acte fictif","auteur":"Mairie fictive","depot":"Archives fictives",
     "note":"Cote 0 E 0","lien":"https://example.org/acte"},
  {"op":"citation.ajouter","cible":"anne","sur":"BIRT","source":"acte","page":"vue 2","certitude":3,
     "transcription":"Texte recopié de l'acte."},
  {"op":"evenement.ajouter","cible":"anne","type":"RESI","date":"1921","lieu":"Ville Fictive","description":"Recensement."},
  {"op":"note.ajouter","cible":"anne","texte":"À vérifier : date du décès."},
  {"op":"lien.ajouter","cible":"anne","url":"https://example.org/p.pdf","titre":"Dossier","description":"Consulté le …"},
  {"op":"media.decrire","id":"@O1@","titre":"Acte de naissance","description":"Vue 2."},
  {"op":"memo.ajouter","cible":"anne","titre":"Explications","texte":"Texte libre, sur plusieurs lignes."}
]
```

- Champs d'une personne : `prenom`, `nom`, `nom_naissance`, `sexe` (M, F, U),
  `naissance.date`, `naissance.lieu`, `deces.date`, `deces.lieu`, `deces.cause`,
  `profession`, `decede`.
- Parent inconnu (carte visible, sur fond orangé) : créer une personne avec
  `"prenom":"Inconnu"` sans `nom`, puis la lier comme père ou mère. Par exemple
  `{"op":"personne.creer","ref":"x","champs":{"prenom":"Inconnu","sexe":"M"}}`
  puis `{"op":"famille.creer","mari":"x","enfants":["@I1@"]}`. Si l'enfant a déjà
  une famille de parents, utiliser `famille.lier` sur celle-ci (rôle `mari`).
- Dates au format GEDCOM : `12 JAN 1919`, `JAN 1919`, `1919`, `ABT 1919`,
  `BEF 1920`, `BET 1918 AND 1920`.
- `certitude` : 0 non fiable, 1 douteuse, 2 probable, 3 prouvée.
  `sur` : `BIRT`, `DEAT`, `MARR` ou un type d'événement ; sans `sur`, la
  citation porte sur la fiche.
- Événements : BAPM, CHR, BURI, CREM, RESI, CENS, OCCU, EDUC, EMIG, IMMI, NATU,
  RETI, EVEN, DIV, ENGA.
- **Remplacer une valeur déjà remplie** exige de la citer, sinon c'est refusé :
  `{"op":"personne.modifier","id":"@I1@","champs":{"naissance.date":"1901"},"ancien":{"naissance.date":"1900"}}`.
  Ne le faire que si une source le justifie ; en cas de doute, ajouter une note.
- Un lien non prouvé se signale par une note et une certitude basse.

### Rattacher un scan, une transcription et un lien à un même acte

Un acte est une **source** (`@S…@`). Ce qui est rattaché à la source apparaît
avec lui dans la Bibliothèque ; la note d'une fiche, elle, n'est jamais
considérée comme le texte d'un acte.

```json
[
  {"op":"source.transcrire","source":"@S1@","texte":"Texte intégral recopié de l'acte."},
  {"op":"lien.ajouter","cible":"@S1@","url":"https://example.org/registre","titre":"Registre en ligne"},
  {"op":"media.rattacher","id":"@O1@","source":"@S1@"}
]
```

- `source.transcrire` : une transcription par source. La remplacer exige de
  recopier l'actuelle dans `ancien`.
- `media.rattacher` : pour un fichier déjà présent sur une fiche.
- Pour envoyer un nouveau scan sur l'acte : section 5 avec `cible=@S1@`.
- La source doit être citée sur la personne (`citation.ajouter`) pour que l'acte
  lui soit rattaché.

## 5. Envoyer un scan, une photo ou un PDF

Page `/dot.html`, partie 3 ; ou :

```bash
curl -s -X POST -H "Authorization: Bearer $DOT_KEY" \
  --form-string cible=@I1@ --form-string "titre=Acte fictif" --form-string "description=Vue 2" \
  -F file=@acte.pdf https://jigogen.turnjoy.dev/api/dot.php
```

`cible` est une personne, une famille ou une source (`@S1@`). JPEG, PNG, WebP, GIF ou PDF, 10 Mo au
plus. Garder `--form-string` pour `cible` : avec `-F`, curl lirait un fichier.

## 6. Vérifier le résultat

1. La réponse liste ce qui a été fait (`resume`) et les identifiants créés (`ids`).
2. Relire `?action=fiche&id=…` (ou la recherche de la page).
3. `?action=historique` montre la mise à jour et son numéro.

Erreurs : `401` accès refusé ou coupé ; `422` opération refusée (le `message`
dit laquelle, rien n'est enregistré) ; `413`/`415` fichier trop gros ou refusé.

## 7. Sauvegardes et annulation (Julien)

- Avant chaque enregistrement, une copie « avant-dot » apparaît dans
  **GEDCOM > Sauvegardes** (20 gardées).
- Administration › **Assistant Dot** liste les mises à jour et permet de les
  **annuler**, de la plus récente à la plus ancienne. Si l'arbre a été modifié
  depuis, l'annulation est refusée pour ne rien écraser.
- Si l'application est ouverte pendant que Dot écrit, elle demande de recharger
  au prochain enregistrement : choisir **Recharger**.

## Notes de recherche

La page « Notes » du site (dossiers et textes, privée, hors GEDCOM). Dot peut
lire, créer, compléter, réécrire et ranger ; il ne peut rien supprimer. Sur
`dot.html`, section 4 ; par l'API :

```json
{"note":{"action":"creer","dossier":true,"titre":"Famille Essai"}}
{"note":{"action":"creer","parent":3,"titre":"Pistes","texte":"Paragraphe.\n\nAutre paragraphe."}}
{"note":{"action":"ajouter","id":4,"texte":"Complément à la fin."}}
{"note":{"action":"modifier","id":4,"version":2,"contenu":"<h2>Titre</h2><p>Texte <b>gras</b></p>"}}
{"note":{"action":"deplacer","id":4,"parent":null}}
```

- Lecture : `GET api/dot.php?action=notes`, puis `?action=note&id=4`.
- `texte` : texte simple. `contenu` : HTML (titres h2-h4, gras, italique,
  listes, citations, liens https) ; le reste est retiré.
- `modifier` exige la `version` lue : si elle a changé, relire la note.
- Pièce jointe : envoi multipart avec `cible` = `note:4`. Si `note:4` est une
  note, le fichier est inséré à la fin ; si c'est un dossier, il y est rangé tel
  quel. Dans la liste, `dossier` vaut 1 (dossier), 2 (fichier) ou 0 (note) ;
  les dossiers peuvent s'imbriquer (`parent`).
- Le propriétaire peut revenir au texte d'avant la dernière intervention de Dot
  tant qu'il n'a pas modifié la note.

## Retirer et corriger (mêmes droits que le propriétaire)

Dans la liste `operations`, en plus de la section 4 :

| Opération | Champs |
|---|---|
| `personne.supprimer` | `id` |
| `fiche.definir` | `id`, `champs` (ceux de la section 4), `alias`, `domicile`, `generation`, `sosa`, `certitude`, `resume` : remplace sans `ancien` |
| `evenement.definir` | `cible`, `type`, `date`, `lieu`, `details`, `certitude`, `nom` (si EVEN), `rang` (absent : nouveau) |
| `evenement.retirer` | `cible`, `type`, `rang` (0 : le premier) |
| `parents.definir` | `id`, `pere`, `mere` (vide : aucun) |
| `fratrie.ajouter` | `id`, `autre` |
| `union.definir` | `famille`, `champs` : `mariage.date`, `mariage.lieu`, `divorce`, `divorce.date` |
| `union.retirer` | `famille` (sans enfants) |
| `lien.definir` | `famille`, `enfant` (filiation), `certitude`, `note` |
| `citation.definir` | `cible`, `titre`, `source`, `genre`, `date`, `depot`, `url`, `cote`, `note` |
| `citation.retirer` | `cible`, `source` |
| `media.lier` | `id` (@O…@), `personnes` (la liste complète) |
| `media.definir` | `id`, `titre`, `note` |
| `media.retirer` | `cible`, `media` |
| `portrait.definir` | `id`, `chemin` (photo déjà envoyée ; vide : retirer) |
| `note.remplacer` | `cible`, `texte` |

## Médiathèque et dossiers

`GET ?action=mediatheque` donne les médias de l'arbre (`cle` `o@O3@`), les notes
et leurs dossiers (`n12` = note, fichier ou dossier 12) et le classement.

- Créer ou renommer un dossier : `note.creer` avec `"dossier": true`,
  `note.modifier` avec `titre` et `version`.
- Ranger un dossier, un texte ou un fichier joint : `{"note":{"action":"deplacer",…}}`.
- Ranger n'importe quel document, le mettre à la corbeille ou l'en sortir :

```json
{"classer":[
  {"cle":"o@O3@","dossier":"note-12"},
  {"cle":"n14","corbeille":true},
  {"cle":"n15","personnes":["@I1@","@I2@"]}
]}
```

  `dossier` : `note-12` (dossier 12), `p:@I1@` (dossier d'une personne),
  `research`, `unclassified`, `type-naissance`… ou `null` (place d'origine).
- Envoyer un fichier dans un dossier : multipart avec `cible=note:12`.

Les documents d'une enquête sont rangés dans « Dossiers » (adresse stable
`enquete-<id>`, l'identifiant du dossier de suivi). Les sous-dossiers restent
des dossiers de notes ordinaires (`note-<id>`). Un document créé dans cet
espace ne reçoit **aucune personne automatiquement**, même si l'enquête porte
sur quelqu'un. Les anciens classements et associations restent inchangés.
Leur recherche ne mélange pas les nouveaux documents indépendants avec
la médiathèque personnelle. Une enquête retirée du suivi conserve les
documents classés dans son adresse d'origine.

## Dossiers de recherche, pistes et tâches

`GET ?action=suivi`, puis `{"suivi": {…}}` :

```json
{"suivi":{"action":"creer","genre":"dossier","titre":"Question fictive","personne":"@I1@"}}
{"suivi":{"action":"creer","genre":"piste","parent":1,"titre":"Registre à dépouiller"}}
{"suivi":{"action":"creer","genre":"tache","parent":1,"titre":"Écrire à la mairie","echeance":"2027-02-01"}}
{"suivi":{"action":"modifier","id":3,"statut":"fait"}}
{"suivi":{"action":"supprimer","id":3}}
```

`statut` : `a_faire`, `en_cours`, `fait` (`ignore` : suggestion écartée). `supprimer` met à la corbeille ;
`restaurer` l'en sort.

## Entourage : personnes de recherche distinctes de l'arbre

GET `?action=entourage` retourne `entourage`, les profils privés du propriétaire (y compris les profils archivés). Aucun ne figure dans les statistiques ou l'export GEDCOM. La sauvegarde complète ZIP inclut leur registre ; le format ancien reste restaurable.

POST d'un objet `entourage` avec `action` :

```json
{"entourage":{"action":"creer","versionArbre":1,"prenom":"Jeanne","nom":"Exemple","lien":{"personne":"@I1@","dossier":null,"type":"voisin","date":"1866","lieu":"Exemple","certitude":"atteste","source":null,"media":null,"notes":"Présence sur un recensement"}}}
```

- Pour compléter : `{"entourage":{"action":"modifier","id":1,"version":1,"metier":"Domestique","domiciles":"1866 : lieu","notes":"..."}}`. Champs facultatifs : prénom, nom, naissance, décès, métier, domiciles et notes (noms techniques `prenom,nom,naissance,deces,metier,situation,domiciles,notes`).
- Pour ajouter ou modifier un lien : `lien.ajouter` / `lien.modifier` avec id, version, objet lien (et index numérique de l'observation à modifier). `lien.retirer` avec index retire une observation, pas la fiche.
- Lien : une personne de l'arbre `personne` (INDI) OU un autre profil hors arbre `proche` (id numérique) ; dossier facultatif, ou dossier seul. Type parmi cohabitant, employeur, domestique, voisin, temoin, parrain, marraine, parent, enfant, conjoint, frere_soeur, autre. Type familial = déclaration de recherche, pas une filiation créée. Certitude : atteste / probable / a_verifier. Source existante (SOUR), média existant (OBJE), date/période, lieu et notes facultatifs.
- `archiver` / `restaurer` conservent les données. `rattacher` avec `personne` (INDI existant ou null) rapproche seulement l'identité ; ne crée aucun individu, événement, filiation, copie de document.
- Les modifications exigent id et version relus ; un lien ou rattachement à une référence GEDCOM exige aussi `versionArbre` (version courante de GET dot.php), pour éviter un identifiant devenu périmé. Conflit HTTP 409. Situation familiale : vide, celibataire, marie, veuf, divorce, separe ou autre. La réponse contient `element`, la fiche mise à jour. Pour éviter des rapprochements erronés, les références sont détachées au remplacement de l'arbre et les libellés historiques conservés. Toujours citer les preuves, ne pas déduire une filiation.

### Fiches d’entourage autonomes et intégration à l’arbre

- `creer` peut omettre `lien` : une fiche indépendante, hors GEDCOM, est alors créée. `sexe` (`M/F/U/''`), `nomNaissance`, `alias`, `vie` (`vivant/decede/''`), `lieuNaissance`, `lieuDeces`, `certitudeIdentite`, `certitudeNaissance`, `certitudeDeces` sont facultatifs. Les certitudes sont `atteste`, `probable`, `a_verifier` (par défaut). `sourceNaissance` et `sourceDeces` référencent un SOUR existant, avec `versionArbre` obligatoire pour associer une source.
- Les nouveaux champs de date acceptent notamment `06/01/1838`, `1838-01-06`, `1838`, `vers 1838`, `entre 1838 et 1840`, `de 1838 à 1840` ou GEDCOM correspondant. Les anciens libellés libres restent stockés et modifiables s'ils sont conservés à l’identique ; une nouvelle date doit être valide. Une date inconnue est vide.
- `{"entourage":{"action":"integrer","id":1,"version":1,"versionArbre":12}}` crée explicitement un INDI et le rattache à la fiche de recherche, sous transaction et verrou. Les dates interprétables et champs d’identité, certitudes et sources de faits sont repris ; les observations, notes et documents restent accessibles dans Entourage. Aucun FAM, lien de parenté ou suppression. Un profil déjà intégré ne peut être promu de nouveau. `rattacher` avec `personne:null` retire uniquement le rapprochement, jamais la personne de l’arbre. Une personne reliée à sa famille ne doit pas être convertie ou supprimée implicitement.

### Plusieurs arbres

Sans sélection, la clé Dot conserve l’arbre principal historique. `GET api/dot.php?action=espaces` liste les arbres appartenant au propriétaire de cette clé. Pour une requête ciblée, préciser `X-Dot-Tree: <id>` (ou `?arbre=<id>`), sur **chaque requête**. Une portée inaccessible est refusée, jamais remplacée par l’arbre principal. La création d’un arbre vide nommé se fait avec `POST {"espace":{"action":"creer","nom":"Nom"}}`, uniquement à la demande du propriétaire. Ne pas déplacer de données existantes ni deviner les identifiants.
