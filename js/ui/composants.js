/** Les composants : une fonction par élément, sa règle dans css/composants.css. */
import { esc } from './html.js';
import { icone } from './icones.js';

export { esc, plier } from './html.js';
export { icone } from './icones.js';

/* ── Boutons : `attrs` porte l'action (data-…) ; avec `href`, c'est un lien ── */
export const bouton = (texte, { attrs = '', genre = '', href = '' } = {}) => (href
  ? `<a class="bouton ${genre}" href="${esc(href)}" ${attrs}>${texte}</a>`
  : `<button ${attrs.includes('type=') ? '' : 'type="button"'} class="bouton ${genre}" ${attrs}>${texte}</button>`);
export const rond = (nom, libelle, attrs = '') => `<button type="button" class="rond" aria-label="${esc(libelle)}" title="${esc(libelle)}" ${attrs}>${icone(nom)}</button>`;

/* ── Saisie ── */
const etiquete = (etiquette, corps) => `<label class="champ">${etiquette ? `<span>${etiquette}</span>` : ''}${corps}</label>`;
export const champ = (nom, etiquette, valeur = '', attrs = '') => etiquete(etiquette, `<input name="${nom}" value="${esc(valeur)}" ${attrs}>`);
export const zoneTexte = (nom, etiquette, valeur = '') => etiquete(etiquette, `<textarea name="${nom}" rows="5">${esc(valeur)}</textarea>`);
/** `options` : [valeur, nom]. */
export const liste = (nom, etiquette, options, actif = '', attrs = '') => etiquete(etiquette, `<select name="${nom}" ${attrs}>${
  options.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(actif) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`);
export const coche = (nom, texte, cochee) => `<label class="coche"><input type="checkbox" name="${nom}"${cochee ? ' checked' : ''}> ${texte}</label>`;
export const interrupteur = (cle, actif, libelle) => `<input type="checkbox" role="switch" class="interrupteur" data-interrupteur="${esc(cle)}" aria-label="${esc(libelle)}"${actif ? ' checked' : ''}>`;
/** − valeur + ; `peut` : { moins, plus }. */
export const compteur = (cle, texte, libelle, peut) => `<div class="compteur" role="group" aria-label="${esc(libelle)}">${
  [[-1, 'moins', 'Moins', peut.moins], [1, 'ajouter', 'Plus', peut.plus]].map(([sens, nom, mot, possible]) =>
    rond(nom, `${mot} : ${libelle}`, `data-compteur="${esc(cle)}" data-sens="${sens}"${possible ? '' : ' disabled'}`)).join(`<output>${texte}</output>`)}</div>`;
export const volet = (cle, titre, corps, ouvert) => `<details class="volet" data-volet="${cle}"${ouvert ? ' open' : ''}><summary>${titre}${icone('suite')}</summary>${corps}</details>`;
export const recherche = (libelle, valeur = '') => `<label class="recherche">${icone('loupe')}<input type="search" placeholder="${esc(libelle)}" aria-label="${esc(libelle)}" value="${esc(valeur)}" autocomplete="off"></label>`;

/* ── Choix : [valeur, nom, nombre] ; `actif` : la valeur, ou un test ── */
const boutons = (attribut, choix, actif, classe = '') => choix.map(([v, nom, n]) =>
  `<button type="button"${classe ? ` class="${classe}"` : ''} ${attribut}="${esc(v)}" aria-pressed="${typeof actif === 'function' ? actif(v) : v === actif}">${nom}${n === undefined ? '' : ` <small>${n}</small>`}</button>`).join('');
export const choix = (attribut, l, actif, classe = '') => `<div class="choix ${classe}">${boutons(attribut, l, actif)}</div>`;
export const onglets = (attribut, l, actif) => `<div class="onglets">${boutons(attribut, l, actif)}</div>`;
export const puces = (attribut, l, actif) => `<div class="puces">${boutons(attribut, l, actif, 'puce')}</div>`;

/* ── Surfaces et lignes ── */
/** Le haut d'un écran. */
export const tete = (titre, sous = '') => `<div class="tete"><div><h1>${titre}</h1>${sous ? `<p>${sous}</p>` : ''}</div></div>`;
export const carte = (corps, { titre = '', sous = '', action = '', classe = '' } = {}) => `<section class="carte ${classe}">${
  titre ? `<header class="carte-tete"><div><h2>${titre}</h2>${sous ? `<small>${sous}</small>` : ''}</div>${action}</header>` : ''}${corps}</section>`;
export const groupe = (titre, lignes) => (lignes ? `${titre ? `<h2>${esc(titre)}</h2>` : ''}<div class="groupe">${lignes}</div>` : '');

/**
 * Toute rangée d'une liste. Avec `href` un lien, avec `fichier` un choix de
 * fichier, sinon un bouton ; `plus` est du HTML ajouté sous le texte.
 */
export function ligne({ titre, detail = '', plus = '', avant = '', apres = icone('suite'), href = '', fichier = '', attrs = '', classe = '' }) {
  const corps = `${avant}<span class="ligne-texte"><strong>${esc(titre)}</strong>${detail ? `<small>${esc(detail)}</small>` : ''}${plus}</span>${apres}`;
  if (fichier) return `<label class="ligne ${classe}" ${attrs}>${corps}<input type="file" accept="${fichier}" hidden></label>`;
  if (href) return `<a class="ligne ${classe}" href="${esc(href)}" ${attrs}>${corps}</a>`;
  return `<button type="button" class="ligne ${classe}" ${attrs}>${corps}</button>`;
}

/* ── Étiquettes, textes, états ── */
export const badge = (texte, genre = '') => `<span class="badge ${genre}">${esc(texte)}</span>`;
export const badges = l => `<span class="badges">${l.map(([n, v]) => badge(n, v)).join('')}</span>`;
export const paragraphes = l => l.map(t => `<p class="texte">${esc(t)}</p>`).join('');
export const aide = texte => `<p class="aide">${texte}</p>`;
export const vide = (message, action = '') => `<div class="vide"><p>${message}</p>${action}</div>`;
export const barrePages = ({ page, pages }) => (pages < 2 ? '' : `<nav class="pagination" aria-label="Pages">${
  bouton('‹ Précédent', { genre: 'doux', attrs: `data-page="${page - 1}"${page === 1 ? ' disabled' : ''}` })}<span>Page ${page} sur ${pages}</span>${
  bouton('Suivant ›', { genre: 'doux', attrs: `data-page="${page + 1}"${page === pages ? ' disabled' : ''}` })}</nav>`);
