/** Administration : réservée aux administrateurs. */
import { journal, membres } from '../donnees.js';
import { etat } from '../etat.js';
import { btn, confirmer, esc, etiquette, formulaire, ic, lignes, rangee, section, tableau, avis } from '../ui.js';
import { page } from './gestion.js';

const reglage = (nom, detail, action) => rangee({ nom, detail, apres: action });
const GENRE = { Actif: 'ok', 'En attente': 'alerte', Suspendu: 'danger', Refusé: 'danger' };
export const attente = () => membres.filter(m => m.etat === 'En attente').length;
const bascule = (nom, coche) => `<label class="coche"><input type="checkbox" data-action="avis" aria-label="${esc(nom)}"${coche ? ' checked' : ''}></label>`;

const PAGES = {
  utilisateurs: () => `<div class="outils"><b>${membres.filter(m => m.etat !== 'En attente').length} comptes</b></div>${tableau([['Membre', m => `<b>${esc(m.nom)}</b>`, '24%'], ['E-mail', m => esc(m.email)], ['Rôle', m => m.role, '130px'], ['Contenu', m => esc(m.contenu)], ['État', m => etiquette(m.etat, GENRE[m.etat]), '110px']],
    membres.filter(m => m.etat !== 'En attente'), m => `#admin/utilisateurs/${m.id}`, m => `${esc(m.email)} · ${m.etat}`)}`,
  inscriptions: () => page('Inscriptions à valider', 'Un compte ne peut rien modifier tant qu’il n’est pas accepté', section(`Demandes <em>${attente()}</em>`, lignes(membres.filter(m => m.etat === 'En attente').map(m => reglage(m.email, `${m.nom} · demandé le ${m.depuis}`, `${btn('Accepter', `data-action="compte" data-id="${m.id}" data-etat="Actif"`, 'plein')}${btn('Refuser', `data-action="compte" data-id="${m.id}" data-etat="Refusé"`)}`))))),
  permissions: () => page('Permissions', 'Qui voit et modifie quoi', section('Accès sans compte', lignes([
    reglage('Mot d’accès de la famille', 'Vide : personne ne peut entrer avec un mot.', btn('Changer', 'data-action="mot"')),
    reglage('Visibilité de l’arbre', etat.prive ? 'Privé' : 'En entier, à qui donne le mot', btn(etat.prive ? 'Ouvrir avec le mot' : 'Rendre privé', 'data-action="visibilite"'))]))
    + section('Droits par rôle', `<div class="matrice"><table><thead><tr><th>Action</th><th>Visiteur</th><th>Membre</th><th>Admin</th></tr></thead><tbody>${[['Consulter l’arbre et les fiches', 1, 1, 1], ['Voir les personnes vivantes', 0, 1, 1], ['Notes et recherches', 0, 1, 1], ['Modifier son arbre', 0, 1, 1], ['Partager par lien', 0, 1, 1], ['Gérer les comptes', 0, 0, 1], ['Restaurer le site', 0, 0, 1]].map(([n, ...d]) => `<tr><td class="tete">${n}</td>${d.map(x => `<td>${x ? '✓' : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`)),
  arbres: () => page('Arbres', 'Un arbre par compte', section('Contenu', lignes(membres.filter(m => m.contenu !== 'Aucun arbre').map(m => reglage(m.email, m.contenu, `${btn('GEDCOM', 'data-action="telecharger"')}${m.role === 'Membre' ? btn('Effacer', `data-action="effacer" data-id="${m.id}"`, 'nu danger') : ''}`))))),
  vues: () => page('Vues de l’arbre', 'Les modes proposés à tout le monde', section('Modes', lignes(etat.modes.map(([id, nom], i) => reglage(nom, `Vue d’origine ${id}`, `${btn('Renommer', `data-action="renommer" data-i="${i}"`, 'nu')}${bascule(nom, true)}`))))),
  assistant: () => page('Assistant Dot', 'Il lit et complète l’arbre, sans rien supprimer', section('Accès', lignes([
    reglage(etat.dotCoupe ? 'Accès coupé' : 'Accès actif', 'Dernière utilisation : 29 décembre', `${btn(etat.dotCoupe ? 'Réactiver' : 'Couper', 'data-action="dot"')}${btn('Nouvelle clé', 'data-action="cle"')}`)]))
    + section('Modifications de l’assistant', lignes(journal.map(j => reglage(j.resume, j.date, j.annulee ? etiquette('Annulée') : btn('Annuler', `data-action="annuler-dot" data-id="${j.id}"`)))))),
  configuration: () => page('Configuration', 'Le site, pour tout le monde', section('Identité', lignes([reglage('Titre du site', etat.titreSite ?? 'Jigo Tree', btn('Modifier', 'data-action="titre-site"')), reglage('Logo', 'Affiché à la connexion', btn('Changer', 'data-action="logo"'))]))
    + section('Inscriptions', lignes([reglage('Accepter les demandes de compte', 'Chaque demande passe par vous.', bascule('Accepter les demandes', true))]))),
  restauration: () => page('Sauvegarde et restauration', 'Tout le site, en un seul fichier', section('Sauvegarder', lignes([reglage('Sauvegarde complète', 'Comptes, arbres, photos, notes, réglages. Données personnelles : gardez-la chez vous.', btn('Télécharger', 'data-action="telecharger"'))]))
    + section('Restaurer', lignes([reglage('Remplacer tout le site', 'Demande de taper RESTAURER.', btn('Restaurer…', 'data-action="restaurer-site"', 'danger'))]))),
};
function compte(id) {
  const m = membres.find(x => x.id === Number(id));
  return page(m.nom, esc(m.email), section('Compte', lignes([reglage('État', `Inscrit le ${m.depuis}`, etiquette(m.etat, GENRE[m.etat])), reglage('Contenu', m.contenu, btn('GEDCOM', 'data-action="telecharger"'))]))
    + (m.role === 'Membre' ? section('Actions', `<div class="actions">${btn(m.etat === 'Suspendu' ? 'Réactiver' : 'Suspendre', `data-action="compte" data-id="${m.id}" data-etat="${m.etat === 'Suspendu' ? 'Actif' : 'Suspendu'}"`)}${btn('Nouveau mot de passe', 'data-action="mdp-membre"')}${btn(`${ic('x')} Supprimer`, `data-action="effacer" data-id="${m.id}"`, 'danger')}</div>`) : ''));
}
export const admin = (rubrique, id) => (id ? compte(id) : (PAGES[rubrique] ?? PAGES.utilisateurs)());
export function effacer(id, rendre) {
  const m = membres.find(x => x.id === Number(id));
  formulaire('Suppression définitive', [['confirmation', `Retapez ${esc(m.email)}`, 'email']], 'Supprimer', v => {
    if (v.confirmation !== m.email) return avis('L’adresse ne correspond pas');
    membres.splice(membres.indexOf(m), 1);
    location.hash = 'admin/utilisateurs';
    rendre();
  });
}
export function restaurerSite() {
  formulaire('Restaurer le site', [['fichier', 'Sauvegarde .zip', 'file'], ['mot', 'Tapez RESTAURER']], 'Restaurer', v => avis(v.mot === 'RESTAURER' ? 'Restauration simulée' : 'Tapez RESTAURER, en majuscules'));
}
export const nouveauSecret = () => confirmer('Nouvelle clé', 'L’ancienne ne marchera plus. La nouvelle n’est montrée qu’une fois.', 'Créer', () => avis('Clé créée (simulation)'));
