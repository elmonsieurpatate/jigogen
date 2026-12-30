/** « Revue » : la famille se lit. Index chronologique, biographie annotée, journal. */
import { TYPES, acte, actes, actesDe, couples, enfants, esc, fratrie, notes, parents, personnes, plier, qui, scan, source, sources, vie } from '../commun/donnees.js';

const app = document.getElementById('app');
const vu = { type: '', faites: new Set() };
const L = p => `<a class="nom" href="#personne/${p.id}">${esc(p.complet)}</a>`;
const liste = l => l.map(L).join(l.length > 2 ? ', ' : ' et ');

function chronologie() {
  const l = actes.filter(a => !vu.type || a.type === vu.type).sort((a, b) => a.an - b.an);
  const tranches = Map.groupBy(l, a => Math.floor(a.an / 10) * 10);
  return `<header class="une"><h1>Le fonds</h1><p>${actes.length} pièces, de ${Math.min(...actes.map(a => a.an))} à ${Math.max(...actes.map(a => a.an))}.</p></header>
    <nav class="rubriques">${[['', 'Tout'], ...Object.entries(TYPES)].map(([k, t]) => `<button data-type="${k}"${vu.type === k ? ' aria-current="true"' : ''}>${t}</button>`).join('')}</nav>
    ${[...tranches].map(([d, x]) => `<section class="decennie"><h2>${d}</h2><ol>${x.map(a => `<li><a href="#acte/${a.id}"><time>${a.an}</time><span class="titre">${esc(a.titre)}</span><span class="ref">${esc(a.lieu)} · ${esc(source(a.source).cote)}, ${esc(a.page)}${a.scan ? '' : ' · <em>image à trouver</em>'}</span>${a.scan ? `<span class="extrait">${scan(a)}</span>` : ''}</a></li>`).join('')}</ol></section>`).join('')}`;
}

function lecture(id) {
  const a = acte(id), ordre = [...actes].sort((x, y) => x.an - y.an), i = ordre.indexOf(a), s = source(a.source);
  const voisin = (d, t) => (ordre[i + d] ? `<a href="#acte/${ordre[i + d].id}">${t}</a>` : '<span></span>');
  return `<article class="lecture"><p class="surtitre">${TYPES[a.type]} · ${esc(a.date)} · ${esc(a.lieu)}</p><h1>${esc(a.titre)}</h1>
    <div class="planche"><figure>${a.scan ? `<button data-zoom title="Agrandir">${scan(a)}</button>` : '<div class="absent">L’image de cet acte n’a pas encore été retrouvée.</div>'}
      <figcaption><a href="#source/${s.id}">${esc(s.depot)}, ${esc(s.cote)}</a>, ${esc(a.page)}${a.lien ? ' · <a href="#" data-factice>consulter en ligne</a>' : ''}</figcaption></figure>
      <div class="texte">${a.texte ? `<p class="lettrine">${esc(a.texte)}</p>` : '<p class="pale">Pas encore transcrit.</p>'}<h2>On y rencontre</h2><p>${liste(a.qui.map(qui))}.</p></div></div>
    <nav class="pagination">${voisin(-1, '← Pièce précédente')}${voisin(1, 'Pièce suivante →')}</nav></article>`;
}

/** La biographie se compose des faits ; chaque affirmation renvoie à sa preuve. */
function biographie(id) {
  const p = qui(id), l = actesDe(id), il = p.sexe === 'F' ? 'Elle' : 'Il';
  const note = a => (a ? `<sup><button data-preuve="${a.id}">${l.indexOf(a) + 1}</button></sup>` : '<sup class="sans" title="Sans preuve">?</sup>');
  const le = (type, f = () => true) => l.find(a => a.type === type && f(a));
  const naissance = le('naissance', a => a.qui[0] === id), deces = le('deces', a => a.qui[0] === id);
  const phrases = [`${esc(p.complet)} naît${naissance ? ` le ${esc(naissance.date)}` : ` en ${p.n}`} à ${esc(p.nl)}${note(naissance)}${parents(p).length ? `, enfant de ${liste(parents(p))}` : ''}. ${il} est ${esc(p.metier.toLowerCase())}.`];
  for (const c of couples(p)) {
    const m = le('mariage', a => a.an === c.an), des = enfants(p);
    phrases.push(`En ${c.an}, à ${esc(c.lieu)}, ${il.toLowerCase()} épouse ${L(c.avec)}${note(m)}.${des.length ? ` Ils ont ${des.length === 1 ? 'un enfant' : `${des.length} enfants`} : ${liste(des)}.` : ''}`);
  }
  const autres = l.filter(a => ['recensement', 'militaire'].includes(a.type));
  if (autres.length) phrases.push(`On retrouve sa trace ${autres.map(a => `${a.type === 'militaire' ? 'au registre matricule' : 'au recensement'} de ${a.an}${note(a)}`).join(', ')}.`);
  if (p.d) phrases.push(`${il} meurt en ${p.d} à ${esc(p.dl)}${note(deces)}.`);
  return `<article class="bio"><p class="surtitre">${esc(vie(p))} · ${esc(p.nl)}</p><h1>${esc(p.prenom)}<br>${esc(p.nom)}</h1>
    <div class="recit">${phrases.map(t => `<p>${t}</p>`).join('')}${fratrie(p).length ? `<p>${il} a pour frères et sœurs ${liste(fratrie(p))}.</p>` : ''}</div>
    <section><h2>Preuves</h2><ol class="preuves">${l.map(a => `<li><a href="#acte/${a.id}">${esc(a.titre)}</a><span>${esc(source(a.source).cote)}, ${esc(a.page)}${a.scan ? '' : ' · image manquante'}</span></li>`).join('') || '<li class="pale">Aucune pièce.</li>'}</ol></section>
    ${notes.some(n => n.qui.includes(id)) ? `<section><h2>Dans le journal</h2><ul class="renvois">${notes.filter(n => n.qui.includes(id)).map(n => `<li><a href="#journal/${n.id}">${esc(n.titre)}</a></li>`).join('')}</ul></section>` : ''}</article>`;
}

