/** Les documents en liste structurée, ou en galerie pour ceux qui se voient. */
import { dateEnClair } from '../../modele.js';
import { adresseFichier } from '../../serveur.js';
import { esc } from '../../ui/composants.js';
import { estImage } from '../lecture.js';
import { ETATS, NIVEAUX, TYPES } from '../types.js';

export function qui(d, arbre) {
  const noms = d.personnes.map(id => arbre.personnes.get(id)?.nom).filter(Boolean);
  return noms.length > 2 ? `${noms.slice(0, 2).join(', ')} +${noms.length - 2}` : noms.join(', ');
}

/** Ce qu'on a (« Scan · Lien ») et ce qui manque. */
export function contenuDe(d) {
  const a = [d.vues.length && (d.vues.length > 1 ? `${d.vues.length} pages` : 'Scan'), d.contenus.includes('lien') && 'Lien', d.contenus.includes('texte') && 'Texte'].filter(Boolean);
  return `${a.join(' · ')}${d.etats.map(e => `<em class="doc-etat e-${e}">${ETATS[e]}</em>`).join('')}`;
}

export const niveauDe = d => `<span class="doc-niveau n${d.niveau ?? 'x'}">${NIVEAUX[d.niveau] ?? '—'}</span>`;

/** `cochee` : null hors sélection ; `actif` : celui qu'on lit. */
export const rangee = (d, { arbre, raison = '', cochee = null, actif = false }) => `<li class="doc-rang${actif ? ' actif' : ''}">
  ${cochee === null ? '' : `<input type="checkbox" data-cocher="${esc(d.cle)}" aria-label="Sélectionner ${esc(d.titre)}"${cochee ? ' checked' : ''}>`}
  <a href="#" class="doc-ligne" data-ouvrir="${esc(d.cle)}">
    <span class="doc-nom"><strong>${esc(d.titre)}</strong>${raison ? `<small>${esc(raison)}</small>` : ''}</span>
    <span class="doc-date">${esc(dateEnClair(d.date))}</span><span class="doc-lieu">${esc(d.lieu)}</span><span class="doc-type">${TYPES[d.type] ?? ''}</span>
    <span class="doc-qui">${esc(qui(d, arbre))}</span><span class="doc-contenu">${contenuDe(d)}</span>${niveauDe(d)}</a></li>`;

export const entetes = '<li class="doc-entetes" aria-hidden="true"><span class="doc-nom">Titre</span><span class="doc-date">Date</span><span class="doc-lieu">Commune</span><span class="doc-type">Type</span><span class="doc-qui">Personnes</span><span class="doc-contenu">Contenu</span><span class="doc-niveau">Certitude</span></li>';

export function vignette(d, { cochee = null, actif = false } = {}) {
  const image = d.vues.find(estImage);
  return `<figure class="doc-vignette${actif ? ' actif' : ''}">${cochee === null ? '' : `<input type="checkbox" data-cocher="${esc(d.cle)}" aria-label="Sélectionner ${esc(d.titre)}"${cochee ? ' checked' : ''}>`}
    <a href="#" data-ouvrir="${esc(d.cle)}">${image ? `<img src="${esc(adresseFichier(image))}" alt="" loading="lazy">` : '<span class="doc-pdf">PDF</span>'}
    <figcaption><strong>${esc(d.titre)}</strong><small>${esc([dateEnClair(d.date), d.lieu].filter(Boolean).join(' · '))}</small></figcaption></a></figure>`;
}
