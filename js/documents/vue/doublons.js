/** Les regroupements proposés : on choisit ce qu'on garde, ou on ignore. */
import { etat } from '../../donnees.js';
import { bouton, esc, vide } from '../../ui/composants.js';
import { dire } from '../../ui/message.js';
import { fusionner } from '../actions.js';
import { doublons } from '../doublons.js';
import { contenuDe } from './liste.js';

const CLE = 'doublons-ignores';
const ignores = () => { try { return new Set(JSON.parse(localStorage.getItem(CLE)) ?? []); } catch { return new Set(); } };
export const proposes = () => doublons(etat.documents, ignores());

export function ouvrirDoublons(surFait) {
  const boite = Object.assign(document.createElement('dialog'), { className: 'lecteur' });
  document.body.append(boite);
  boite.showModal();
  boite.addEventListener('close', () => { boite.remove(); surFait(); });
  let groupes = proposes();
  const montrer = () => {
    boite.innerHTML = `<div class="doc"><div class="doc-actions">${bouton('✕ Fermer', { genre: 'doux', attrs: 'data-fermer-boite' })}</div>
      <h2>Doublons possibles (${groupes.length})</h2><p>Rien n’est effacé : fichiers, personnes, notes et transcriptions s’ajoutent au document gardé.</p>
      ${groupes.slice(0, 20).map((g, i) => `<fieldset data-i="${i}"><legend>${esc(g.raison)}</legend>${g.documents.map((d, j) =>
        `<div class="doc-choix"><input type="checkbox" value="${j}" checked aria-label="Inclure"><label><input type="radio" name="g${i}" value="${j}"${j ? '' : ' checked'}>
          <span><strong>${esc(d.titre)}</strong><small>${contenuDe(d)}</small></span></label></div>`).join('')}
        <div class="doc-actions">${bouton('Regrouper', { attrs: 'data-regrouper' })}${bouton('Ce ne sont pas des doublons', { genre: 'doux', attrs: 'data-ignorer' })}</div></fieldset>`).join('') || vide('Aucun doublon repéré.')}</div>`;
  };
  boite.addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-fermer-boite')) return boite.close();
    const bloc = b.closest('fieldset'), g = groupes[bloc.dataset.i];
    if (b.hasAttribute('data-ignorer')) {
      try { localStorage.setItem(CLE, JSON.stringify([...ignores(), g.cle])); } catch { /* sans mémoire */ }
    } else {
      const garde = g.documents[bloc.querySelector('input[type=radio]:checked').value];
      const autres = [...bloc.querySelectorAll('input[type=checkbox]:checked')].map(c => g.documents[c.value]).filter(d => d !== garde);
      if (!autres.length) return dire('Cochez au moins un autre document.');
      if (!confirm(`Regrouper ${autres.length + 1} documents dans « ${garde.titre} » ?`)) return;
      b.disabled = true;
      try { await fusionner(garde, autres); dire('Regroupés'); } catch (err) { dire(err.message); }
    }
    groupes = proposes();
    montrer();
  });
  montrer();
}
