/* Les médias d'une fiche, façon explorateur : une grille de vignettes, un
   aperçu en grand, et un formulaire d'ajout. Ici on ne fait que le dessin ;
   les gestes sont dans interface.js. */
import { estImage, urlDe } from './medias.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const genre = m => estImage(m.file) ? 'photo' : /^https?:/i.test(m.file) ? 'lien' : 'document';
const site = m => m.file.split('/')[2]?.replace(/^www\./, '') || 'Lien';
export const titreDe = m => m.title || { photo: 'Photo', lien: site(m), document: 'Document' }[genre(m)];

const FILTRES = [['', 'Tout'], ['photo', 'Photos'], ['document', 'Documents'], ['lien', 'Liens']];

function image(m) {
  if (genre(m) === 'photo') return `<img src="${esc(urlDe(m.file))}" alt="" loading="lazy">`;
  return genre(m) === 'lien' ? `<span class="icone lien-web">🔗<small>${esc(site(m))}</small></span>`
    : '<span class="icone">📄<small>PDF</small></span>';
}

/** `ajout` ajoute la tuile « Ajouter » et son formulaire. */
export function grille(liste, { ajout = false, filtre = '' } = {}) {
  if (!liste.length && !ajout) return '';
  const presents = new Set(liste.map(genre));
  const actif = presents.has(filtre) ? filtre : '';
  const principale = liste.find(m => genre(m) === 'photo');
  const filtres = presents.size > 1 ? `<div class="explo-filtres">${FILTRES.filter(([g]) => !g || presents.has(g)).map(([g, n]) =>
    `<button type="button" data-genre="${g}"${g === actif ? ' class="active"' : ''}>${n} <small>${g ? liste.filter(m => genre(m) === g).length : liste.length}</small></button>`).join('')}</div>` : '';
  return `<h4>Photos et documents</h4>${filtres}<div class="explo">${liste.filter(m => !actif || genre(m) === actif).map(m =>
    `<button type="button" class="tuile" data-media="${esc(m.id)}"><span class="apercu-tuile">${image(m)}${m === principale && ajout ? '<b title="Photo de la carte">★</b>' : ''}</span><span class="nom">${esc(titreDe(m))}</span></button>`).join('')}${
    ajout ? '<button type="button" class="tuile ajouter" id="ouvrir-ajout"><span class="apercu-tuile">＋</span><span class="nom">Ajouter</span></button>' : ''}</div>${ajout ? formulaire() : ''}`;
}

const formulaire = () => `<form id="ajout" class="media-form" hidden>
  <label class="depot">Choisir une photo ou un PDF<input type="file" name="fichiers" accept="image/*,application/pdf" multiple></label>
  <label>ou coller un lien<input type="url" name="url" placeholder="https://…" inputmode="url"></label>
  <label>Titre<input name="titre" maxlength="250"></label>
  <label>Description<textarea name="note" rows="3" placeholder="Qui, où, quand…"></textarea></label>
  <button type="submit" class="btn">Ajouter</button></form>`;

/** L'aperçu en grand d'un média, parmi ceux de la fiche. */
export function vue(liste, m, edition) {
  const i = liste.indexOf(m);
  const sorte = genre(m);
  const scene = sorte === 'photo' ? `<img src="${esc(urlDe(m.file))}" alt="${esc(titreDe(m))}">`
    : sorte === 'document' ? `<iframe src="${esc(urlDe(m.file))}" title="${esc(titreDe(m))}"></iframe>`
    : `<a class="carte-lien" href="${esc(m.file)}" target="_blank" rel="noopener">🔗<strong>${esc(site(m))}</strong><small>${esc(m.file)}</small></a>`;
  const ouvrir = `<a class="btn secondary" href="${esc(urlDe(m.file))}" target="_blank" rel="noopener">Ouvrir ↗</a>`;
  return `<header><span>${i + 1} / ${liste.length}</span><button type="button" class="iconbtn" data-fermer-vue aria-label="Fermer">×</button></header>
    <div class="scene">${scene}${liste.length > 1 ? `<button type="button" class="fleche avant" data-voisin="${esc(liste[(i - 1 + liste.length) % liste.length].id)}" aria-label="Précédent">‹</button>
      <button type="button" class="fleche apres" data-voisin="${esc(liste[(i + 1) % liste.length].id)}" aria-label="Suivant">›</button>` : ''}</div>
    <div class="panneau" data-vu="${esc(m.id)}">${edition ? `<form class="media-form">
        <label>Titre<input name="titre" value="${esc(m.title || '')}" placeholder="${esc(titreDe(m))}"></label>
        <label>Description<textarea name="note" rows="2" placeholder="Qui, où, quand…">${esc(m.note || '')}</textarea></label></form>
      <div class="actions"><button type="button" class="btn" data-decrire>Enregistrer</button>${ouvrir}
        ${sorte === 'photo' && m !== liste.find(x => genre(x) === 'photo') ? '<button type="button" class="btn secondary" data-principale>★ Photo de la carte</button>' : ''}
        <button type="button" class="lien rouge" data-retirer="${esc(m.id)}">Retirer</button></div>`
      : `<strong>${esc(titreDe(m))}</strong>${m.note ? `<p>${esc(m.note)}</p>` : ''}<div class="actions">${ouvrir}</div>`}</div>`;
}
