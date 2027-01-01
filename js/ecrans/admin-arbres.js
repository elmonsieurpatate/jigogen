/** Administration › Arbres : ce que contient chacun, le télécharger ou l'effacer. */
import { envoyer, lire } from '../serveur.js';
import { aide, carte, esc, tete, vide } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { contenu, effacement, telechargement } from './admin-commun.js';

const arbre = c => carte(`<div class="carte-corps"><p><strong>${esc(c.nom||c.email)}</strong>${c.nom?' · '+esc(c.email):''}${c.admin ? ' · vous' : ''}</p>${aide(contenu(c.arbre))}
  <div class="outils">${!c.espace||c.admin?telechargement(c):'Arbre privé'}</div>${c.admin || c.espace ? '' : effacement(c, 'Effacer cet arbre', 'Personnes, photos, documents et sauvegardes disparaissent. Le compte reste.')}</div>`);

export function ecranArbres(zone) {
  const dessiner = r => { zone.innerHTML = `${tete('Arbres', `${r.arbres.length} arbre(s)`)}${r.arbres.map(arbre).join('') || vide('Aucun arbre.')}`; };
  zone.onsubmit = async e => {
    e.preventDefault();
    try {
      dessiner(await envoyer('arbres-admin.php', { id: Number(e.target.dataset.effacer), confirmation: e.target.confirmation.value }));
      dire('Arbre effacé');
    } catch (err) { dire(err.message); }
  };
  lire('arbres-admin.php').then(dessiner).catch(e => dire(e.message));
}
