/** Compte et préférences, plus le plan de la maquette. */
import { personnes } from '../donnees.js';
import { etat } from '../etat.js';
import { btn, esc, ic, lignes, rangee, section, segments, titre } from '../ui.js';
import { page } from './gestion.js';

const reglage = (nom, detail, action) => rangee({ nom, detail, apres: action });
export const compte = () => page('Compte et préférences', etat.role === 'visiteur' ? 'Vous consultez avec le mot d’accès' : 'admin@exemple.fr',
  section('Apparence', lignes([reglage('Thème', 'Gardé sur cet appareil', segments('theme', [['clair', 'Clair'], ['sombre', 'Sombre']], etat.theme))]))
  + section('Mon arbre', lignes([reglage('Moi', 'Le point de départ de l’arbre', `<select class="saisie filtre" data-action="avis" aria-label="Moi">${personnes.map(p => `<option${p.id === 'louis' ? ' selected' : ''}>${esc(p.complet)}</option>`).join('')}</select>`)]))
  + (etat.role === 'visiteur' ? section('Compte', lignes([reglage('Se connecter', 'Pour modifier et garder vos notes', btn('Connexion', 'data-action="connexion"'))]))
    : section('Sécurité', lignes([reglage('Mot de passe', '10 caractères au moins', btn('Changer', 'data-action="mdp"')), reglage('Déconnexion', 'Sur cet appareil', btn('Se déconnecter', 'data-action="connexion"'))]))
      + section('Zone sensible', lignes([reglage('Supprimer mon compte', 'Arbre, photos et notes effacés définitivement', btn('Supprimer…', 'data-action="supprimer-compte"', 'nu danger'))])))
  + section('Voir la maquette en tant que', lignes([reglage('Rôle', 'Le menu s’adapte', segments('role', [['admin', 'Admin'], ['membre', 'Membre'], ['visiteur', 'Visiteur']], etat.role))])));

/** Chaque fonction de l'application actuelle, et son unique emplacement ici. */
const PLAN = [
  ['Accueil', [['Chiffres, naissances par période, à faire, ajouts récents', '#accueil']]],
  ['Arbre', [['Sept modes : Arbre 1, 2, 3, Temps, Force, 3D, Parenté', '#arbre'], ['Filtres et couleurs, masquer des branches, partir d’une personne', '#arbre'], ['Export PDF et SVG, centrer, zoomer', '#arbre']]],
  ['Personnes', [['Liste, recherche, filtres et tris', '#personnes'], ['Fiche : informations, famille, chronologie, médias', '#personnes/jean'], ['Ajouter, modifier, supprimer, unions, vivant ou décédé', '#personnes/jean'], ['Familles (nouvelle vue)', '#familles']]],
  ['Lieux', [['Carte et tableau des lieux', '#lieux']]],
  ['Archives', [['Bibliothèque : filtres par personne et proches, transcription, liens', '#actes'], ['Photos et fichiers', '#medias'], ['Sources (nouvelle vue)', '#sources']]],
  ['Recherche', [['Notes en dossiers, texte mis en forme, liens', '#notes'], ['Pistes (nouveau)', '#pistes'], ['Tâches saisies et échéances (nouveau)', '#taches']]],
  ['Gestion', [['Lien de partage, protection des vivants', '#partage'], ['Import, export GEDCOM et .zip, rattacher un proche', '#echange'], ['Sauvegardes de l’arbre', '#sauvegardes'], ['Qualité des données', '#qualite']]],
  ['Administration', [['Membres', '#admin/utilisateurs'], ['Inscriptions à valider', '#admin/inscriptions'], ['Mot d’accès et visibilité', '#admin/permissions'], ['Arbres', '#admin/arbres'], ['Vues de l’arbre', '#admin/vues'], ['Assistant Dot', '#admin/assistant'], ['Titre et logo', '#admin/configuration'], ['Sauvegarde complète et restauration', '#admin/restauration']]],
  ['Compte', [['Thème, « Moi », mot de passe, déconnexion, suppression', '#compte'], ['Connexion, inscription, mot d’accès, lien partagé', '#connexion']]],
];
export const plan = () => `<div class="page">${titre('Plan de la maquette', 'Famille inventée. Rien n’est enregistré ni envoyé ; l’application actuelle est inchangée.')}${PLAN.map(([g, l]) => section(g, lignes(l.map(([n, h]) => rangee({ nom: n, href: h, apres: ic('d') }))))).join('')}
  ${section('Demanderait du travail côté serveur', lignes(['Sélecteur d’arbre : aujourd’hui, un arbre par compte', 'Pistes et tâches saisies', 'Familles et Sources comme pages à part (lecture seule possible sans serveur)'].map(n => rangee({ nom: n }))))}</div>`;

export const connexion = () => `<div class="page">${titre('Jigo Tree', 'Ce que voit une personne non connectée')}
  ${section('Voir l’arbre familial', '<form class="actions" data-form="mot"><input class="saisie filtre" type="password" placeholder="Mot d’accès" aria-label="Mot d’accès"><button class="btn plein">Entrer</button></form>')}
  ${section('Mon compte', '<form class="actions" data-form="compte"><input class="saisie filtre" type="email" placeholder="E-mail" aria-label="E-mail"><input class="saisie filtre" type="password" placeholder="Mot de passe" aria-label="Mot de passe"><button class="btn">Se connecter</button></form>')}
  ${section('Pas encore de compte', `<div class="actions">${btn(`${ic('plus')} Demander un compte`, 'data-action="inscription"')}</div>`)}</div>`;
