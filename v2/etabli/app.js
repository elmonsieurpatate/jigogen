/** « Établi » : un poste de travail. Tableaux triables, inspecteur, preuves manquantes en évidence. */
import { TYPES, acte, actes, actesDe, couples, enfants, esc, notes, parents, personnes, plier, preuves, qui, scan, source, sources, vie } from '../commun/donnees.js';

const app = document.getElementById('app');
const vu = { vue: 'tous', q: '', tri: 'an', sens: 1, sel: 'a6', faites: new Set(), note: 'n1' };
const I = { actes: 'M5 3h10l4 4v14H5zM15 3v4h4M8 12h8M8 16h8', gens: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14.5a7 7 0 0 1 4 6.5', notes: 'M5 4h14v16H5zM9 4v16M12 9h4M12 13h4', sources: 'M3 7l9-4 9 4v2H3zM5 10v8M10 10v8M14 10v8M19 10v8M3 21h18', loupe: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4', x: 'M6 6l12 12M18 6 6 18', g: 'M15 5l-7 7 7 7', img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', lien: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1', txt: 'M4 6h16M4 12h16M4 18h10' };
const ic = k => `<svg class="ic" viewBox="0 0 24 24"><path d="${I[k]}"/></svg>`;
const VUES = { tous: ['Tous', () => true], sans: ['Sans image', a => !a.scan], atranscrire: ['À transcrire', a => a.scan && !a.texte && a.type !== 'photo'] };
const ETATS = { prouve: 'Prouvé', indice: 'À confirmer', manque: 'Manquant' };
const pieces = a => `<span class="pieces">${[[a.scan, 'img', 'Image'], [a.lien, 'lien', 'Lien'], [a.texte, 'txt', 'Transcription']].map(([ok, k, t]) => `<span class="${ok ? 'oui' : ''}" title="${t} : ${ok ? 'oui' : 'non'}">${ic(k)}</span>`).join('')}</span>`;
const jauge = p => `<span class="jauge" aria-label="${preuves(p).filter(f => f.etat === 'prouve').length} faits prouvés sur ${preuves(p).length}">${preuves(p).map(f => `<i class="${f.etat}" title="${f.nom} : ${ETATS[f.etat]}"></i>`).join('')}</span>`;
const lienP = p => `<a class="puce" href="#personne/${p.id}">${esc(p.complet)}</a>`;

/** Les colonnes : clé, titre, valeur triée, cellule. Une ligne = un objet. */
function tableau(cols, lignes, cle, classe) {
  const col = cols.find(c => c[0] === vu.tri) ?? cols[0];
  const l = [...lignes].sort((a, b) => vu.sens * String(col[2](a)).localeCompare(String(col[2](b)), 'fr', { numeric: true }));
  return `<table class="${classe}"><thead><tr>${cols.map(c => `<th class="c-${c[0]}"><button data-tri="${c[0]}">${c[1]}${vu.tri === c[0] ? (vu.sens > 0 ? ' ↑' : ' ↓') : ''}</button></th>`).join('')}</tr></thead><tbody>${l.map(o => `<tr tabindex="0" data-${cle}="${o.id}"${o.id === vu.sel ? ' class="sel"' : ''}>${cols.map(c => `<td class="c-${c[0]}">${c[3](o)}</td>`).join('')}</tr>`).join('')}</tbody></table>${l.length ? '' : '<p class="vide">Aucun résultat.</p>'}`;
}
const filtreQ = t => !vu.q || plier(t).includes(plier(vu.q));
const tableActes = (l = actes.filter(a => VUES[vu.vue][1](a) && filtreQ(`${a.titre} ${a.lieu} ${a.an} ${a.qui.map(x => qui(x).complet).join(' ')}`))) => tableau([
  ['titre', 'Acte', a => a.titre, a => `<b>${esc(a.titre)}</b><small>${TYPES[a.type]} · ${a.an} · ${esc(a.lieu)}</small>`], ['an', 'Année', a => a.an, a => a.an], ['type', 'Type', a => TYPES[a.type], a => TYPES[a.type]],
  ['lieu', 'Lieu', a => a.lieu, a => esc(a.lieu)], ['cote', 'Cote', a => source(a.source).cote, a => esc(source(a.source).cote)], ['pieces', 'Pièces', a => Number(a.scan) * 4 + Number(a.lien) + Number(!!a.texte), pieces]], l, 'acte', 'actes');

