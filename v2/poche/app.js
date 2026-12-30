/**
 * « Poche » : on avance de carte en carte. Une pile de panneaux : le téléphone
 * montre le dernier, l'ordinateur les garde côte à côte (colonnes).
 */
import { TYPES, acte, actes, actesDe, couples, enfants, esc, fratrie, initiales, notes, parents, personnes, plier, preuves, qui, scan, source, vie } from '../commun/donnees.js';

const app = document.getElementById('app');
const vu = { type: '', faites: new Set(), onglet: 'vie', ajoutees: [] };
const I = { famille: 'M12 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM5 16a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm14 0a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM12 9v4M5 16v-3h14v3', actes: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', notes: 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h3', loupe: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4', g: 'M15 5l-7 7 7 7', d: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14' };
const ic = k => `<svg class="ic" viewBox="0 0 24 24"><path d="${I[k]}"/></svg>`;
const rond = (p, grand = '') => `<span class="rond ${p.sexe} ${grand}">${initiales(p)}</span>`;
const rangee = (href, avant, titre, sous) => `<a class="rangee" data-va="${href}" href="#">${avant}<span><b>${esc(titre)}</b><small>${esc(sous)}</small></span>${ic('d')}</a>`;
const rangP = (p, sous = vie(p)) => rangee(`p.${p.id}`, rond(p), p.complet, sous);
const vignette = a => `<a class="vignette${a.scan ? '' : ' absente'}" data-va="a.${a.id}" href="#">${a.scan ? scan(a) : '<span>Image à trouver</span>'}<b>${esc(a.titre)}</b><small>${a.an} · ${esc(a.lieu)}</small></a>`;
const groupe = (titre, corps) => (corps ? `<section><h2>${titre}</h2><div class="bloc">${corps}</div></section>` : '');
const taches = l => l.flatMap(n => n.taches.map(([t, f], i) => { const k = `${n.id}-${i}`, faite = vu.faites.has(k) ? !f : f; return `<label><input type="checkbox" data-tache="${k}"${faite ? ' checked' : ''}><span>${esc(t)}</span></label>`; })).join('');

const RACINES = {
  famille: () => {
    const moi = qui(vu.centre ?? 'louis');
    const carte = (p, x = '') => `<button class="carte ${x}" data-centre="${p.id}">${rond(p)}<b>${esc(p.prenom)}</b><small>${esc(vie(p))}</small></button>`;
    const rang = (t, l) => `<div class="rang"><h2>${t}</h2><div>${l.map(p => carte(p)).join('') || '<span class="inconnu">Inconnu</span>'}</div></div>`;
    return ['Famille', `${rang('Parents', parents(moi))}
      <div class="centre">${rond(moi, 'grand')}<h3>${esc(moi.complet)}</h3><p>${esc(vie(moi))} · ${esc(moi.metier)}</p><a class="action" data-va="p.${moi.id}" href="#">Ouvrir la fiche</a></div>
      ${rang('Avec', couples(moi).map(c => c.avec))}${rang('Enfants', enfants(moi))}${fratrie(moi).length ? rang('Frères et sœurs', fratrie(moi)) : ''}`];
  },
  actes: () => {
    const l = actes.filter(a => !vu.type || (vu.type === 'autres' ? !['naissance', 'mariage', 'deces'].includes(a.type) : a.type === vu.type)).sort((a, b) => a.an - b.an);
    return ['Actes', `<div class="segments">${[['', 'Tout'], ['naissance', 'Naiss.'], ['mariage', 'Mariages'], ['deces', 'Décès'], ['autres', 'Autres']].map(([k, t]) => `<button data-type="${k}" aria-pressed="${vu.type === k}">${t}</button>`).join('')}</div><div class="grille">${l.map(vignette).join('')}</div>`];
  },
  notes: () => ['Notes', `<div class="murs">${[...vu.ajoutees, ...notes].map(n => `<article class="post"><a data-va="n.${n.id}" href="#"><h3>${esc(n.titre)}</h3><p>${esc(n.texte)}</p></a>${taches([n])}<footer>${n.qui.map(x => rond(qui(x))).join('')}<time>${n.date}</time></footer></article>`).join('')}</div><button class="flottant" data-capture aria-label="Nouvelle note">${ic('plus')}</button>`],
  chercher: () => ['Chercher', `<input type="search" placeholder="Nom, lieu, année, cote" aria-label="Chercher"><div class="resultats">${groupe('Personnes', personnes.slice(0, 6).map(p => rangP(p)).join(''))}</div>`],
};

