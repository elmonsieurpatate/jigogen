/** Ce que tous les écrans partagent : les données de l'application et les petits composants. */
import { charger, etat } from '../js/donnees.js';
import { adresseFichier, lire } from '../js/serveur.js';
import { dateEnClair } from '../js/modele.js';
import { bouton } from '../js/ui/composants.js';
import { esc, plier } from '../js/ui/html.js';
import { icone as iconeApp } from '../js/ui/icones.js';
import { avatar } from '../js/ui/personne.js';

export { etat, adresseFichier, esc, plier, bouton };
/** Les quelques pictogrammes que l'application n'a pas, au même trait. */
const EN_PLUS = {
  union: 'M9 8a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm6-2a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  parente: 'M6 3v6a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3M12 15v6',
  coche: 'M4 4h16v16H4zM8 12l3 3 5-6',
  source: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v13c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v13',
  version: 'M4 6c0-4 16-4 16 0s-16 4-16 0zM4 6v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0',
};
export const icone = nom => (EN_PLUS[nom] ? `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${EN_PLUS[nom]}"/></svg>` : iconeApp(nom));
export const APP = '../';
export const notes = [];

export async function ouvrir() {
  await charger();
  if (etat.arbre && etat.compte) notes.push(...await lire('notes.php?tout=1').then(d => d.notes).catch(() => []));
  return Boolean(etat.arbre);
}

export const personne = id => etat.arbre.personnes.get(id);
export const gens = () => [...etat.arbre.personnes.values()];
export const documentsDe = id => etat.documents.filter(d => d.personnes.includes(id));
export const trouve = (texte, cherche) => plier(texte).includes(plier(cherche));
export const date = d => (d ? dateEnClair(d) : '');
export const evenement = e => [date(e?.date), e?.lieu].filter(Boolean).join(' · ');

export const portrait = (p, classe = '') => (p.photo
  ? `<img class="avatar ${classe}" src="${esc(adresseFichier(p.photo))}" alt="" loading="lazy">` : avatar(p, classe));
export const adresseFiche = (id, onglet = '') => `#/personne/${encodeURIComponent(id)}${onglet ? `/${onglet}` : ''}`;
/** Une personne, affichée et ouverte de la même façon partout. */
export const lienPersonne = (p, detail = p.dates.filter(Boolean).join(' – ')) =>
  `<a class="v-qui" href="${adresseFiche(p.id)}">${portrait(p)}<span><b>${esc(p.nom)}</b>${detail ? `<small>${esc(detail)}</small>` : ''}</span></a>`;
/** Ce qui se modifie se fait dans l'application. */
export const versApp = (texte, route, genre = 'doux') => bouton(`${icone('modifier')}${texte}`, { genre, href: `${APP}${route}` });
export const entete = (titre, sous = '', actions = '') => `<div class="tete"><div><h1>${titre}</h1>${sous ? `<p>${sous}</p>` : ''}</div>${actions}</div>`;
/** `colonnes` : [titre, classe] ; `lignes` : [attributs, [cellules]]. */
export const tableau = (colonnes, lignes, rien = 'Aucun résultat.') => (lignes.length
  ? `<table class="table"><thead><tr>${colonnes.map(([t, c = '']) => `<th class="${c}">${t}</th>`).join('')}</tr></thead><tbody>${
    lignes.map(([attrs, cellules]) => `<tr ${attrs}>${cellules.map((x, i) => `<td class="${colonnes[i][1] ?? ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  : `<p class="vide">${rien}</p>`);
