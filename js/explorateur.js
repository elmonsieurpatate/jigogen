/* Les médias d'une fiche, façon explorateur : une grille de vignettes, un
   aperçu en grand, et un formulaire d'ajout. Ici on ne fait que le dessin ;
   les gestes sont dans interface.js. */
import { estImage, urlDe } from './medias.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const genre = m => estImage(m.file) ? 'photo' : /^https?:/i.test(m.file) ? 'lien' : 'document';
const site = m => m.file.split('/')[2]?.replace(/^www\./, '') || 'Lien';
export const titreDe = m => m.title || { photo: 'Photo', lien: site(m), document: 'Document' }[genre(m)];

const DOSSIERS = [['', 'Tout'], ['photo', 'Photos'], ['document', 'Actes et documents'], ['lien', 'Liens']];
const ACTE = /\b(acte|recensement|registre|table|matricule|livret|certificat|jugement)/i;

/** Où ranger un média : le choix fait dans l'aperçu, sinon d'après le fichier et son titre. */
export function dossierDe(m) {
  if (genre(m) !== 'photo') return genre(m);
  return m.type === 'photo' || m.type === 'document' ? m.type : ACTE.test(m.title || '') ? 'document' : 'photo';
}

function image(m) {
  if (genre(m) === 'photo') return `<img src="${esc(urlDe(m.file))}" alt="" loading="lazy">`;
  return genre(m) === 'lien' ? '🔗' : '📄';
}

const sorteDe = m => ({ photo: 'Image', lien: site(m), document: 'PDF' }[genre(m)]);

/** Dossiers à gauche, fichiers à droite. `ajout` : on peut ajouter, modifier, supprimer. */
export function grille(liste, { ajout = false, filtre = '' } = {}) {
  if (!liste.length && !ajout) return '';
  const fichiers = liste.filter(m => !filtre || dossierDe(m) === filtre);
  const dossiers = DOSSIERS.map(([d, n]) => `<button type="button" data-genre="${d}"${d === filtre ? ' class="active"' : ''}>
    <span>${d === filtre ? '📂' : '📁'}</span>${n}<small>${d ? liste.filter(m => dossierDe(m) === d).length : liste.length}</small></button>`).join('');
  const lignes = fichiers.map(m => `<div class="fm-ligne">
    <button type="button" class="fm-fichier" data-media="${esc(m.id)}"><span class="fm-vignette">${image(m)}</span>
      <span class="fm-texte"><strong>${esc(titreDe(m))}</strong><small>${esc([sorteDe(m), m.note].filter(Boolean).join(' · '))}</small></span></button>
    ${ajout ? `<span class="fm-actions"><button type="button" data-media="${esc(m.id)}">✎ Modifier</button><button type="button" class="rouge" data-retirer="${esc(m.id)}">🗑 Supprimer</button></span>` : ''}</div>`).join('');
  return `<div class="fm-boite"><div class="fm"><nav class="fm-dossiers">${dossiers}</nav>
    <div class="fm-fichiers">${lignes || '<p class="note">Ce dossier est vide.</p>'}</div></div></div>${
    ajout ? `<button type="button" class="btn secondary fm-ajout" id="ouvrir-ajout">＋ Ajouter un fichier ou un lien</button>${formulaire()}` : ''}`;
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
        <label>Description<textarea name="note" rows="2" placeholder="Qui, où, quand…">${esc(m.note || '')}</textarea></label>${sorte === 'lien' ? '' : `
        <label>Dossier<select name="dossier">${DOSSIERS.slice(1, 3).map(([d, n]) => `<option value="${d}"${d === dossierDe(m) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`}</form>
      <div class="actions"><button type="button" class="btn" data-decrire>Enregistrer</button>${ouvrir}
        <button type="button" class="lien rouge" data-retirer="${esc(m.id)}">Retirer</button></div>`
      : `<strong>${esc(titreDe(m))}</strong>${m.note ? `<p>${esc(m.note)}</p>` : ''}<div class="actions">${ouvrir}</div>`}</div>`;
}
