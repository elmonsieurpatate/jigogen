/** L'accès de Dot, l'assistant : le créer, le couper, annuler ses modifications. */
import { envoyer, lire } from '../serveur.js';
import { aide, bouton, carte, esc, tete, vide } from '../ui/composants.js';
import { dire } from '../ui/message.js';

const adresse = () => new URL('../../dot.html', import.meta.url).href;

function secrets(s) {
  if (!s) return '';
  const rangs = [['Adresse', adresse()], ['Identifiant', s.identifiant], ['Mot de passe', s.mot_de_passe], ['Clé d’API', s.cle]];
  return `${aide('<strong>Copiez-les maintenant : ils ne seront plus affichés.</strong>')}<dl class="faits">${
    rangs.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

const modification = j => `<div class="rangee"><div class="ligne entier"><span class="ligne-texte"><strong>${esc(j.created_at)}${j.annule_at ? ' · annulée' : ''}</strong>${
  j.resume.split('\n').map(l => `<small>${esc(l)}</small>`).join('')}</span></div>${
  j.annule_at ? '' : bouton('Annuler', { genre: 'doux', attrs: `data-annuler="${Number(j.id)}"` })}</div>`;

async function monterDot(zone) {
  let donnees;
  const dessiner = () => {
    const { acces, journal } = donnees;
    const etat = !acces ? 'Aucun accès pour l’instant.'
      : `${acces.enabled ? 'Accès actif' : 'Accès coupé'} · dernière utilisation : ${acces.last_used_at || 'jamais'}`;
    zone.innerHTML = `<h2>Accès Dot</h2>${carte(`${aide('Votre assistant agit à votre place sur les données : arbre, médiathèque, notes, dossiers et tâches. Il ne touche ni aux comptes ni aux sauvegardes.')}<p>${esc(etat)}</p>${secrets(donnees.secrets)}
      <div class="outils">${bouton(acces ? 'Nouveau mot de passe et nouvelle clé' : 'Créer l’accès', { attrs: 'data-generer' })}${
      acces ? bouton(acces.enabled ? 'Couper l’accès' : 'Réactiver l’accès', { genre: 'doux', attrs: 'data-bascule' }) : ''}</div>`, { classe: 'carte-corps' })}
      <h2>Modifications de Dot</h2>${journal.length ? `<div class="groupe">${journal.map(modification).join('')}</div>` : vide('Aucune.')}`;
  };
  const agir = async corps => {
    try { donnees = await envoyer('dot-admin.php', corps); dessiner(); } catch (e) {
      dire(e.statut === 409 ? 'L’arbre a changé depuis : annulez d’abord les mises à jour plus récentes, ou restaurez la sauvegarde « avant-dot ».' : e.message);
    }
  };
  zone.onclick = e => {
    const b = e.target.closest('[data-generer],[data-bascule],[data-annuler]');
    if (!b) return;
    if (b.dataset.annuler) { if (confirm('Annuler cette mise à jour de Dot ?')) agir({ action: 'annuler', id: Number(b.dataset.annuler) }); }
    else if (b.hasAttribute('data-bascule')) agir({ action: donnees.acces.enabled ? 'desactiver' : 'activer' });
    else if (!donnees.acces || confirm('L’ancien mot de passe et l’ancienne clé ne marcheront plus. Continuer ?')) agir({ action: 'generer' });
  };
  try { donnees = await lire('dot-admin.php'); dessiner(); } catch (e) { zone.innerHTML = aide(esc(e.message)); }
}

/** Administration › Assistant Dot. */
export function ecranDot(zone) {
  zone.innerHTML = `${tete('Assistant Dot', 'Son accès à votre arbre et ce qu’il y a changé.')}<div></div>`;
  monterDot(zone.lastElementChild);
}
