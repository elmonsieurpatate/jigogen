# v4 : audit et règles de présentation

## Audit (avant refonte)

| Constat | Où |
|---|---|
| Cinq feuilles de style et un bloc de 27 Ko dans la page, avec leurs propres couleurs et tailles | `v4/index.html`, `person.css`, `media.css`, `v4.css`, `systeme.css` |
| Boutons, tableaux, fenêtres et champs réécrits trois fois (`jg-`, `pf-`, `mx-`) | maquette d'origine |
| Deux jeux d'icônes et deux épaisseurs de trait | maquette (Lucide), application |
| Une douzaine de tailles de texte et neuf graisses | maquette |
| Onglets et boutons en graisse 700 autour de l'arbre | `css/composants.css` |
| Formulaires et dépôt de fichiers qui n'enregistraient rien | `person.js`, `media.js` |
| Actes, sources et médias tirés de listes différentes | `v4/donnees.js` |

## Règles

- **Composants** : ceux de l'application (`css/composants.css`, `js/ui/`). La v4 n'en redéfinit pas la structure.
- **Thème** : `v4/systeme.css` est le seul endroit qui écrit une couleur, une taille de texte, une graisse, un rayon ou une ombre.
- **Mise en place** : `v4/coque.css` ne fait que placer (menu, grilles, téléphone).
- **Documents** : `v4/pages/documents.js` sert les actes, les sources, la médiathèque, les notes et les onglets d'une fiche ; `v4/consulter.js` les ouvre tous de la même façon.
- **Arbre** : moteur, calculs et dessin inchangés ; `v4/ecran.js` monte les écrans de l'application.

## Ce qui reste dans l'ancienne présentation

La modification des fiches et des documents, l'administration, le partage, les imports et les sauvegardes s'ouvrent dans l'application actuelle.
