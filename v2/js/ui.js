/** Les briques communes aux trois écrans : lignes, groupes, feuille, document. */
import { esc, plier } from '../../js/ui/html.js';
import { adresseFichier } from '../../js/serveur.js';
import { icone } from './icones.js';

export { esc, plier, icone };
export const estImage = f => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(f);
export const fichier = chemin => adresseFichier(chemin);

export const bouton = (contenu, { variante = 'outline', taille = '', attrs = '' } = {}) =>
  `<button type="button" class="btn" ${variante === 'default' ? '' : `data-variant="${variante}"`}${taille ? ` data-size="${taille}"` : ''} ${attrs}>${contenu}</button>`;
export const rond = (nom, libelle, attrs = '') => bouton(icone(nom), { variante: 'ghost', taille: 'icon', attrs: `aria-label="${esc(libelle)}" title="${esc(libelle)}" ${attrs}` });

export const initiales = p => ((p.prenom[0] ?? '') + (p.patronyme[0] ?? '')).toUpperCase() || '?';
export const annees = p => (p.dates.some(Boolean) ? p.dates.map(a => a || '?').join(' – ') : '');
export const rang = ({ titre, detail = '', avant = '', apres = '', attrs = '', actif = false, classe = '' }) =>
  `<button type="button" class="rang ${classe}" ${attrs}${actif ? ' aria-current="true"' : ''}>${avant}<span class="corps"><strong>${esc(titre)}</strong>${
    detail ? `<small>${esc(detail)}</small>` : ''}</span>${apres}</button>`;
export const groupe = (titre, n, lignes, ferme = false) =>
  `<details class="groupe"${ferme ? '' : ' open'}><summary>${icone('chevron-down')}${esc(titre)} · ${n}</summary><div class="lot">${lignes}</div></details>`;

const ICONES = { naissance: 'baby', mariage: 'heart', deces: 'cross', recensement: 'users', militaire: 'swords', photo: 'camera', lien: 'link', memo: 'notebook-pen' };
/** Ce qu'un document met vraiment à disposition. */
const contenus = d => {
  const l = [d.vues.length && ['image', 'Scan'], d.liens.length && ['link', 'Lien'], d.transcription && ['file-text', 'Transcription']].filter(Boolean);
  return `<span class="contenus">${l.map(([i, t]) => `<span title="${t}" aria-label="${t}">${icone(i)}</span>`).join('') || '<em>sans pièce</em>'}</span>`;
};
export const rangDocument = (d, actif = false) => rang({
  titre: d.titre,
  detail: [d.annee, d.commune, d.personnes.length > 1 ? `${d.personnes.length} personnes` : ''].filter(Boolean).join(' · '),
  avant: `<span class="vignette">${estImage(d.vues[0] ?? '') ? `<img src="${esc(fichier(d.vues[0]))}" alt="" loading="lazy">` : icone(ICONES[d.type] ?? 'file-text')}</span>`,
  apres: contenus(d), attrs: `data-doc="${esc(d.cle)}"`, actif,
});

const feuille = () => document.getElementById('feuille');
/** La feuille (bas d'écran sur téléphone, fenêtre ailleurs). `brancher` reçoit son contenu. */
export function ouvrirFeuille(html, brancher) {
  const f = feuille();
  f.className = f.dataset.haut ? 'feuille haut' : 'feuille';
  f.innerHTML = html;
  f.onclick = e => { if (e.target === f || e.target.closest('[data-fermer]')) f.close(); };
  brancher(f);
  if (!f.open) f.showModal();
}
export const fermerFeuille = () => feuille().close();