function inspecteur(id) {
  const a = acte(id);
  if (!a) return '';
  return `<div class="insp-tete"><b>${TYPES[a.type]}</b><button data-fermer aria-label="Fermer">${ic('x')}</button></div>
    ${a.scan ? `<button class="apercu" data-voir="${a.id}">${scan(a)}<span>Ouvrir</span></button>` : '<div class="apercu vide">Image manquante<br><small>Chercher dans ' + esc(source(a.source).cote) + ', ' + esc(a.page) + '</small></div>'}
    <h2>${esc(a.titre)}</h2><dl><dt>Date</dt><dd>${esc(a.date)}</dd><dt>Lieu</dt><dd>${esc(a.lieu)}</dd><dt>Source</dt><dd><a href="#sources/${a.source}">${esc(source(a.source).cote)}</a>, ${esc(a.page)}</dd></dl>
    <h3>Personnes</h3><p class="puces">${a.qui.map(x => lienP(qui(x))).join('')}</p><h3>Transcription</h3><p class="trans">${esc(a.texte) || '<em>À faire.</em>'}</p>`;
}

const PAGES = {
  actes: () => [`<div class="outils"><h1>Actes</h1><div class="segments">${Object.entries(VUES).map(([k, [t, f]]) => `<button data-vue="${k}" aria-pressed="${vu.vue === k}">${t}<em>${actes.filter(f).length}</em></button>`).join('')}</div><input type="search" placeholder="Filtrer…" aria-label="Filtrer" value="${esc(vu.q)}"></div><div class="zone">${tableActes()}</div>`, inspecteur(vu.sel)],
  personnes: () => [`<div class="outils"><h1>Personnes</h1><p class="legende"><i class="prouve"></i>prouvé <i class="indice"></i>à confirmer <i class="manque"></i>manquant</p><input type="search" placeholder="Filtrer…" aria-label="Filtrer" value="${esc(vu.q)}"></div><div class="zone">${tableau([
    ['nom', 'Nom', p => p.nom + p.prenom, p => `<b>${esc(p.nom)} ${esc(p.prenom)}</b><small>${esc(vie(p))} · ${esc(p.metier)}</small>`], ['an', 'Né', p => p.n, p => p.n], ['lieu', 'Lieu', p => p.nl, p => esc(p.nl)], ['actes', 'Actes', p => actesDe(p.id).length, p => actesDe(p.id).length], ['etat', 'Preuves', p => preuves(p).filter(f => f.etat !== 'prouve').length, jauge]], personnes.filter(p => filtreQ(`${p.complet} ${p.nl}`)), 'personne', 'gens')}</div>`],
  personne: id => {
    const p = qui(id), f = preuves(p);
    const famille = [['Parents', parents(p)], ['Conjoint', couples(p).map(c => c.avec)], ['Enfants', enfants(p)]].filter(x => x[1].length);
    return [`<div class="outils"><a class="rond" href="#personnes" aria-label="Retour">${ic('g')}</a><h1>${esc(p.complet)}</h1><p class="sous">${esc(vie(p))} · ${esc(p.metier)}</p></div><div class="zone dossier">
      <div class="famille">${famille.map(([t, l]) => `<div><span>${t}</span>${l.map(lienP).join('')}</div>`).join('')}</div>
      <h2>Faits et preuves <em>${f.filter(x => x.etat === 'prouve').length} prouvés sur ${f.length}</em></h2>
      <table class="matrice"><thead><tr><th>Fait</th><th>Année</th><th>Lieu</th><th>Preuve</th><th>État</th></tr></thead><tbody>${f.map(x => `<tr><td><b>${esc(x.nom)}</b></td><td>${x.an}</td><td>${esc(x.lieu)}</td><td>${x.actes.map(a => `<button class="ref" data-acte="${a.id}">${esc(source(a.source).cote)}, ${esc(a.page)}</button>`).join('') || `<span class="piste">à chercher à ${esc(x.lieu)}</span>`}</td><td><span class="etat ${x.etat}">${ETATS[x.etat]}</span></td></tr>`).join('')}</tbody></table>
      <h2>Recherches liées</h2>${taches(notes.filter(n => n.qui.includes(id)))}</div>`, ''];
  },
  notes: () => {
    const n = notes.find(x => x.id === vu.note);
    return [`<div class="outils"><h1>Recherches</h1><p class="sous">${notes.flatMap(x => x.taches).filter(t => !t[1]).length} à faire</p></div><div class="zone carnet"><div class="pile">${notes.map(x => `<button data-note="${x.id}" aria-pressed="${x.id === vu.note}"><b>${esc(x.titre)}</b><small>${x.date} · ${x.taches.filter(t => !t[1]).length} à faire</small></button>`).join('')}</div>
      <article><h2 contenteditable>${esc(n.titre)}</h2><p contenteditable>${esc(n.texte)}</p><h3>À faire</h3>${taches([n])}<h3>Liés</h3><p class="puces">${n.qui.map(x => lienP(qui(x))).join('')}${n.actes.map(a => `<button class="puce" data-acte="${a}">${esc(acte(a).titre)}</button>`).join('')}</p></article></div>`];
  },
  sources: id => [`<div class="outils"><h1>Sources</h1><p class="sous">${sources.length} fonds</p></div><div class="zone">${sources.map(s => `<details${s.id === (id || 's2') ? ' open' : ''}><summary><b>${esc(s.cote)}</b><span>${esc(s.titre)}<small>${esc(s.depot)}</small></span><em>${actes.filter(a => a.source === s.id).length}</em></summary>${tableActes(actes.filter(a => a.source === s.id))}</details>`).join('')}</div>`, inspecteur(vu.sel)],
};
const taches = l => `<ul class="taches">${l.flatMap(n => n.taches.map(([t, f], i) => { const k = `${n.id}-${i}`, faite = vu.faites.has(k) ? !f : f; return `<li><label><input type="checkbox" data-tache="${k}"${faite ? ' checked' : ''}><span>${esc(t)}</span></label></li>`; })).join('') || '<li class="vide">Rien.</li>'}</ul>`;

