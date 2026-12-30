/** Les composants : icônes, fragments HTML, dialogue, avis. */
import { esc, initiales, qui } from './donnees.js';
import { ICONES } from './icones.js';

export { esc };
export const ic = k => `<svg class="ic ${k}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[k]}</svg>`;
export const btn = (texte, attrs = '', genre = '') => `<button type="button" class="btn ${genre}" ${attrs}>${texte}</button>`;
export const ico = (k, nom, attrs = '') => `<button type="button" class="btn nu icone" aria-label="${esc(nom)}" title="${esc(nom)}" ${attrs}>${ic(k)}</button>`;
export const pastille = p => `<span class="pastille" aria-hidden="true">${initiales(p)}</span>`;
export const puce = id => `<a class="puce" href="#personnes/${id}">${pastille(qui(id))}${esc(qui(id).complet)}</a>`;
export const etiquette = (texte, genre = '') => `<span class="etiquette ${genre}">${esc(texte)}</span>`;
export const segments = (attribut, choix, actif) => `<div class="segments">${choix.map(([v, n]) => `<button type="button" data-${attribut}="${v}" aria-pressed="${v === actif}">${n}</button>`).join('')}</div>`;
export const filtre = (valeur, nom = 'Filtrer…') => `<input type="search" class="saisie filtre" placeholder="${nom}" aria-label="${nom}" value="${esc(valeur)}">`;
/** Les thèmes de l'application, chacun avec un aperçu de ses couleurs. */
export const nuancier = () => `<div class="nuancier">${window.theme.liste.map(t => `<button type="button" data-nuance="${t.id}" aria-pressed="${t.id === window.theme.choix()}"><i></i><span>${esc(t.nom)}</span></button>`).join('')}</div>`;
/** Le titre d'une page, sa légende et ses boutons. */
export const titre = (t, sous = '', actions = '') => `<header class="entete"><div><h1>${esc(t)}</h1>${sous ? `<p class="sous">${sous}</p>` : ''}</div>${actions ? `<div class="entete-actions">${actions}</div>` : ''}</header>`;
/** Un panneau : un titre, une action, un contenu. */
export const section = (t, corps, action = '') => `<section class="panneau"><h2>${t}${action}</h2><div class="panneau-corps">${corps}</div></section>`;
/** Une rangée de liste : lien si `href`, sinon simple ligne. */
export const rangee = ({ avant = '', nom, detail = '', apres = '', href = '', attrs = '', classe = '' }) => {
  const corps = `${avant}<span class="texte"><b>${esc(nom)}</b>${detail ? `<small>${esc(detail)}</small>` : ''}</span>${apres}`;
  return href ? `<a class="${classe}" href="${href}" ${attrs}>${corps}</a>` : `<div class="${classe}" ${attrs}>${corps}</div>`;
};
export const lignes = l => (l.length ? `<div class="lignes">${l.join('')}</div>` : '<p class="vide">Rien pour le moment.</p>');
/** Colonnes : [titre, cellule(objet), largeur]. La première porte le résumé du téléphone. */
export const tableau = (cols, objets, adresse, resume, choisi = '') => (objets.length ? `<table><thead><tr>${cols.map(c => `<th style="width:${c[2] || 'auto'}">${c[0]}</th>`).join('')}</tr></thead><tbody>${objets.map(o =>
  `<tr data-va="${adresse(o)}" tabindex="0"${o.id === choisi ? ' class="choisi"' : ''}>${cols.map((c, i) => `<td${i ? '' : ' class="tete"'}>${c[1](o)}${i ? '' : `<small>${resume(o)}</small>`}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '<p class="vide">Aucun résultat.</p>');

const dlg = () => document.getElementById('dialogue');
export const fermer = () => { if (dlg().open) dlg().close(); };
export function ouvrir(html, classe = '') {
  const d = dlg();
  fermer();
  d.className = classe;
  d.innerHTML = html;
  d.showModal();
  return d;
}
const tete = t => `<div class="dlg-tete"><h2>${esc(t)}</h2>${ico('x', 'Fermer', 'data-fermer')}</div>`;
export function avis(message) {
  const a = document.getElementById('avis');
  a.innerHTML = `<p>${esc(message)}</p>`;
  clearTimeout(a.minuterie);
  a.minuterie = setTimeout(() => { a.innerHTML = ''; }, 2600);
}
/** Champs : [nom, libellé, type, valeur ou options]. `valider` reçoit les valeurs. */
export function formulaire(t, champs, texte, valider, note = '') {
  const champ = ([nom, libelle, type = 'text', v = '']) => `<label class="champ"><span>${libelle}</span>${
    type === 'textarea' ? `<textarea class="saisie" name="${nom}">${esc(v)}</textarea>`
      : type === 'select' ? `<select class="saisie" name="${nom}">${v.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join('')}</select>`
        : `<input class="saisie" name="${nom}" type="${type}" value="${esc(v)}">`}</label>`;
  const d = ouvrir(`${tete(t)}<form><div class="dlg-corps">${note ? `<p class="sous">${note}</p>` : ''}${champs.map(champ).join('')}</div>
    <div class="dlg-pied">${btn('Annuler', 'data-fermer', 'nu')}<button class="btn plein">${texte}</button></div></form>`);
  d.querySelector('form').onsubmit = e => { e.preventDefault(); fermer(); valider(Object.fromEntries(new FormData(e.target))); };
}
export const confirmer = (t, note, texte, oui) => formulaire(t, [], texte, oui, note);
/** `choix` : [nom, action, icône] ; sur téléphone, la feuille monte du bas. */
export function menu(t, choix) {
  const d = ouvrir(`${tete(t)}<div class="menu-liste">${choix.map(([n, , k], i) => `<button type="button" class="lien" data-choix="${i}">${ic(k)}<span>${esc(n)}</span></button>`).join('')}</div>`);
  d.querySelector('.menu-liste').onclick = e => { const b = e.target.closest('[data-choix]'); if (b) { fermer(); choix[b.dataset.choix][1](); } };
}
export const info = (t, html) => ouvrir(`${tete(t)}<div class="dlg-corps">${html}</div>`);
