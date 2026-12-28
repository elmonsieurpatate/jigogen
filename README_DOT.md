# Accès de l'assistant (Dot) à Jigo Tree

Dot peut **lire, ajouter et corriger** les données généalogiques et **déposer des
scans**. Il ne peut rien supprimer, ni remplacer l'arbre, ni toucher aux comptes,
aux sauvegardes ou au mot d'accès. Aucun secret ni donnée familiale ne doit être
écrit dans ce dépôt.

Adresse du site : `https://genea.turnjoy.dev`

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
curl -s -H "Authorization: Bearer $DOT_KEY" https://genea.turnjoy.dev/api/dot.php
```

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
  https://genea.turnjoy.dev/api/dot.php
```

Avec `"verifier": false` (ou sans), c'est enregistré. Une liste passe **en entier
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
  -F file=@acte.pdf https://genea.turnjoy.dev/api/dot.php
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