const NAV = [['actes', 'Actes', 'actes'], ['personnes', 'Personnes', 'gens'], ['notes', 'Recherches', 'notes'], ['sources', 'Sources', 'sources']];
const large = () => matchMedia('(min-width:900px)').matches;
function montrer(remonter = true) {
  const [p, id] = location.hash.slice(1).split('/');
  const page = PAGES[p] ? p : 'actes';
  const [corps, insp = ''] = PAGES[page](id);
  app.innerHTML = `<nav class="rail"><a class="logo" href="#actes">K</a>${NAV.map(([h, t, k]) => `<a href="#${h}"${(page === 'personne' ? 'personnes' : page) === h ? ' aria-current="page"' : ''}>${ic(k)}<span>${t}</span></a>`).join('')}<button data-palette>${ic('loupe')}<span>Chercher</span></button></nav>
    <main>${corps}</main>${insp ? `<aside class="insp${remonter && !large() ? ' cache' : ''}">${insp}</aside>` : '<aside class="insp cache"></aside>'}<dialog></dialog>`;
  app.className = insp && large() ? 'avec' : '';
}
function choisir(id) {
  vu.sel = id;
  const a = app.querySelector('.insp');
  a.innerHTML = inspecteur(id);
  a.classList.remove('cache');
  app.className = large() ? 'avec' : '';
  app.querySelectorAll('tr.sel').forEach(t => t.classList.remove('sel'));
  app.querySelector(`tr[data-acte="${id}"]`)?.classList.add('sel');
}
const dialogue = html => { const d = app.querySelector('dialog'); d.innerHTML = html; if (!d.open) d.showModal(); return d; };
function palette() {
  const d = dialogue('<input type="search" placeholder="Aller à une personne, un acte, une note, une cote…" aria-label="Chercher partout"><ul></ul>');
  const champ = d.querySelector('input');
  const tout = [...personnes.map(p => [`personne/${p.id}`, p.complet, 'Personne']), ...actes.map(a => [a.id, a.titre, 'Acte']), ...notes.map(n => [`notes/${n.id}`, n.titre, 'Note']), ...sources.map(s => [`sources/${s.id}`, `${s.cote} ${s.titre}`, 'Source'])];
  champ.oninput = () => { d.querySelector('ul').innerHTML = tout.filter(x => plier(x[1]).includes(plier(champ.value))).slice(0, 9).map(([h, t, g]) => `<li>${g === 'Acte' ? `<button data-aller="${h}">` : `<a href="#${h}">`}<span>${esc(t)}</span><em>${g}</em>${g === 'Acte' ? '</button>' : '</a>'}</li>`).join(''); };
  champ.oninput();
  champ.focus();
}

