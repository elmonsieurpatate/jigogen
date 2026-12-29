/** Classer et rattacher plusieurs documents d'un coup : seul ce qu'on remplit change. */
import { etat } from '../../donnees.js';
import { bouton, champ, liste } from '../../ui/composants.js';
import { dire } from '../../ui/message.js';
import { surPlusieurs } from '../actions.js';
import { NIVEAUX, TYPES } from '../types.js';
import { selecteur } from './personnes.js';

export function modifierPlusieurs(documents, surFait) {
  const boite = Object.assign(document.createElement('dialog'), { className: 'lecteur' });
  boite.innerHTML = `<form class="doc doc-form"><h2>${documents.length} document(s)</h2>
    <div class="doc-champs">${liste('type', 'Type', [['', 'Inchangé'], ...Object.entries(TYPES)])}${liste('certitude', 'Certitude', [['', 'Inchangée'], ...Object.entries(NIVEAUX).reverse()])}
      ${champ('lieu', 'Commune')}${champ('dossier', 'Classement')}</div>
    <h3>Rattacher en plus à</h3><div class="f-personnes"></div>
    <div class="doc-actions">${bouton('Appliquer', { attrs: 'type="submit"' })}${bouton('Annuler', { genre: 'doux', attrs: 'data-annuler' })}</div></form>`;
  document.body.append(boite);
  boite.showModal();
  const form = boite.firstElementChild;
  const gens = selecteur(form.querySelector('.f-personnes'), { arbre: etat.arbre });
  boite.addEventListener('close', () => boite.remove());
  form.addEventListener('click', e => { if (e.target.closest('[data-annuler]')) boite.close(); });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const champs = Object.fromEntries(['type', 'certitude', 'lieu', 'dossier'].map(k => [k, form.elements[k].value.trim()]).filter(([, v]) => v));
    if (champs.certitude) champs.certitude = Number(champs.certitude);
    if (!Object.keys(champs).length && !gens().length) return boite.close();
    form.querySelector('[type=submit]').disabled = true;
    try { await surPlusieurs(documents, champs, gens()); dire('Enregistré'); } catch (err) { dire(err.message); }
    boite.close();
    surFait();
  });
}
