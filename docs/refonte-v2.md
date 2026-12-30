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

## 3. Démarche retenue : page blanche

Les premières maquettes (Basecoat UI, trois habillages d'une même organisation) ont été refusées et
supprimées : changer de bibliothèque ne change ni la densité ni l'organisation. Les trois prototypes
ne reprennent rien de l'interface actuelle et ne partagent qu'une famille inventée
(`v2/commun/donnees.js`). Sans bibliothèque de composants : HTML, CSS et modules ES.

| | A · `revue/` | B · `etabli/` | C · `poche/` |
|---|---|---|---|
| Idée | la famille se lit | un poste de travail | on circule de carte en carte |
| Navigation | 3 rubriques en tête | rail / barre basse, palette Ctrl K | pile d'écrans, colonnes sur ordinateur |
| Documents | index par décennie | tableau triable + inspecteur | photothèque, glisser d'un acte à l'autre |
| Fiche | biographie annotée de ses preuves | matrice faits / preuves | en-tête, frise, onglets |
| Notes | journal daté | liste + éditeur, cases | murs de cartes, ajout rapide |

Rien n'est enregistré : les cases cochées et les notes saisies disparaissent au rechargement.
L'arbre n'est dessiné dans aucun prototype ; ses moteurs ne sont pas touchés.