const PANNEAUX = {
  p: id => {
    const p = qui(id), f = preuves(p);
    const onglets = {
      vie: () => `<ol class="frise">${f.map(x => `<li class="${x.etat}"><time>${x.an}</time><div><b>${esc(x.nom)}</b><small>${esc(x.lieu)}</small>${x.actes[0] ? `<a data-va="a.${x.actes[0].id}" href="#">${x.actes[0].scan ? scan(x.actes[0]) : '<span>Voir la référence</span>'}</a>` : '<em>Aucune preuve pour l’instant</em>'}</div></li>`).join('')}</ol>`,
      actes: () => `<div class="grille">${actesDe(id).map(vignette).join('')}</div>`,
      famille: () => groupe('Parents', parents(p).map(x => rangP(x)).join('')) + groupe('Conjoint', couples(p).map(c => rangP(c.avec, `Mariés en ${c.an}`)).join('')) + groupe('Enfants', enfants(p).map(x => rangP(x)).join('')) + groupe('Frères et sœurs', fratrie(p).map(x => rangP(x)).join('')),
      notes: () => groupe('Notes', notes.filter(n => n.qui.includes(id)).map(n => rangee(`n.${n.id}`, ic('notes'), n.titre, n.date)).join('')) || '<p class="rien">Aucune note.</p>',
    };
    return [p.complet, `<header class="hero">${rond(p, 'grand')}<h1>${esc(p.complet)}</h1><p>${esc(vie(p))} · ${esc(p.nl)}<br>${esc(p.metier)}</p></header>
      <div class="segments">${[['vie', 'Vie'], ['famille', 'Famille'], ['actes', 'Actes'], ['notes', 'Notes']].map(([k, t]) => `<button data-onglet="${k}" aria-pressed="${vu.onglet === k}">${t}</button>`).join('')}</div>${onglets[vu.onglet]()}`];
  },
  a: id => {
    const a = acte(id), s = source(a.source), ordre = [...actes].sort((x, y) => x.an - y.an), i = ordre.indexOf(a);
    return [TYPES[a.type], `<div class="visio" data-acte="${a.id}" data-avant="${ordre[i - 1]?.id ?? ''}" data-apres="${ordre[i + 1]?.id ?? ''}">${a.scan ? `<button data-zoom title="Agrandir">${scan(a)}</button>` : '<p>Image à trouver</p>'}</div>
      <div class="fiche-acte"><h1>${esc(a.titre)}</h1><p class="meta">${esc(a.date)} · ${esc(a.lieu)}</p>${a.texte ? `<p class="trans">${esc(a.texte)}</p>` : ''}
      ${groupe('Personnes', a.qui.map(x => rangP(qui(x))).join(''))}${groupe('Source', rangee(`s.${s.id}`, ic('notes'), `${s.cote} · ${a.page}`, s.depot))}</div>`];
  },
  s: id => {
    const l = actes.filter(a => a.source === id), s = source(id);
    return [s.cote, `<header class="hero"><h1>${esc(s.titre)}</h1><p>${esc(s.depot)}</p></header><div class="grille">${l.map(vignette).join('')}</div>`];
  },
  n: id => {
    const n = [...vu.ajoutees, ...notes].find(x => x.id === id);
    return ['Note', `<article class="lecture"><h1>${esc(n.titre)}</h1><p contenteditable>${esc(n.texte)}</p><div class="bloc">${taches([n])}</div>${groupe('Personnes', n.qui.map(x => rangP(qui(x))).join(''))}${groupe('Actes', n.actes.map(x => rangee(`a.${x}`, ic('actes'), acte(x).titre, String(acte(x).an))).join(''))}</article>`];
  },
};

