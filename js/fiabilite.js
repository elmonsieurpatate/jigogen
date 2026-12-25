/**
 * Fiabilité des sources (GEDCOM QUAY, 0 à 3).
 *
 * stemma garde les citations telles quelles dans `indi._unknown` :
 *   1 SOUR @S1@
 *   2 QUAY 3
 * On lit et on modifie ces lignes, le reste du fichier ne bouge pas.
 * Le niveau d'une personne est le meilleur de ses citations de fiche.
 */

import { state } from './state.js';
import { escHtml, escJs, _setDirty } from './gedcom-io.js';
import { recordUndo } from './history.js';
import { showIndiDetail } from './panels.js';
import { affichage, surlignage } from './portee.js';
import { applyHighlight } from './relations.js';
import { refreshNodeColors } from './colors.js';

const NIVEAUX = ['Non fiable', 'Douteuse', 'Probable', 'Prouvée'];

/** Les citations de la fiche : [{ start, end, ref, quay }] (positions dans _unknown). */
export function citations(indi) {
  const lines = indi?._unknown || [];
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^1 SOUR\s*(.*)$/.exec(lines[i]);
    if (!m) continue;
    const c = { start: i, end: i + 1, ref: m[1], quay: null };
    for (; c.end < lines.length && !/^[01] /.test(lines[c.end]); c.end++) {
      const q = /^2 QUAY ([0-3])/.exec(lines[c.end]);
      if (q) c.quay = Number(q[1]);
    }
    out.push(c);
  }
  return out;
}

export function niveau(indi) {
  const q = citations(indi).map(c => c.quay).filter(v => v !== null);
  return q.length ? Math.max(...q) : null;
}

/** Change le niveau de la citation n° `index` (la crée si la fiche n'en a pas). */
export function changerNiveau(indi, index, quay) {
  const lines = (indi._unknown ||= []);
  const c = citations(indi)[index];
  if (!c) {
    lines.push('1 SOUR Appréciation personnelle', `2 QUAY ${quay}`);
    return;
  }
  const at = lines.findIndex((l, i) => i > c.start && i < c.end && l.startsWith('2 QUAY '));
  if (at >= 0) lines[at] = `2 QUAY ${quay}`;
  else lines.splice(c.end, 0, `2 QUAY ${quay}`);
}

// « @S1@ » -> le titre de la source ; sinon le texte tel qu'il est écrit.
function titre(ref) {
  const lines = state.otherLines || [];
  const at = lines.findIndex(l => l.startsWith(`0 ${ref} SOUR`));
  if (at < 0) return ref || 'Source';
  for (let i = at + 1; i < lines.length && !lines[i].startsWith('0 '); i++) {
    if (lines[i].startsWith('1 TITL ')) return lines[i].slice(7);
  }
  return ref;
}

/** Pastille en haut à droite d'une carte de la vue Chart. */
export function pastille(node, indi, x, y) {
  node.querySelector('.fiab')?.remove();
  const n = niveau(indi);
  if (n === null) return;
  const el = (tag, attrs) => {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  };
  const g = el('g', { class: `fiab fiab-${n}`, transform: `translate(${x},${y})`, 'pointer-events': 'none' });
  g.appendChild(el('circle', { r: 7 }));
  const txt = el('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central' });
  txt.textContent = n;
  g.appendChild(txt);
  node.appendChild(g);
}

/** Bloc « Fiabilité » en tête de la fiche. */
export function fiabiliteHtml(id) {
  const indi = state.individuals.get(id);
  const list = citations(indi);
  const rows = (list.length ? list : [{ ref: '', quay: null }]).map((c, i) => `
    <div class="fiab-source">${list.length ? escHtml(titre(c.ref)) : 'Aucune source'}</div>
    <div class="fiab-choix">${NIVEAUX.map((nom, n) => `
      <button type="button" class="fiab-btn fiab-${n}" aria-pressed="${c.quay === n}"
              onclick="setFiabilite('${escJs(id)}', ${i}, ${n})"><b>${n}</b>${nom}</button>`).join('')}
    </div>`).join('');
  return `<div class="fiab-bloc"><div class="qa-bar-label">Fiabilité</div>${rows}</div>`;
}

export function setFiabilite(id, index, quay) {
  const indi = state.individuals.get(id);
  if (!indi || citations(indi)[index]?.quay === quay) return;
  recordUndo(`Fiabilité : ${indi.name || id}`);
  changerNiveau(indi, index, quay);
  _setDirty(true);
  for (const node of document.querySelectorAll('g.ng')) {
    if (node.getAttribute('data-nid') === id) {
      const box = node.querySelector('.indi-box');
      pastille(node, indi, -Number(box.getAttribute('x')), Number(box.getAttribute('y')));
    }
  }
  if (affichage.r) {          // couleur et surlignage suivent le nouveau niveau
    if (!state.hlMode) state.hlSet = surlignage();
    applyHighlight();
    refreshNodeColors();
  }
  showIndiDetail(id);
}
