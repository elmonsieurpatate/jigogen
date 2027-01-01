/** Les composants : une fonction par élément, sa règle dans css/composants.css. */
import { esc } from '../../ui/html.js';
import { icone } from '../../ui/icones.js';

export { esc, plier } from '../../ui/html.js';
export { icone } from '../../ui/icones.js';

/* ── Boutons : `attrs` porte l'action (data-…) ; avec `href`, c'est un lien ── */
export const actionUI = (corps, attrs = '') =>
  `<button ${/(^|\s)type=/.test(attrs) ? '' : 'type="button" '}${attrs}>${corps}</button>`;
export const bouton = (texte, { attrs = '', genre = '', href = '' } = {}) => (href
  ? `<a class="bouton ${genre}" href="${esc(href)}" ${attrs}>${texte}</a>`
  : actionUI(texte, `class="bouton ${genre}" ${attrs}`));
export const rond = (nom, libelle, attrs = '') => actionUI(icone(nom), `class="rond" aria-label="${esc(libelle)}" title="${esc(libelle)}" ${attrs}`);

/* ── Saisie ── */
const etiquete = (etiquette, corps) => `<label class="champ">${etiquette ? `<span>${etiquette}</span>` : ''}${corps}</label>`;
export const champ = (nom, etiquette, valeur = '', attrs = '') => etiquete(etiquette, `<input name="${nom}" value="${esc(valeur)}" ${attrs}>`);
export const zoneTexte = (nom, etiquette, valeur = '', attrs = 'rows="5"') => etiquete(etiquette, `<textarea name="${nom}" ${attrs}>${esc(valeur)}</textarea>`);
/** `options` : [valeur, nom]. */
export const liste = (nom, etiquette, options, actif = '', attrs = '') => etiquete(etiquette, `<select name="${nom}" ${attrs}>${
  options.map(([v, n]) => `<option value="${esc(v)}"${String(v) === String(actif) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`);
export const coche = (nom, texte, cochee) => `<label class="coche"><input type="checkbox" name="${nom}"${cochee ? ' checked' : ''}> ${texte}</label>`;
export const recherche = (libelle, valeur = '') => `<label class="recherche">${icone('loupe')}<input type="search" placeholder="${esc(libelle)}" aria-label="${esc(libelle)}" value="${esc(valeur)}" autocomplete="off"></label>`;

/* ── Choix : [valeur, nom, nombre] ; `actif` : la valeur, ou un test ── */
const boutons = (attribut, choix, actif, classe = '') => choix.map(([v, nom, n]) =>
  actionUI(`${nom}${n === undefined ? '' : ` <small>${n}</small>`}`, `${classe ? ` class="${classe}"` : ''} ${attribut}="${esc(v)}" aria-pressed="${typeof actif === 'function' ? actif(v) : v === actif}"`)).join('');
export const choix = (attribut, l, actif, classe = '') => `<div class="choix ${classe}">${boutons(attribut, l, actif)}</div>`;
export const onglets = (attribut, l, actif) => `<div class="onglets">${boutons(attribut, l, actif)}</div>`;
export const puces = (attribut, l, actif) => `<div class="puces">${boutons(attribut, l, actif, 'puce')}</div>`;

/* ── Surfaces et lignes ── */
/** Le haut d'un écran. */
export const tete = (titre, sous = '') => `<div class="tete"><div><h1>${titre}</h1>${sous ? `<p>${sous}</p>` : ''}</div></div>`;
export const carte = (corps, { titre = '', sous = '', action = '', classe = '', attrs = '' } = {}) => `<section class="carte ${classe}" ${attrs}>${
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
  return actionUI(corps, `class="ligne ${classe}" ${attrs}`);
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

/** Le contenu HTML et les attributs sont construits par les gabarits appelants. */
export const formulaireUI = (corps, attrs = '') => `<form ${attrs}>${corps}</form>`;
export const fichierUI = (attrs, etiquette = '') => {
  const input = `<input type="file" ${attrs}>`;
  return etiquette ? etiquete(etiquette, input) : input;
};
export const boutonImage = (texte, attribut) =>
  `<label class="bouton doux">${esc(texte)}${fichierUI(`accept="image/*" ${attribut} hidden`)}</label>`;
export const titreNote = titre => `<input class="note-titre" maxlength="200" value="${esc(titre)}" aria-label="Titre">`;
export const selecteurUI = (options, attrs) => `<select ${attrs}>${options}</select>`;
export const surfaceUI = (balise, corps, classe = 'carte-corps', attrs = '') =>
  `<${balise} class="carte ${classe}" ${attrs}>${corps}</${balise}>`;
