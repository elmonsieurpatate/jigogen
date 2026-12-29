/** L'onglet « Médias » d'une fiche : ses documents, les mêmes qu'en bibliothèque. */
import { monterFormulaire } from '../documents/vue/formulaire.js';
import { ouvrirImport } from '../documents/vue/import.js';
import { entetes, rangee } from '../documents/vue/liste.js';
import { etat } from '../donnees.js';
import { bouton, esc, vide } from '../ui/composants.js';
import { TYPES } from '../documents/types.js';

export function monterMedias(zone, p, relire) {
  const siens = etat.documents.filter(d => d.personnes.includes(p.id)).sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999));
  const groupes = new Map();
  for (const d of siens) {
    const cle = d.dossier || TYPES[d.type];
    groupes.set(cle, [...(groupes.get(cle) ?? []), d]);
  }
  zone.innerHTML = `${etat.compte ? `<div class="outils">${bouton('Importer', { attrs: 'data-importer' })}${bouton('Nouvelle note', { genre: 'doux', attrs: 'data-note' })}</div>` : ''}
    ${[...groupes].map(([titre, l]) => `<h3 class="doc-groupe">${esc(titre)}</h3><ul class="doc-liste">${entetes}${l.map(d => rangee(d, { arbre: etat.arbre })).join('')}</ul>`).join('')
      || vide('Aucun document.')}`;
  zone.onclick = e => {
    const ouvre = e.target.closest('[data-ouvrir]');
    if (ouvre) {
      e.preventDefault();
      location.hash = `${location.hash.slice(1).split('/')[0]}/${encodeURIComponent(`doc:${ouvre.dataset.ouvrir}`)}`;
    } else if (e.target.closest('[data-importer]')) ouvrirImport({ personnes: [{ id: p.id }], surFait: relire });
    else if (e.target.closest('[data-note]')) monterFormulaire(zone, null, () => relire(), { type: 'note', personnes: [{ id: p.id }] });
  };
}
