/** Les éléments d'un dossier, en grille ou en liste, et l'arborescence à côté. */
import { DOSSIER, FICHIER, chemin, enfants, genre } from '../notes.js';
import { adresseFichier } from '../serveur.js';
import { actionUI, esc, icone, rond } from '../components/ui/composants.js';
import { ILLUSTRATIONS } from '../ui/illustrations.js';

const jour = d => (d ? d.slice(0, 10).split('-').reverse().join('/') : '');
const chemins = (notes, id) => chemin(notes, id).map(x => x.titre).join(' / ') || 'Mes notes';

export function detail(notes, n, cherche) {
  if (cherche) return chemins(notes, n.parent_id);
  if (n.dossier !== DOSSIER) return `${genre(n)} · ${jour(n.updated_at)}`;
  const combien = enfants(notes, n.id).length;
  return `${combien} élément${combien > 1 ? 's' : ''}`;
}

/** La vignette : la photo, le début d'une note, sinon une illustration. */
function visuel(n, grille) {
  if (n.dossier === DOSSIER) return ILLUSTRATIONS.dossier;
  if (n.dossier === FICHIER) return genre(n) === 'Image' ? `<img src="${esc(adresseFichier(n.chemin))}" alt="" loading="lazy" draggable="false">` : ILLUSTRATIONS.pdf;
  return grille && n.extrait ? `<span class="extrait">${esc(n.extrait)}</span>` : ILLUSTRATIONS.note;
}

export const element = (notes, n, { grille, cherche }) => `<div class="element" draggable="true" data-item="${n.id}"${n.dossier === DOSSIER ? ` data-depot="${n.id}"` : ''}>
  ${actionUI(`<span class="element-visuel">${visuel(n, grille)}</span>
    <span class="element-texte"><strong>${esc(n.titre)}</strong><small>${esc(detail(notes, n, cherche))}</small></span>`, `class="element-ouvrir" data-voir="${n.id}"`)}
  ${rond('actions', `Actions pour ${n.titre}`, `data-actions="${n.id}"`)}</div>`;

export function fil(notes, id) {
  const etapes = [{ id: '', titre: 'Mes notes' }, ...chemin(notes, id)];
  return etapes.map(n => `<a href="#notes${n.id ? `/${n.id}` : ''}" data-depot="${n.id || 0}">${esc(n.titre)}</a>`).join(icone('suite'));
}

/** Tous les dossiers, emboîtés ; ceux du chemin courant sont ouverts. */
export function arborescence(notes, ici) {
  const ouverts = new Set(chemin(notes, ici).map(n => n.id));
  const lien = (id, titre) => `<a href="#notes${id ? `/${id}` : ''}" data-depot="${id}"${(ici ?? 0) === id ? ' aria-current="page"' : ''}>${icone(id ? 'dossier' : 'accueil')}<span>${esc(titre)}</span></a>`;
  const branche = parent => {
    const l = enfants(notes, parent).filter(n => n.dossier === DOSSIER);
    return l.length ? `<ul>${l.map(n => `<li>${lien(n.id, n.titre)}${ouverts.has(n.id) ? branche(n.id) : ''}</li>`).join('')}</ul>` : '';
  };
  return `${lien(0, 'Mes notes')}${branche(null)}`;
}