const index = () => `<header class="une"><h1>Les personnes</h1><p>Index de la famille.</p></header><div class="index">${[...Map.groupBy([...personnes].sort((a, b) => a.nom.localeCompare(b.nom) || a.n - b.n), p => p.nom)]
  .map(([n, l]) => `<section><h2>${esc(n)}</h2><ul>${l.map(p => `<li><a href="#personne/${p.id}"><span>${esc(p.prenom)}</span><i></i><time>${esc(vie(p))}</time></a></li>`).join('')}</ul></section>`).join('')}</div>`;

const journal = () => `<header class="une"><h1>Journal de recherche</h1><p>Ce qu’on sait, ce qu’on cherche.</p></header><div class="journal">${notes.map(n => `<article id="${n.id}"><time>${n.date}</time><div><h2>${esc(n.titre)}</h2><p>${esc(n.texte)}</p>
  <ul class="taches">${n.taches.map(([t, f], i) => { const k = `${n.id}-${i}`, faite = vu.faites.has(k) ? !f : f; return `<li><label><input type="checkbox" data-tache="${k}"${faite ? ' checked' : ''}><span>${esc(t)}</span></label></li>`; }).join('')}</ul>
  <p class="marge">${liste(n.qui.map(qui))} · ${n.actes.map(a => `<a href="#acte/${a}">${esc(acte(a).titre)}</a>`).join(' · ')}</p></div></article>`).join('')}</div>`;

function registre(id) {
  const s = sources.find(x => x.id === id), l = actes.filter(a => a.source === id).sort((a, b) => a.an - b.an);
  return `<header class="une"><p class="surtitre">${esc(s.depot)} · ${esc(s.cote)}</p><h1>${esc(s.titre)}</h1></header><section class="decennie"><ol>${l.map(a => `<li><a href="#acte/${a.id}"><time>${a.an}</time><span class="titre">${esc(a.titre)}</span><span class="ref">${esc(a.page)}</span></a></li>`).join('')}</ol></section>`;
}

const PAGES = { fonds: chronologie, acte: lecture, personnes: index, personne: biographie, journal, source: registre };
const RUBRIQUE = { acte: 'fonds', source: 'fonds', personne: 'personnes' };
function montrer() {
  const [p, id] = location.hash.slice(1).split('/');
  const page = PAGES[p] ? p : 'fonds';
  app.innerHTML = `<header class="tete"><a class="titre-revue" href="#fonds">Les Kerlann</a><nav>${[['fonds', 'Le fonds'], ['personnes', 'Personnes'], ['journal', 'Journal']].map(([h, t]) => `<a href="#${h}"${(RUBRIQUE[page] ?? page) === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav><button data-chercher>Chercher</button></header>
    <main>${PAGES[page](id)}</main><dialog></dialog>`;
  scrollTo(0, 0);
  if (page === 'journal' && id) document.getElementById(id)?.scrollIntoView();
}

function feuille(html) {
  const d = app.querySelector('dialog');
  d.innerHTML = `<button class="fermer" data-fermer>Fermer</button>${html}`;
  if (!d.open) d.showModal();
  return d;
}
app.addEventListener('click', e => {
  const b = e.target.closest('button,[data-factice]'), d = app.querySelector('dialog');
  if (e.target === d) d.close();
  if (!b) return;
  if ('type' in b.dataset) { vu.type = b.dataset.type; app.querySelector('main').innerHTML = chronologie(); }
  else if (b.dataset.preuve) { const a = acte(b.dataset.preuve); feuille(`<p class="surtitre">${TYPES[a.type]} · ${esc(a.date)}</p><h2>${esc(a.titre)}</h2>${a.scan ? `<figure>${scan(a)}</figure>` : '<p class="pale">Image à trouver.</p>'}<p>${esc(a.texte)}</p><a class="suite" href="#acte/${a.id}">Lire la pièce →</a>`); }
  else if (b.hasAttribute('data-zoom')) b.classList.toggle('grand');
  else if (b.hasAttribute('data-factice')) e.preventDefault();
  else if (b.hasAttribute('data-fermer')) d.close();
  else if (b.hasAttribute('data-chercher')) {
    const f = feuille('<input type="search" placeholder="Un nom, un lieu, une année…" aria-label="Chercher"><ul class="renvois"></ul>');
    f.querySelector('input').focus();
    f.querySelector('input').oninput = x => {
      const m = plier(x.target.value);
      f.querySelector('ul').innerHTML = m.length < 2 ? '' : [...personnes.filter(p => plier(p.complet).includes(m)).map(p => [`personne/${p.id}`, p.complet, vie(p)]), ...actes.filter(a => plier(`${a.titre} ${a.lieu} ${a.an}`).includes(m)).map(a => [`acte/${a.id}`, a.titre, a.an])]
        .map(([h, t, s]) => `<li><a href="#${h}">${esc(t)} <span>${esc(s)}</span></a></li>`).join('') || '<li class="pale">Rien.</li>';
    };
  }
});
app.addEventListener('change', e => { const k = e.target.dataset.tache; if (k && !vu.faites.delete(k)) vu.faites.add(k); });
addEventListener('hashchange', montrer);
montrer();
