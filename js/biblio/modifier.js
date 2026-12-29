/** Modifier un document : titre, commentaire, transcription, personnes rattachées. */
import { personnesProposees } from '../biblio.js';
import { etat, modifier } from '../donnees.js';
import { propositions } from '../ecrans/propositions.js';
import { bouton, champ, esc, recherche, rond, zoneTexte } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { rangement } from './elements.js';

export function formDocument(zone, d, fin) {
  const notice = rangement(etat.gedcom).notices.get(d.cle);
  if (!notice) { zone.innerHTML = '<p class="aide">Source écrite dans une fiche personne : elle se modifie là-bas.</p>'; return; }
  const avant = { titre: d.titre, note: notice.note, transcription: notice.transcription || (notice.genre === 'OBJE' ? '' : d.transcription) };
  let qui = [...d.personnes];
  const proposes = personnesProposees(etat.arbre);
  zone.innerHTML = `<h2 class="titre">Modifier le document</h2><form>
    ${champ('titre', 'Titre', avant.titre, 'required')}${zoneTexte('note', 'Commentaire', avant.note)}${zoneTexte('transcription', 'Transcription', avant.transcription)}
    <p class="aide">Personnes concernées</p><div class="doc-personnes"></div>${recherche('Ajouter une personne…', '')}<div class="propositions"></div>
    <div class="actions">${bouton('Annuler', { genre: 'doux', attrs: 'data-annuler' })}${bouton('Enregistrer', { attrs: 'type="submit"' })}</div></form>`;
  const q = s => zone.querySelector(s);
  const chercher = q('input[type=search]');
  const personnes = () => {
    q('.doc-personnes').innerHTML = qui.map(id => `<div class="doc-personne"><span>${esc(etat.arbre.personnes.get(id)?.nom ?? id)}</span>${
      rond('fermer', 'Retirer', `data-oter="${esc(id)}"`)}</div>`).join('');
  };
  zone.oninput = e => { if (e.target === chercher) q('.propositions').innerHTML = propositions(proposes.filter(p => !qui.includes(p.id)), chercher.value, p => `data-ajouter="${esc(p.id)}"`); };
  zone.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.ajouter) { qui.push(b.dataset.ajouter); chercher.value = ''; q('.propositions').innerHTML = ''; personnes(); }
    else if (b.dataset.oter) { qui = qui.filter(id => id !== b.dataset.oter); personnes(); }
    else if (b.hasAttribute('data-annuler')) fin();
  };
  zone.onsubmit = async e => {
    e.preventDefault();
    const change = Object.fromEntries(Object.keys(avant).map(k => [k, e.target.elements[k].value.trim()]).filter(([k, v]) => v !== avant[k].trim()));
    const autres = qui.join() !== d.personnes.join();
    if (!Object.keys(change).length && !autres) { fin(); return; }
    // un fichier sans fiche en reçoit une à la première modification
    const id = notice.genre === 'OBJE' ? 'd' : d.cle;
    const ops = notice.genre === 'OBJE' ? [{ op: 'document.definir', id: d.cle, ref: 'd', titre: d.titre, ...change }]
      : Object.keys(change).length ? [{ op: 'document.definir', id, ...change }] : [];
    if (autres) ops.push({ op: 'document.personnes', id, personnes: qui.map(p => ({ id: p })) });
    try { await modifier(ops); dire('Enregistré'); fin(); } catch (err) { dire(err.message); }
  };
  personnes();
}