/** L'adresse : #onglet/p.jean/a.a2 … */
const pile = () => location.hash.slice(1).split('/').filter(Boolean);
function montrer() {
  const [r = 'famille', ...suite] = pile();
  const racine = RACINES[r] ? r : 'famille';
  const tous = [RACINES[racine](), ...suite.map(x => PANNEAUX[x[0]](x.slice(2)))];
  app.innerHTML = `<main>${tous.map(([titre, corps], i) => `<section class="panneau${i === tous.length - 1 ? ' dessus' : ''}${i && suite[i - 1][0] === 'a' ? ' large' : ''}" data-rang="${i}"><header class="barre">${i ? `<button data-retour="${i}">${ic('g')}<span>${esc(tous[i - 1][0])}</span></button>` : ''}<strong>${esc(titre)}</strong></header>${i ? '' : `<h1 class="grand-titre">${titre}</h1>`}${corps}</section>`).join('')}</main>
    <nav class="onglets">${[['famille', 'Famille'], ['actes', 'Actes'], ['notes', 'Notes'], ['chercher', 'Chercher']].map(([k, t]) => `<a href="#${k}"${k === racine ? ' aria-current="page"' : ''}>${ic(k === 'chercher' ? 'loupe' : k)}<span>${t}</span></a>`).join('')}</nav>`;
  const m = app.querySelector('main');
  m.scrollLeft = m.scrollWidth;
}

app.addEventListener('click', e => {
  const b = e.target.closest('[data-va],[data-retour],[data-centre],[data-type],[data-onglet],[data-zoom],[data-capture]');
  if (!b) return;
  e.preventDefault();
  const x = b.dataset, l = pile().length ? pile() : ['famille'];
  if (x.va) {
    // depuis une colonne du milieu, on repart de là
    const rang = Number(b.closest('.panneau').dataset.rang);
    if (x.va.startsWith('p.')) vu.onglet = 'vie';
    location.hash = [...l.slice(0, rang + 1), x.va].join('/');
  } else if (x.retour) location.hash = l.slice(0, Number(x.retour)).join('/');
  else if (x.centre) { vu.centre = x.centre; montrer(); }
  else if ('type' in x) { vu.type = x.type; montrer(); }
  else if (x.onglet) { vu.onglet = x.onglet; montrer(); }
  else if ('zoom' in x) b.classList.toggle('grand');
  else {
    const texte = prompt('Nouvelle note');
    if (texte?.trim()) { vu.ajoutees.unshift({ id: `x${vu.ajoutees.length}`, titre: texte.trim().slice(0, 60), texte: '', date: 'à l’instant', qui: [], actes: [], taches: [] }); montrer(); }
  }
});
app.addEventListener('input', e => {
  if (e.target.type !== 'search') return;
  const m = plier(e.target.value);
  app.querySelector('.resultats').innerHTML = (groupe('Personnes', personnes.filter(p => plier(`${p.complet} ${p.nl} ${p.n}`).includes(m)).slice(0, 8).map(p => rangP(p)).join(''))
    + groupe('Actes', actes.filter(a => plier(`${a.titre} ${a.lieu} ${a.an} ${source(a.source).cote}`).includes(m)).slice(0, 8).map(a => rangee(`a.${a.id}`, ic('actes'), a.titre, `${a.an} · ${a.lieu}`)).join(''))) || '<p class="rien">Rien.</p>';
});
app.addEventListener('change', e => { const k = e.target.dataset.tache; if (k && !vu.faites.delete(k)) vu.faites.add(k); });
/* Glisser sur l'image : l'acte d'avant ou d'après, comme dans une photothèque. */
let depart = null;
app.addEventListener('touchstart', e => { depart = e.touches.length === 1 && e.target.closest('.visio') && !e.target.closest('.grand') ? e.touches[0].clientX : null; }, { passive: true });
app.addEventListener('touchend', e => {
  if (depart === null) return;
  const d = e.changedTouches[0].clientX - depart, v = e.target.closest('.visio');
  const vers = d < -60 ? v.dataset.apres : d > 60 ? v.dataset.avant : '';
  if (vers) location.replace(`#${[...pile().slice(0, -1), `a.${vers}`].join('/')}`);
});
addEventListener('hashchange', montrer);
montrer();
