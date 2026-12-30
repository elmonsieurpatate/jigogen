# Refonte v2 : audit, architecture, direction

État : **maquettes à valider** sur `/v2/`. L'application actuelle n'est pas modifiée.
Les arbres (calculs, disposition, liens, rendu) ne sont pas touchés.

## 1. Inventaire

- 21 entrées de menu : Vue d'ensemble, Arbre (7 vues), Carte, Personnes, Bibliothèque, Notes,
  GEDCOM (Sauvegardes, Exporter, Rattacher, Importer), Qualité, Partage, Mon compte, Paramètres,
  Administration (Membres, Arbres, Accès, Vues, Assistant Dot, Sauvegarde complète), Connexion.
- Tiroir fiche, tiroir document, édition de fiche, note, pages `dot.html` et `installer.html`.
- 7 feuilles CSS (41 Ko), 11 thèmes, 17 tailles de texte différentes, composants maison
  (`js/ui/`), écrans en chaînes HTML (`js/ecrans/`).

Mesures (navigateur, arbre de test de 94 personnes) : aucun débordement horizontal de 320 à 1440 px ;
à 390 px, la majorité des cibles tactiles font moins de 44 px (Personnes 41 sur 65, Arbre 14 sur 14,
Membres 23 sur 23) ; 13 défauts de contraste sur Personnes, 1 sur l'accueil ; pas de titre de niveau 1
sur Arbre, Bibliothèque et Notes.

## 2. Notes sur 100

| Domaine | Note | Pourquoi |
|---|---|---|
| Ergonomie | 45 | Trois rangées de filtres avant le premier document ; « Ajouter » en double sur Personnes ; le « + » de l'en-tête ajoute une personne même dans Notes. |
| Design | 40 | Cartes dans des cartes, dégradés, badges à chaque ligne (3 par personne), gros boutons. |
| Navigation | 40 | 21 entrées ; quatre entrées « GEDCOM » pour une page ; six pages d'administration ; deux recherches sur le même écran. |
| Mobile | 50 | Rien ne déborde, mais petites cibles, onglets de l'arbre coupés, filtres qui prennent 40 % de l'écran. |
| Accessibilité | 60 | Libellés présents ; contrastes et titres en défaut ; résumés « ▶ » peu visibles. |
| Cohérence | 40 | Bibliothèque, médias d'une fiche et Notes sont trois explorateurs différents. |
| Maintenabilité | 65 | Modules clairs et testés, mais `pages.css` monolithique et composants maison. |

## 3. Bibliothèque de composants

| | Basecoat UI 1.5 | Franken UI 2.1 | Web Awesome 3 |
|---|---|---|---|
| Forme | classes CSS + petit JS natif | UIkit + Tailwind | composants web |
| Sans compilation | oui (CSS prêt, ~40 Ko compressé) | oui, mais ~1 Mo de CSS et JS | oui, 15 Mo de distribution |
| Thèmes | variables shadcn, clair et sombre, 8 styles | variables | variables, offre Pro payante |
| Licence | MIT | MIT | MIT (partie libre) |

**Choix : Basecoat UI**, auto-hébergée dans `v2/vendor/`. HTML ordinaire, adapté au PHP et au
JavaScript natif, sans React. Icônes : Lucide (ISC), seules celles utilisées.

## 4. Architecture proposée

- **Cinq entrées** : Arbre, Documents, Personnes, Notes, Plus. Barre du bas sur téléphone.
- **Une recherche** globale (personnes, documents, notes) ; Ctrl K au clavier.
- **Un « Ajouter »** contextuel : il ajoute ce que montre l'écran.
- **Plus** : Accueil et recherches à faire, Carte, Données (importer, exporter, sauvegarder,
  rattacher, qualité : une page à onglets), Partage, Compte et apparence, Administration (une page).
- **Documents** : liste groupée tout de suite ; filtres dans un panneau ; filtres actifs toujours
  visibles et retirables ; chaque ligne dit s'il y a un scan, un lien, une transcription.
- **Fiche** : essentiel, vie en frise, famille, documents, puis notes.
- **Code** : jetons (`css/jetons.css`), charpente, pages ; données lues par les modules existants.

## 5. Les trois directions (menu « Maquette » sur `/v2/`)

- **A · Atelier** : neutre et dense, barre latérale, trois colonnes. Style Linear.
- **B · Carnet** : papier et empattements, navigation en haut, une colonne. Style Notion.
- **C · Natif** : grands titres, listes en cartes, rail d'icônes. Style iOS.

Recommandation : **A**, la plus rapide à parcourir avec 290 documents.

## 6. Limites des maquettes

Lecture seule ; « Modifier » ouvre l'application actuelle. Trois écrans (Documents, fiche, Notes).
L'édition, l'import, l'administration et la migration viennent après validation.
