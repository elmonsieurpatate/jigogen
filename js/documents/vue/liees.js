/** Les notes de recherche liées à un document. */
import { liste } from '../../notes.js';
import { esc } from '../../ui/composants.js';

export async function notesLiees(zone, d) {
  const cles = new Set([d.cle, ...d.anciens, ...d.medias.map(m => m.id)]);
  const notes = (await liste().catch(() => [])).filter(n => n.liens.documents.some(c => cles.has(c)));
  if (notes.length) {
    zone.innerHTML = `<section class="doc-bloc"><h3>Notes de recherche</h3><ul class="doc-liens">${
      notes.map(n => `<li><a href="#notes/${n.id}">${esc(n.titre)}</a></li>`).join('')}</ul></section>`;
  }
}