app.addEventListener('click', e => {
  const d = app.querySelector('dialog'), c = e.target.closest('[data-tri],[data-vue],[data-acte],[data-personne],[data-note],[data-fermer],[data-voir],[data-palette],[data-aller]');
  if (e.target === d) return d.close();
  if (!c) return;
  const x = c.dataset;
  if (x.tri) { vu.sens = vu.tri === x.tri ? -vu.sens : 1; vu.tri = x.tri; montrer(false); }
  else if (x.vue) { vu.vue = x.vue; montrer(); }
  else if (x.personne) location.hash = `personne/${x.personne}`;
  else if (x.note) { vu.note = x.note; montrer(); }
  else if (x.acte) { if (app.querySelector('.insp')) choisir(x.acte); }
  else if (x.aller) { d.close(); vu.sel = x.aller; if (location.hash === '#actes') choisir(x.aller); else { location.hash = 'actes'; setTimeout(() => choisir(x.aller)); } }
  else if (c.hasAttribute('data-palette')) palette();
  else if (x.voir) dialogue(`<div class="visio">${scan(acte(x.voir))}</div><button class="puce" data-fermer>Fermer</button>`).className = 'grand';
  else if (d.open) { d.close(); d.className = ''; } else { app.querySelector('.insp').classList.add('cache'); app.className = ''; }
});
app.addEventListener('input', e => { if (e.target.matches('.outils input')) { vu.q = e.target.value; const [p] = location.hash.slice(1).split('/'); const tmp = document.createElement('div'); tmp.innerHTML = PAGES[PAGES[p] ? p : 'actes']()[0]; app.querySelector('.zone').replaceWith(tmp.querySelector('.zone')); } });
app.addEventListener('change', e => { const k = e.target.dataset.tache; if (k && !vu.faites.delete(k)) vu.faites.add(k); });
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); palette(); return; }
  if (e.target.matches('input,[contenteditable]')) return;
  if (e.key === '/') { e.preventDefault(); palette(); }
  const lignes = [...app.querySelectorAll('tr[data-acte]')], i = lignes.findIndex(t => t.dataset.acte === vu.sel);
  const n = e.key === 'j' || e.key === 'ArrowDown' ? i + 1 : e.key === 'k' || e.key === 'ArrowUp' ? i - 1 : -1;
  if (lignes[n]) { e.preventDefault(); choisir(lignes[n].dataset.acte); lignes[n].scrollIntoView({ block: 'nearest' }); }
});
addEventListener('hashchange', () => { vu.q = ''; montrer(); });
montrer();
