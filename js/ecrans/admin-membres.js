/** Administration › Membres : accepter, suspendre, redonner un mot de passe, supprimer. */
import { envoyer, lire } from '../serveur.js';
import { aide, badge, bouton, carte, esc, tete, vide } from '../components/ui/composants.js';
import { dire } from '../ui/message.js';
import { contenu, effacement, telechargement } from './admin-commun.js';

const ETATS = {
  pending: ['En attente', 'warn', [['accepter', 'Accepter'], ['refuser', 'Refuser']]], active: ['Actif', '', [['suspendre', 'Suspendre'], ['motdepasse', 'Nouveau mot de passe']]],
  refused: ['Refusé', 'danger', [['accepter', 'Accepter']]], suspended: ['Suspendu', 'danger', [['reactiver', 'Réactiver']]],
};
const CONFIRMER = { suspendre: 'Suspendre ce compte ?', motdepasse: 'Remplacer le mot de passe de ce compte ?' };

function membre(c) {
  const [nom, genre, actions] = ETATS[c.status];
  return carte(`<div class="carte-corps"><p><strong>${esc(c.email)}</strong> ${badge(nom, genre)}</p>${aide(`Inscrit le ${new Date(c.created_at.replace(' ', 'T')).toLocaleDateString('fr-FR')} · ${contenu(c.arbre)}`)}
    <div class="outils">${actions.map(([a, texte]) => bouton(texte, { genre: 'doux', attrs: `data-compte="${c.id}" data-action="${a}"` })).join('')}${c.arbre ? telechargement(c) : ''}</div>
    ${effacement(c, 'Supprimer ce membre', 'Le compte, son arbre, ses photos, ses documents et ses sauvegardes disparaissent.')}</div>`);
}

export function ecranMembres(zone) {
  let comptes = [], nouveau = '';
  const dessiner = () => {
    zone.innerHTML = `${tete('Membres', `${comptes.length} compte(s), sans le vôtre`)}${
      nouveau ? carte(`<div class="carte-corps">${aide('<strong>À transmettre maintenant : il ne sera plus affiché.</strong>')}<p><code>${esc(nouveau)}</code></p></div>`) : ''}${
      comptes.map(membre).join('') || vide('Aucun autre membre.')}`;
  };
  const agir = async (corps, message) => {
    try {
      const r = await envoyer('comptes.php', corps);
      comptes = r.comptes;
      nouveau = r.motdepasse ?? '';
      dessiner();
      if (nouveau) scrollTo(0, 0);
      dire(message);
    } catch (e) { dire(e.message); }
  };
  zone.onclick = e => {
    const b = e.target.closest('[data-compte]');
    if (!b || (CONFIRMER[b.dataset.action] && !confirm(CONFIRMER[b.dataset.action]))) return;
    agir({ id: Number(b.dataset.compte), action: b.dataset.action }, 'Enregistré');
  };
  zone.onsubmit = e => {
    e.preventDefault();
    agir({ id: Number(e.target.dataset.effacer), action: 'supprimer', confirmation: e.target.confirmation.value }, 'Membre supprimé');
  };
  lire('comptes.php').then(r => { comptes = r.comptes; dessiner(); }).catch(e => dire(e.message));
}
