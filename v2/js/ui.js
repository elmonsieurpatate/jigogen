/** Les composants : icônes, fragments HTML, dialogue, avis. */
import { esc, initiales, qui } from './donnees.js';

export { esc };
const I = {
  accueil: 'M3 11 12 3l9 8M5 10v10h14V10M10 20v-6h4v6', arbre: 'M12 3v5m0 0H6v4m6-4h6v4M4 12h4v4H4zm12 0h4v4h-4zm-6 4h4v4h-4zM12 8v8', personnes: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14.5a7 7 0 0 1 4 6.5', familles: 'M8 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20v-2a5 5 0 0 1 10 0v2m-1-6a5 5 0 0 1 9 4v2', lien: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  lieu: 'M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.500-7 11-7 11zm0-8.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z', actes: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7', sources: 'M4 4h5v16H4zm5 0h5v16H9zm6.500 1 4.500-1 2 15.500-4.500 1z', medias: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9.500h.01', notes: 'M5 3h14v18H5zM9 3v18M12 8h4M12 12h4', pistes: 'M9 18h6m-5 3h4M12 3a6 6 0 0 0-4 10.500c.8.8 1 1.500 1 2.500h6c0-1 .2-1.700 1-2.500A6 6 0 0 0 12 3z', taches: 'M4 6l2 2 3-4M4 14l2 2 3-4M12 6h8M12 14h8M12 20h8',
  partage: 'M12 3v12m0-12L8 7m4-4 4 4M5 13v7h14v-7', echange: 'M7 4v14m0 0-3-3m3 3 3-3M17 20V6m0 0-3 3m3-3 3 3', sauvegarde: 'M4 7h16M5 7v13h14V7M4 4h16v3H4zM10 11h4', qualite: 'M12 3l8 3v5c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10V6zM9 12l2 2 4-4',
  inscription: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10a7 7 0 0 1 14 0M19 8v6m-3-3h6', droits: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4', vues: 'M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', assistant: 'M12 3v4M5 8h14v11H5zM9 13h.01M15 13h.01M9 16h6', reglages: 'M4 6h10m4 0h2M4 12h2m4 0h10M4 18h12m4 0h0M14 4v4M6 10v4M16 16v4', restauration: 'M3 12a9 9 0 1 0 3-6.700L3 8m0-5v5h5M12 8v4l3 2', compte: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0', theme: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z', plan: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zm0 0v14m6-12v14',
  dossier: 'M3 6h6l2 2h10v11H3z', nouveauDossier: 'M3 6h6l2 2h10v11H3zM12 11v5m-2.500-2.500h5', coche: 'M5 12l5 5 9-10',
  loupe: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6 6 18', bas: 'M6 9l6 6 6-6', d: 'M9 5l7 7-7 7', g: 'M15 5l-7 7 7 7', menu: 'M4 7h16M4 12h16M4 17h16', volet: 'M4 4h16v16H4zM9 4v16', points: 'M5 12h.01M12 12h.01M19 12h.01', ouvrir: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
};
export const ic = k => `<svg class="ic ${k}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
export const btn = (texte, attrs = '', genre = '') => `<button type="button" class="btn ${genre}" ${attrs}>${texte}</button>`;
export const ico = (k, nom, attrs = '') => `<button type="button" class="btn nu icone" aria-label="${esc(nom)}" title="${esc(nom)}" ${attrs}>${ic(k)}</button>`;
export const pastille = p => `<span class="pastille" aria-hidden="true">${initiales(p)}</span>`;
export const puce = id => `<a class="puce" href="#personnes/${id}">${pastille(qui(id))}${esc(qui(id).complet)}</a>`;
export const etiquette = (texte, genre = '') => `<span class="etiquette ${genre}">${esc(texte)}</span>`;
export const segments = (attribut, choix, actif) => `<div class="segments">${choix.map(([v, n]) => `<button type="button" data-${attribut}="${v}" aria-pressed="${v === actif}">${n}</button>`).join('')}</div>`;
export const filtre = (valeur, nom = 'Filtrer…') => `<input type="search" class="saisie filtre" placeholder="${nom}" aria-label="${nom}" value="${esc(valeur)}">`;
/** Les thèmes de l'application, chacun avec un aperçu de ses couleurs. */
export const nuancier = () => `<div class="nuancier">${window.theme.liste.map(t => `<button type="button" data-nuance="${t.id}" aria-pressed="${t.id === window.theme.choix()}"><i></i><span>${esc(t.nom)}</span></button>`).join('')}</div>`;
export const titre = (t, sous = '') => `<h1>${esc(t)}</h1>${sous ? `<p class="sous">${sous}</p>` : ''}`;
export const section = (t, corps, action = '') => `<h2>${t}${action}</h2>${corps}`;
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
  const champ = ([nom, libelle, type = 'text', v = '']) => type === 'checkbox'
    ? `<label class="a-cocher"><input type="checkbox" name="${nom}"${v ? ' checked' : ''}>${esc(libelle)}</label>` : `<label class="champ"><span>${libelle}</span>${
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
