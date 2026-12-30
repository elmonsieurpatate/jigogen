# Refonte v2 : audit, architecture, direction

État : **trois prototypes à comparer** sur `/v2/`. L'application actuelle n'est pas modifiée.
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

## 3. Maquette complète sur `/v2/`

Les habillages Basecoat puis les trois prototypes d'écrans ont été refusés et supprimés. `/v2/` est
désormais **une seule application**, navigable en entier, sur une famille inventée. Rien n'est
enregistré ni envoyé (hors les tuiles OpenStreetMap de la carte, comme aujourd'hui).

- Ordinateur : navigation latérale rétractable, sélecteur d'arbre, recherche globale (Ctrl K),
  espace de travail, aperçu de la personne à droite de la liste.
- Téléphone : Accueil, Arbre, Personnes, Archives et Menu en bas ; le menu reprend toute la
  navigation ; les tableaux deviennent des listes.
- Arbre : `v2/arbre.html` appelle `ecranArbre` de l'application, sans copie ni modification des
  moteurs. Ses réglages sont gardés à part (`v2/js/stockage.js`).
- L'emplacement de chaque fonction existante est listé dans la page « Plan de la maquette ».

Demanderait du travail côté serveur : plusieurs arbres par compte, pistes et tâches saisies.

### Dossiers des notes et des médias

Arborescence à plusieurs niveaux avec [Pierre Trees](https://trees.software/) 1.5.0 (Apache-2.0),
regroupé en un seul fichier dans `v2/vendor/pierre-trees/` (licences à côté). Pas de React.
Pour le reconstruire : `esbuild` sur `export { FileTree } from "@pierre/trees"`, format ESM, minifié.
