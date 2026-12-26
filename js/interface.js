/**
 * L'interface Jigo Tree (app.html). Elle affiche les pages ; l'arbre et les
 * données viennent du moteur, chargé dans le cadre #moteur (voir moteur.js).
 */
import { fabriquerZip, ouvrirFichier } from './archive.js';
import { dossierDe, grille, vue as vueMedia } from './explorateur.js';
import { deposer, effacer, envoyer, estImage, urlDe } from './medias.js';
import { CHAMPS, NIVEAUX, OPERATEURS, complete, filtrer, plier, sansValeur, trier } from './filtres.js';
import { listerSauvegardes, sauvegarder, supprimerSauvegarde, titreSauvegarde, urlSauvegarde } from './sauvegardes.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const sansAccents = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

let M = null;                  // le moteur, une fois l'arbre chargé
let page = 'home';
let compte = { email: '', admin: false, visiteur: false };
// la page Personnes : ce qu'on cherche, trie et filtre (gardé tant que la page reste ouverte)
const depart = () => ({ tris: [{ champ: 'nom', desc: false }, { champ: 'prenom', desc: false }], conditions: [], unSeul: false });
let recherche = '', vue = depart();
let vu = null;                   // la personne affichée dans la fenêtre
let edite = null, lien = null, initial = {};   // la page d'édition
let retourVers = 'people';
let lignee = false;              // des ancêtres ou descendants sont mis en avant
let apercu = null;             // GEDCOM choisi, pas encore importé
let ajout = null;              // arbre d'un proche à rattacher : { nom, texte, gens, moi, lui }

const TITRES = {
  home: ['Vue d’ensemble', 'Bienvenue dans votre espace familial'],
  tree: ['Arbre familial', 'Explorez les liens et les générations'],
  map: ['Carte des lieux', 'Les lieux de votre famille'],
  people: ['Personnes', 'Consultez et organisez les individus de l’arbre'],
  sources: ['Sources & documents', 'Gardez la trace de chaque preuve'],
  gedcom: ['GEDCOM', 'Importer et exporter votre arbre'],
  fiche: ['Édition', 'Modifiez la fiche, puis enregistrez'],
  admin: ['Administration', 'Gérez les accès et la qualité des données'],
  settings: ['Paramètres', 'Personnalisez votre espace de recherche'],
};
const COULEURS = ['#ffded2', '#e7e2ff', '#dff1ed', '#ffefcf', '#e1eaff', '#f8dfeb'];

// ── Données ──────────────────────────────────────────────────────────────
const gens = () => [...(M?.state.individuals.values() || [])];
const personne = id => M.state.individuals.get(id);
const nom = p => p.displayName || p.name || p.id;
const initiales = p => (((p.givn || nom(p))[0] || '') + ((p.surn || '')[0] || '')).toUpperCase();
const rond = (p, i = 0) => `<div class="person-pic" style="background:${COULEURS[i % 6]};color:#3b3566">${esc(initiales(p))}</div>`;
const statut = p => { const n = M.niveau(p); return n === null ? '<span class="tag">À documenter</span>'
  : `<span class="status"${n < 2 ? ' style="background:#fdeedd;color:#b7791f"' : ''}>${NIVEAUX[n]}</span>`; };
const parents = p => (p.famc || []).flatMap(f => { const x = M.state.families.get(f); return x ? [x.husb, x.wife] : []; })
  .map(i => i && personne(i)).filter(Boolean);
const vide = texte => `<p style="color:var(--muted)">${texte}</p>`;

// Les dates GEDCOM « 12 MAR 1914 » se lisent et se saisissent en 12/03/1914.
const MOIS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
function dateFr(d) {
  if (/^ABT /.test(d || '')) return `ca. ${dateFr(d.slice(4))}`;
  const m = /^(\d{1,2}) ([A-Z]{3}) (\d{4})$/.exec(d || '');
  return m && MOIS.includes(m[2]) ? `${m[1].padStart(2, '0')}/${String(MOIS.indexOf(m[2]) + 1).padStart(2, '0')}/${m[3]}` : d || '';
}
function dateGed(v) {
  const env = /^(?:ca\.?|vers|env\.?|~)\s*(.+)$/i.exec(v);        // « ca. 1900 » : date approchée
  if (env) return `ABT ${dateGed(env[1])}`;
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(v);
  return m && MOIS[m[2] - 1] ? `${Number(m[1])} ${MOIS[m[2] - 1]} ${m[3]}` : v;
}

/** Une date GEDCOM en nombre triable AAAAMMJJ ; null sans année. */
function quand(d) {
  const an = /\b(\d{4})\b/.exec(d || '')?.[1];
  if (!an) return null;
  const m = /(?:\b(\d{1,2}) )?\b([A-Z]{3}) \d{4}/.exec(d);
  const mois = m ? MOIS.indexOf(m[2]) + 1 : 0;
  return an * 10000 + mois * 100 + (mois && m[1] ? Number(m[1]) : 0);
}
const decede = p => Boolean(p.deceased || p.death?.date || p.death?.plac
  || (p.birthYear && p.birthYear <= new Date().getFullYear() - 100));
/** Âge au décès, ou aujourd'hui ; null quand les dates manquent. */
function age(p) {
  const n = quand(p.birth?.date);
  const auj = new Date();
  const fin = decede(p) ? quand(p.death?.date) : auj.getFullYear() * 10000 + (auj.getMonth() + 1) * 100 + auj.getDate();
  if (!n || !fin) return null;
  // sans mois ni jour d'un côté, on ne compare que les années
  const a = n % 10000 && fin % 10000 ? Math.floor((fin - n) / 10000) : Math.floor(fin / 10000) - Math.floor(n / 10000);
  return a >= 0 && a < 125 ? a : null;
}

/** Ce que le tri et les filtres savent d'une personne (voir filtres.js). */
function ligneDe(p, g) {
  return {
    p, nom: p.surn || null, prenom: p.givn || null,
    naissance: quand(p.birth?.date), deces: quand(p.death?.date), age: age(p),
    surete: M.niveau(p) ?? -1, generation: g.get(p.id) ?? null, sexe: p.sex || 'U', vie: decede(p) ? '0' : '1',
    lieuNaissance: p.birth?.plac || null, lieuDeces: p.death?.plac || null, metier: p.occu || null, notes: p.note || null,
    enfants: unions(p).reduce((n, u) => n + u.fam.chil.length, 0), parents: parents(p).length,
    sources: M.citations(p).length, photos: p.media?.length || 0,
  };
}

/** Les personnes retenues, dans l'ordre demandé. */
function chercherGens(g) {
  const mots = plier(recherche).split(/\s+/).filter(Boolean);
  const lignes = gens().filter(p => {
    const texte = plier([nom(p), p.givn, p.surn, p.birth?.date, p.birth?.plac, p.death?.date, p.death?.plac, p.occu, p.note].join(' '));
    return mots.every(m => texte.includes(m));
  }).map(p => ligneDe(p, g));
  return trier(filtrer(lignes, vue.conditions, vue.unSeul), vue.tris).map(l => l.p);
}

const liste = (attrs, options, choisi) => `<select class="range" ${attrs}>${options.map(([v, n]) =>
  `<option value="${esc(v)}"${String(v) === String(choisi) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
const champs = Object.entries(CHAMPS).map(([v, c]) => [v, c.nom]);

/** La saisie de la valeur d'une condition, selon le champ et l'opérateur. */
function saisie(c, i) {
  if (sansValeur(c.op)) return '';
  const { type, options } = CHAMPS[c.champ];
  if (type === 'liste') return liste(`data-cond="${i}" data-quoi="v" aria-label="Valeur"`, [['', 'Choisir…'], ...options], c.v);
  const champ = (cle, texte) => `<input class="range" data-cond="${i}" data-quoi="${cle}" value="${esc(c[cle] ?? '')}" placeholder="${texte}" aria-label="${texte}"${
    type === 'texte' ? ` list="valeurs-${c.champ}" autocomplete="off"` : ' type="number" inputmode="numeric"'}>`;
  const exemple = type === 'annee' ? 'ex. 1900' : 'Valeur';
  return c.op === 'entre' ? `<div class="deux">${champ('v', exemple)}${champ('v2', 'et…')}</div>` : champ('v', exemple);
}

/** Les valeurs déjà présentes dans l'arbre, proposées pendant la saisie. */
function suggestions() {
  const g = M.generations(), lignes = gens().map(p => ligneDe(p, g));
  return [...new Set(vue.conditions.map(c => c.champ))].filter(c => CHAMPS[c].type === 'texte').map(c =>
    `<datalist id="valeurs-${c}">${[...new Set(lignes.map(l => l[c]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'))
      .map(v => `<option value="${esc(v)}">`).join('')}</datalist>`).join('');
}

function panneau() {
  const tris = vue.tris.map((t, i) => `<div class="rang-tri">${
    liste(`data-tri="${i}" data-quoi="champ" aria-label="Critère de tri"`, champs, t.champ)}${
    liste(`data-tri="${i}" data-quoi="desc" aria-label="Sens du tri"`, [['0', '↑ Crois.'], ['1', '↓ Décr.']], t.desc ? '1' : '0')}
    <button type="button" class="retirer" data-moins-tri="${i}" aria-label="Retirer ce tri">×</button></div>`).join('');
  const conditions = vue.conditions.map((c, i) => `<div class="condition"><div class="rang-cond">${
    liste(`data-cond="${i}" data-quoi="champ" aria-label="Champ"`, champs, c.champ)}${
    liste(`data-cond="${i}" data-quoi="op" aria-label="Opérateur"`, Object.entries(OPERATEURS[CHAMPS[c.champ].type]), c.op)}
    <button type="button" class="retirer" data-moins-cond="${i}" aria-label="Retirer ce filtre">×</button></div>${saisie(c, i)}</div>`).join('');
  return `<h3>Trier (dans cet ordre)</h3>${tris}<button type="button" class="ajouter-regle" id="plusTri">＋ Ajouter un tri</button>
    <h3>Filtrer</h3>${vue.conditions.length > 1 ? liste('id="unSeul" aria-label="Combinaison des filtres"', [['0', 'Répondre à tous les filtres'], ['1', 'Répondre à au moins un']], vue.unSeul ? '1' : '0') : ''}
    ${conditions}<button type="button" class="ajouter-regle" id="plusCond">＋ Ajouter un filtre</button>
    <button type="button" class="lien" id="gensEffacer">Tout réinitialiser</button>${suggestions()}`;
}

/** Une personne dans la liste : ce qu'on sait d'elle d'un coup d'œil. */
function fiche(p, i, g) {
  const annee = d => /\b\d{4}\b/.exec(d || '')?.[0];
  const a = age(p), n = g.get(p.id);
  const dates = [annee(p.birth?.date) || '?', decede(p) ? annee(p.death?.date) || '?' : ''].filter(Boolean).join(' – ');
  const lieu = [p.birth?.plac, p.death?.plac].map(l => l?.split(',')[0]).filter(Boolean);
  const src = M.citations(p).length, ph = mediasDe(p).length;
  return `<div class="gens-ligne" data-fiche="${esc(p.id)}">${rond(p, i)}<div class="gens-info"><strong>${esc(nom(p))}</strong>
    <small>${esc([dates === '?' ? 'Dates inconnues' : dates, a === null ? '' : `${a} ans`, p.occu].filter(Boolean).join(' · '))}</small>
    ${lieu.length ? `<small>📍 ${esc([...new Set(lieu)].join(' → '))}</small>` : ''}
    <div class="gens-tags">${statut(p)}${n === undefined ? '' : `<span class="tag">Génération ${n > 0 ? '+' : ''}${n}</span>`}${src ? `<span class="tag">${src} source${src > 1 ? 's' : ''}</span>` : ''}${ph ? `<span class="tag">📷 ${ph}</span>` : ''}</div></div>${
    compte.visiteur ? '' : `<button type="button" class="crayon" data-editer="${esc(p.id)}" aria-label="Éditer">✎</button>`}</div>`;
}

/** Ne redessine que les résultats : le clavier reste en place pendant qu'on tape. */
function montrerGens() {
  const g = M.generations();
  const trouves = chercherGens(g);
  const actifs = vue.conditions.filter(complete).length;
  $('gensCompte').textContent = `${trouves.length} sur ${gens().length} fiches`;
  $('gensResume').textContent = `Tri et filtres${actifs ? ` · ${actifs} filtre${actifs > 1 ? 's' : ''}` : ''}`;
  $('gensListe').innerHTML = trouves.map((p, i) => fiche(p, i, g)).join('') || vide('Personne ne correspond.');
}
let panneauOuvert = false;
function refairePanneau() {
  $('gensPanneau').innerHTML = panneau();
  montrerGens();
}

function lieux() {
  const t = new Map();
  const noter = (l, k) => { if (!l) return; if (!t.has(l)) t.set(l, { birth: 0, union: 0, death: 0 }); t.get(l)[k]++; };
  for (const p of gens()) { noter(p.birth?.plac, 'birth'); noter(p.death?.plac, 'death'); }
  for (const f of M.state.families.values()) noter(f.marriages?.[0]?.plac, 'union');
  return [...t].map(([l, n]) => ({ lieu: l, ...n, total: n.birth + n.union + n.death })).sort((a, b) => b.total - a.total);
}
function sources() {
  return gens().flatMap(p => M.citations(p).map(c => {
    const lignes = M.state.otherLines || [];
    const at = lignes.findIndex(l => l.startsWith(`0 ${c.ref} SOUR`));
    let titre = c.ref || 'Source';
    for (let i = at + 1; at >= 0 && i < lignes.length && !lignes[i].startsWith('0 '); i++) {
      if (lignes[i].startsWith('1 TITL ')) { titre = lignes[i].slice(7); break; }
    }
    return { p, titre, quay: c.quay };
  }));
}
function alertes() {
  return gens().length ? M.checkTree() : [];
}
const nbGenerations = () => { const g = [...M.generations().values()]; return g.length ? Math.max(...g) - Math.min(...g) + 1 : 0; };

// ── Pages ────────────────────────────────────────────────────────────────
const stat = (titre, valeur, detail) => `<div class="stat"><div class="stat-head">${titre}</div><strong>${valeur}</strong><small>${detail}</small></div>`;
const carte = (titre, sous, corps, action = '') => `<article class="card"><div class="card-head"><div><h2>${titre}</h2><small>${sous}</small></div>${action}</div><div class="card-body">${corps}</div></article>`;
const entete = (titre, sous, action = '') => `<div class="page-head"><div><h1>${titre}</h1><p>${sous}</p></div>${action}</div>`;
const ligne = (p, i) => `<div class="person-row" data-fiche="${esc(p.id)}">${rond(p, i)}<div class="person-info"><strong>${esc(nom(p))}</strong><small>${
  esc([p.birthYear && `Né(e) en ${p.birthYear}`, p.birth?.plac].filter(Boolean).join(' · ') || 'À compléter')}</small></div>${statut(p)}</div>`;

const pages = {
  home() {
    const tous = gens(), moi = personne(M.centre()), src = sources(), al = alertes();
    const annees = tous.map(p => p.birthYear).filter(Boolean);
    const aVerifier = tous.filter(p => (M.niveau(p) ?? -1) < 2);
    // naissances par tranche de 20 ans
    const debut = Math.floor(Math.min(...annees) / 20) * 20;
    const barres = annees.length ? Array.from({ length: Math.floor((Math.max(...annees) - debut) / 20) + 1 }, (_, i) =>
      [debut + i * 20, annees.filter(a => a >= debut + i * 20 && a < debut + (i + 1) * 20).length]) : [];
    const max = Math.max(1, ...barres.map(b => b[1]));
    const taches = [
      ...al.slice(0, 2).map(a => ['LIEN', nom(personne(a.ids[0]) || { id: a.ids[0] }), 'Incohérence à vérifier', a.ids[0]]),
      ...tous.filter(p => !M.citations(p).length).slice(0, 2).map(p => ['DOC', `Ajouter une source à ${nom(p)}`, p.birth?.plac || 'Aucune source', p.id]),
      ...tous.filter(p => !p.birth?.plac).slice(0, 2).map(p => ['LIEU', 'Préciser le lieu de naissance', nom(p), p.id]),
    ].slice(0, 3);
    const n = (p, x, y, c = '') => p ? `<div class="node ${c}" style="left:${x}%;top:${y}%" data-fiche="${esc(p.id)}"><b>${esc(nom(p))}</b><small>${esc([p.birthYear, p.birth?.plac?.split(',')[0]].filter(Boolean).join(' — '))}</small></div>` : '';
    const [pere, mere] = moi ? parents(moi) : [];
    return `<div class="welcome"><div><h1>${compte.visiteur ? 'Bienvenue' : `Bonjour ${esc(moi?.givn?.split(' ')[0] || '')} 👋`}</h1><p>${compte.visiteur ? 'L’arbre de la famille, en consultation.' : 'Voici l’état de votre recherche familiale.'}</p></div></div>
    <div class="stats">${stat('Personnes recensées', tous.length, 'dans l’arbre')}${stat('Générations', nbGenerations(), annees.length ? `de ${Math.min(...annees)} à ${Math.max(...annees)}` : '')}${compte.visiteur ? '' :
      stat('Sources ajoutées', src.length, 'citations') + stat('À vérifier', aVerifier.length, 'fiches peu ou pas sourcées')}</div>
    <div class="layout2">${carte('Votre famille dans le temps', 'Naissances par période de 20 ans', barres.length ? `<div class="chart-area"><div class="chart-grid">${
      [max, Math.round(max / 2), 0].map(v => `<span><i>${v}</i></span>`).join('')}</div><div class="bars">${barres.map(([a, v]) =>
      `<div class="bar-group"><div class="bar" style="height:${v / max * 100}%"></div><span class="bar-label">${a}</span></div>`).join('')}</div></div>` : vide('Aucune date de naissance.'))}
    ${compte.visiteur ? '' : carte('À faire ensuite', 'Votre liste de recherche', `<div class="events">${taches.map(([a, b, c, id]) =>
      `<div class="event" data-fiche="${esc(id)}"><div class="event-date">${a}</div><div><strong>${esc(b)}</strong><small>${esc(c)}</small></div><span class="tag">À faire</span></div>`).join('') || vide('Rien à signaler.')}</div>`)}</div>
    <div class="bottom-grid">${carte('Ajouts récents', 'Dernières personnes ajoutées', tous.slice(-4).reverse().map(ligne).join('') || vide('Aucune personne.'),
      '<button class="btn secondary" data-go="people">Voir tout</button>')}
    ${carte('Votre arbre', 'Un aperçu de votre lignée', `<div class="mini-tree"><svg class="tree-lines" viewBox="0 0 500 220" preserveAspectRatio="none"><g stroke="var(--line)" stroke-width="2" fill="none"><path d="M250 190V115H125V70M250 115H375V70"/></g></svg>${
      n(pere, 25, 28)}${n(mere, 75, 28)}${n(moi, 50, 82, 'center')}</div>`, '<button class="btn secondary" data-go="tree">Ouvrir</button>')}</div>`;
  },

  people() {
    return `<div class="page-head"><div><h1>Personnes</h1><p id="gensCompte"></p></div><button class="btn" data-ajout>＋ Ajouter</button></div>
    <div class="card"><div class="gens-outils">
      <input class="range" id="personFilter" type="search" placeholder="Nom, lieu, métier, année…" value="${esc(recherche)}">
      <details id="gensDetails"${panneauOuvert ? ' open' : ''}><summary id="gensResume">Tri et filtres</summary><div id="gensPanneau">${panneau()}</div></details></div>
    <div id="gensListe"></div></div>`;
  },

  map() {
    const l = lieux();
    const places = [[52, 45], [30, 56], [70, 60], [45, 25], [40, 72], [66, 30], [22, 32], [78, 44]];
    return `${entete('Carte des lieux', 'Naissances, unions et décès', '<div class="map-legend"><span><i class="dot"></i>Lieu principal</span><span><i class="dot" style="background:#ed886f"></i>Autre</span></div>')}
    <div class="card"><div class="card-head"><div><h2>Votre histoire</h2><small>Carte schématique : les positions ne sont pas géographiques</small></div></div>
    <div class="map-panel"><div class="map-shape"></div><div class="map-lines"></div>${l.slice(0, 8).map((x, i) =>
      `<span class="map-label" style="left:${places[i][0]}%;top:calc(${places[i][1]}% + 30px);transform:translateX(-50%)">${esc(x.lieu.split(',')[0])}</span><div class="map-dot ${i ? 'sm' : ''}" style="left:${places[i][0]}%;top:${places[i][1]}%">${x.total}</div>`).join('')}</div></div>
    <div class="card" style="margin-top:16px"><div class="card-head"><h2>${l.length} lieux</h2></div><div class="table-wrap"><table class="table"><thead><tr><th>Lieu</th><th>Naissances</th><th>Unions</th><th>Décès</th></tr></thead><tbody>${l.map(x =>
      `<tr><td>${esc(x.lieu)}</td><td>${x.birth}</td><td>${x.union}</td><td>${x.death}</td></tr>`).join('')}</tbody></table></div></div>`;
  },

  sources() {
    const src = sources(), tous = gens();
    const sourcees = tous.filter(p => M.citations(p).length).length;
    return `${entete('Sources & documents', 'Chaque information rattachée à une preuve.')}
    <div class="stats">${stat('Sources totales', src.length, 'citations')}${stat('Personnes sourcées', tous.length ? Math.round(sourcees / tous.length * 100) + '%' : '—', 'au moins une source')}${
      stat('À compléter', tous.length - sourcees, 'fiches sans source')}${stat('Photos et documents', M.state.media.size, 'sur les fiches')}</div>
    <div class="card"><div class="card-head"><div><h2>Sources</h2><small>Touchez une ligne pour ouvrir la fiche et en ajouter</small></div></div><div class="table-wrap"><table class="table"><thead><tr><th>Document</th><th>Personne liée</th><th>Fiabilité</th></tr></thead><tbody>${src.map(s =>
      `<tr data-fiche="${esc(s.p.id)}"><td>${esc(s.titre)}</td><td>${esc(nom(s.p))}</td><td>${s.quay === null ? '—' : NIVEAUX[s.quay]}</td></tr>`).join('')}</tbody></table></div></div>`;
  },

  gedcom() {
    return `${entete('GEDCOM', 'Le format d’échange de tous les logiciels de généalogie.')}
    ${carte('Sauvegardes', 'Des copies de mon arbre, à restaurer au besoin', '<button class="btn" id="sauver">Sauvegarder maintenant</button><div id="sauvegardes"></div>')}
    <div style="height:16px"></div>
    ${carte('Exporter mon arbre', `${gens().length} personnes`, '<div class="boutons-export"><button class="btn" id="exporterZip">Exporter en .zip (avec photos)</button><button class="btn secondary" id="exporter">Exporter en .ged</button></div>')}
    <div style="height:16px"></div>
    ${carte('Rattacher l’arbre d’un proche', 'Ajoute sa famille à la mienne, sans rien remplacer', rattachement())}
    <div style="height:16px"></div>
    <div class="layout2"><div class="card"><div class="card-head"><h2>Importer un fichier</h2><span class="tag">.ged ou .zip</span></div><div class="card-body">
      <label class="upload" style="cursor:pointer"><div><strong>${apercu ? esc(apercu.nom) : 'Choisissez votre fichier'}</strong><p>${apercu ? `${apercu.personnes} personnes · ${apercu.familles} familles${apercu.medias.length ? ` · ${apercu.medias.length} photos` : ''}` : 'Touchez pour le sélectionner'}</p></div><input id="file" type="file" hidden></label>
      <div style="display:flex;justify-content:flex-end;margin-top:16px"><button class="btn" id="importer"${apercu ? '' : ' disabled style="opacity:.5"'}>Remplacer mon arbre</button></div></div></div>
    ${carte('Comment ça marche', '', `<div class="events">${[['Choisissez votre fichier GEDCOM', 'Un .ged, ou un .zip avec les photos.'], ['Vérifiez l’aperçu', 'Nombre de personnes et de familles.'], ['Confirmez l’import', 'Il remplace l’arbre affiché.']].map((e, i) =>
      `<div class="event"><div class="event-date"><b>${i + 1}</b></div><div><strong>${e[0]}</strong><small>${e[1]}</small></div></div>`).join('')}</div>`)}</div>`;
  },

  admin() {
    const tous = gens();
    const q = [['Fiches sans source', 'Personnes à documenter.', tous.filter(p => !M.citations(p).length).length],
      ['Incohérences', 'Dates ou liens à vérifier.', alertes().length],
      ['Fiches sans date de naissance', 'À retrouver.', tous.filter(p => !p.birth?.date).length]];
    return `${entete('Administration', 'Votre accès et la qualité des données.', compte.admin ? '<a class="btn" href="admin.html" style="text-decoration:none">Mot d’accès et accès Dot</a>' : '')}
    <div class="layout2">${carte('Membres de l’arbre', 'Le partage entre comptes n’existe pas encore', `<div class="person-row"><div class="person-pic">${esc(compte.email[0]?.toUpperCase())}</div><div class="person-info"><strong>${esc(compte.email)}</strong><small>Vous · propriétaire</small></div></div>`)}
    ${carte('Qualité des données', 'À traiter', q.map(([a, b, n]) => `<div class="setting-row"><div><strong>${a}</strong><small>${b}</small></div><b>${n}</b></div>`).join(''))}</div>`;
  },

  settings() {
    const r = M.affichage.r;
    const rang = (titre, sous, controle) => `<div class="setting-row"><div><strong>${titre}</strong><small>${sous}</small></div>${controle}</div>`;
    const choix = (cle, valeur, options) => `<select class="range" data-reglage="${cle}">${options.map(([v, n]) =>
      `<option value="${esc(v)}"${String(v) === String(valeur) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
    const nb = [...[0, 1, 2, 3, 4, 5, 6].map(n => [n, n]), [99, 'Toutes']];
    const s = r.surligner ? `${r.surligner.axe}:${r.surligner.valeur}` : '';
    const theme = localStorage.getItem('genea-theme') || 'sombre';
    return `${entete('Paramètres', 'Choisissez comment l’application présente vos données. Au rechargement, tout revient à zéro, sauf le thème.')}
    ${carte('Apparence', '', rang('Thème de l’application', 'Clair, sombre ou comme le téléphone.', choix('theme', theme, [['clair', 'Clair'], ['sombre', 'Sombre'], ['systeme', 'Système']])))}
    <div style="height:16px"></div>
    ${carte('Arbre affiché', 'Personne n’est supprimé : le reste est seulement hors champ', [
      rang('Personne centrale', 'Le point de départ de l’arbre.', choix('personneCentrale', M.centre(), gens().sort((a, b) => nom(a).localeCompare(nom(b), 'fr')).map(p => [p.id, nom(p)]))),
      rang('Générations au-dessus', 'Parents, grands-parents…', choix('profondeurAscendante', r.profondeurAscendante, nb)),
      rang('Générations en dessous', 'Enfants, petits-enfants…', choix('profondeurDescendante', r.profondeurDescendante, nb)),
      rang('Collatéraux', 'Frères, sœurs, oncles…', choix('collateraux', r.collateraux, [['aucun', 'Aucun'], ['lignee', 'Lignée'], ['tous', 'Tous']])),
      rang('Conjoints des collatéraux', '', choix('conjointsCollateraux', r.conjointsCollateraux, [['oui', 'Oui'], ['non', 'Non']])),
      rang('Colorer par', 'La couleur des fiches.', choix('colorerPar', r.colorerPar, [['fiabilite', 'Fiabilité'], ['generation', 'Génération'], ['patronyme', 'Nom'], ['aucun', 'Aucun']])),
      rang('Surligner', 'Fait ressortir une partie.', choix('surligner', s, [['', 'Rien'], ...NIVEAUX.map((n, i) => [`fiabilite:${i}`, n]), ...[0, 1, 2, 3, 4].map(i => [`generation:${i}`, `Génération ${i}`])])),
    ].join(''))}
    <div style="height:16px"></div>
    ${compte.admin ? carte('Confidentialité', '', rang('Arbre visible sans compte', 'En entier, à qui donne le mot d’accès.', choix('visibilite', r.visibilite, [['public', 'Avec le mot'], ['prive', 'Privé']]))) + '<div style="height:16px"></div>' : ''}
    ${compte.visiteur ? '' : carte('Compte', '', rang('Mon compte', 'Déconnexion et suppression du compte.', '<a class="btn secondary" href="compte.html" style="text-decoration:none">Ouvrir</a>'))}
    <div class="valider"><button class="btn" id="valider">✓ Valider et voir l’arbre</button></div>`;
  },
};

// ── Sauvegardes ──────────────────────────────────────────────────────────
async function montrerSauvegardes() {
  const liste = await listerSauvegardes();
  const boite = $('sauvegardes');
  if (!boite) return;
  boite.innerHTML = !liste ? vide('Liste indisponible.') : !liste.length ? vide('Aucune sauvegarde pour l’instant.') : liste.map(s =>
    `<div class="sauvegarde"><div><strong>${esc(titreSauvegarde(s.nom))}</strong><small>${s.personnes} personnes</small></div>
      <button type="button" class="lien" data-restaurer="${esc(s.nom)}">Restaurer</button>
      <a class="lien" href="${esc(urlSauvegarde(s.nom))}" download>Télécharger</a>
      <button type="button" class="lien rouge" data-oublier="${esc(s.nom)}">Supprimer</button></div>`).join('');
}

/** Avant de remplacer ou fusionner l'arbre ; sans copie, on ne touche à rien. */
async function sauvegardeAvant(motif) {
  if (!gens().length || await sauvegarder(motif)) return true;
  toast('Sauvegarde impossible : rien n’a été modifié');
  return false;
}

async function restaurer(nomFichier) {
  if (!confirm(`Remettre l’arbre du ${titreSauvegarde(nomFichier)} ? L’arbre actuel sera sauvegardé avant.`)) return;
  const texte = await fetch(urlSauvegarde(nomFichier)).then(r => r.ok ? r.text() : null).catch(() => null);
  if (!texte) return toast('Sauvegarde illisible');
  if (!await sauvegardeAvant('avant-restauration')) return;
  await M.importer(texte, nomFichier);
  toast('Arbre restauré');
  aller('tree');
}

// ── Rattacher l'arbre d'un proche ────────────────────────────────────────
function rattachement() {
  const fichier = `<label class="upload petit"><div><strong>${ajout ? esc(ajout.nom) : 'Choisir son fichier .ged ou .zip'}</strong><p>${ajout ? `${ajout.gens.length} personnes` : 'Celui qu’il ou elle a exporté'}</p></div><input id="fichierAjout" type="file" hidden></label>`;
  if (!ajout) return fichier;
  const choix = (cle, titre, liste) => `<label>${titre}<select class="range" data-commun="${cle}"><option value="">Choisir…</option>${
    [...liste].sort((a, b) => nom(a).localeCompare(nom(b), 'fr')).map(p =>
      `<option value="${esc(p.id)}"${p.id === ajout[cle] ? ' selected' : ''}>${esc(nom(p))}${p.birthYear ? ` (${p.birthYear})` : ''}</option>`).join('')}</select></label>`;
  let bilan = '';
  if (ajout.moi && ajout.lui) {
    const b = M.rattacher(ajout.texte, ajout.moi, ajout.lui, true);
    const liste = (titre, noms) => noms.length ? `<details><summary>${noms.length} ${titre}</summary><p>${noms.map(esc).join(', ')}</p></details>` : '';
    bilan = `${liste('personne(s) ajoutée(s)', b.ajoutes) || '<p>Personne à ajouter.</p>'}${liste('déjà dans mon arbre', b.communs)}${liste('fiche(s) complétée(s)', b.completes)}${
      liste('ont déjà d’autres parents chez moi : les miens sont gardés', b.conflits)}
      <p class="note">Une sauvegarde de votre arbre est faite juste avant. Ses photos ne sont pas copiées.</p>
      <button type="button" class="btn" id="fusionner">Ajouter à mon arbre</button>`;
  }
  return `<div class="rattacher">${fichier}<p>Quelle personne est dans les deux arbres ?</p>${choix('moi', 'Dans mon arbre', gens())}${choix('lui', 'Dans son fichier', ajout.gens)}${bilan}</div>`;
}

// ── Rendu ────────────────────────────────────────────────────────────────
function dessiner() {
  $('crumb').innerHTML = `${TITRES[page][0]}<small>${TITRES[page][1]}</small>`;
  document.querySelectorAll('.nav button').forEach(b => b.classList.toggle('active', b.dataset.page === page));
  const arbre = page === 'tree';
  document.body.classList.toggle('sur-arbre', arbre);
  // l'arbre reste en place hors champ : le moteur garde sa taille
  $('page-arbre').classList.toggle('cache', !arbre);
  $('page-fiche').hidden = page !== 'fiche';
  $('view').hidden = arbre || page === 'fiche';
  if (!M) { if (!arbre) $('view').innerHTML = vide('Chargement de l’arbre…'); return; }
  if (!arbre && page !== 'fiche') $('view').innerHTML = pages[page]();
  if (page === 'people') montrerGens();
  if (page === 'gedcom' && !compte.visiteur) montrerSauvegardes();

  const tous = gens();
  const moi = tous.length ? personne(M.centre()) : null;
  $('arbreNom').textContent = moi?.surn ? `Famille ${moi.surn}` : 'Mon arbre';
  $('arbreInfo').textContent = tous.length ? `${tous.length} personnes · ${nbGenerations()} générations` : 'Arbre vide';
  const vus = M.ensembleVisible();
  const hors = vus ? tous.filter(p => !vus.has(p.id)).length : 0;
  const depuis = moi ? (moi.givn?.split(' ')[0] || nom(moi)) : '';
  const lien = (tout, texte) => `<button class="lien" data-tout="${tout}">${texte}</button>`;
  $('arbreVue').innerHTML = !tous.length ? 'Arbre vide'
    : M.affichage.lignee ? `Lignée de ${esc(depuis)} · ${tous.length - hors} personnes · ${lien(1, 'tout afficher')}`
    : M.affichage.toutVoir || !hors ? `${tous.length} personnes · <button class="lien" id="ma-lignee">lignée de ${esc(depuis)}</button>`
    : `${tous.length - hors} personnes affichées · ${lien(1, `tout afficher (${tous.length})`)}`;
  if (lignee) $('arbreVue').innerHTML = 'Lignée mise en avant · <button class="lien" id="effacer-lignee">effacer</button>';
}

// La page ouverte est notée dans l'adresse (#people, #fiche=@I1@…) : après un
// rechargement, on y revient.
const noter = () => history.replaceState(null, '', page === 'fiche' && edite ? `#fiche=${edite}` : `#${page}`);
const demandee = decodeURIComponent(location.hash.slice(1));
let ficheDemandee = demandee.startsWith('fiche=') ? demandee.slice(6) : null;

function aller(p) {
  page = p;
  noter();
  if (p !== 'gedcom') apercu = ajout = null;
  $('sidebar').classList.remove('open');
  $('voile').classList.remove('show');
  dessiner();
  window.scrollTo(0, 0);
}

function toast(m) {
  const t = $('toast');
  t.textContent = m;
  t.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => t.classList.remove('show'), 2500);
}

// Le fichier est fabriqué ici, dans la page visible : depuis le cadre du moteur,
// l'iPhone ne lançait rien. Sur écran tactile, la feuille de partage permet
// « Enregistrer dans Fichiers ».
const nomArbre = () => sansAccents(personne(M.centre())?.surn || 'arbre').replace(/[^a-z0-9]+/g, '-');

function donner(fichier) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [fichier] })) {
    navigator.share({ files: [fichier] }).catch(e => { if (e.name !== 'AbortError') telecharger(fichier); });
    return;
  }
  telecharger(fichier);
}
function exporter() {
  donner(new File(['\ufeff' + M.texte()], `${nomArbre()}.ged`, { type: 'text/plain' }));
}
async function exporterZip() {
  toast('Préparation du .zip…');
  const { blob, manquants } = await fabriquerZip(M.texte(), `${nomArbre()}.ged`, urlDe);
  if (manquants) toast(`${manquants} photo(s) introuvable(s)`);
  donner(new File([blob], `${nomArbre()}.zip`, { type: 'application/zip' }));
}

/** Envoie les photos d'une archive ; rend celles qui attendent que l'arbre existe. */
async function deposerPhotos(medias) {
  const attente = [];
  let rates = 0;
  for (const [i, m] of medias.entries()) {
    toast(`Photo ${i + 1}/${medias.length}…`);
    const erreur = await m.blob().then(b => deposer(m.chemin, b)).catch(() => 'illisible');
    if (erreur === 'no_tree') attente.push(m);
    else if (erreur && erreur !== 'conflict') rates++;        // conflict : déjà là
  }
  if (rates) alert(`${rates} photo(s) non envoyée(s) : format non accepté, plus de 10 Mo, ou réseau.`);
  return attente;
}

async function importerApercu() {
  if (!await sauvegardeAvant('avant-import')) return;
  const { texte, nom, medias } = apercu;
  apercu = null;
  const attente = await deposerPhotos(medias);
  await M.importer(texte, nom);
  toast('Arbre importé');
  aller('tree');
  if (attente.length) {                      // compte neuf : l'arbre doit d'abord arriver au serveur
    await new Promise(ok => setTimeout(ok, 4000));
    await deposerPhotos(attente);
    M.redessiner();
  }
}
function telecharger(fichier) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(fichier);
  a.download = fichier.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

// ── Fiche ────────────────────────────────────────────────────────────────
function lire() {
  return {
    givn: $('fFirst').value.trim(), surn: $('fLast').value.trim(), sex: $('fSex').value,
    bdate: dateGed($('fBirth').value.trim()), bplac: $('fPlace').value.trim(),
    ddate: dateGed($('fDeath').value.trim()), dplac: $('fDPlace').value.trim(),
    niveau: $('fLevel').value, source: $('fSource').value.trim(), note: $('fNote').value,
    occu: $('fJob').value.trim(), maiden: $('fMaiden').value.trim(),
    dead: $('fDead').checked, dcaus: $('fCause').value.trim(),
  };
}
/** { famille: { date, plac } } tels que saisis dans les champs de mariage. */
function lireMariages() {
  const m = {};
  for (const c of $('mariages').querySelectorAll('[data-fam]')) {
    (m[c.dataset.fam] ||= {})[c.dataset.cle] = c.type === 'checkbox' ? c.checked
      : c.dataset.cle.toLowerCase().endsWith('date') ? dateGed(c.value.trim()) : c.value.trim();
  }
  return m;
}

function unions(p) {
  return (p.fams || []).map(id => {
    const fam = M.state.families.get(id);
    if (!fam) return null;
    const autre = fam.husb === p.id ? fam.wife : fam.husb;
    return { id, fam, conjoint: autre ? personne(autre) : null };
  }).filter(Boolean);
}

/** La fenêtre de lecture : la famille, la vie, les photos. */
function apercuDe(p) {
  const trouver = ids => [...new Set(ids)].map(i => i && personne(i)).filter(Boolean);
  const fratrie = trouver((p.famc || []).flatMap(f => M.state.families.get(f)?.chil || [])).filter(x => x.id !== p.id);
  const enfants = trouver(unions(p).flatMap(u => u.fam.chil));
  const groupe = (titre, liste) => liste.length ? `<h4>${titre}</h4><div class="puces">${liste.map(x =>
    `<button type="button" data-fiche="${esc(x.id)}">${esc(nom(x))}${x.birthYear ? ` <small>${x.birthYear}</small>` : ''}</button>`).join('')}</div>` : '';
  const sources = M.citations(p).length ? sourcesDe(p) : [];
  const fait = (titre, v) => v ? `<div><h4>${titre}</h4><p>${esc(v)}</p></div>` : '';
  const evenement = e => [dateFr(e?.date), e?.plac].filter(Boolean).join(' · ');
  const a = age(p), n = M.generations().get(p.id);
  const photo = portraitDe(p);
  return `${photo ? `<img class="portrait-apercu" src="${esc(urlDe(photo.file))}" alt="">` : ''}<div class="faits">${fait('Naissance', evenement(p.birth))}${fait('Décès', evenement(p.death) || (p.deceased ? 'Date inconnue' : ''))}${
    fait('Âge', a === null ? '' : `${a} ans`)}${fait('Génération', n === undefined ? '' : `${n > 0 ? '+' : ''}${n}`)}</div>
    ${photosDe(p)}
    <div class="faits">${fait('Nom de naissance', p.maidenName)}${fait('Cause du décès', p.death?.caus)}${fait('Genre', p.sex === 'M' ? 'Homme' : p.sex === 'F' ? 'Femme' : '')}${fait('Profession', p.occu)}${fait('Sûreté', NIVEAUX[M.niveau(p)] || 'À documenter')}</div>
    ${groupe('Parents', parents(p))}${groupe('Conjoint', unions(p).map(u => u.conjoint).filter(Boolean))}${groupe('Frères et sœurs', fratrie)}${groupe('Enfants', enfants)}
    <div class="vie">${M.vie(p.id).replace(/\b\d{1,2} [A-Z]{3} \d{4}\b/g, dateFr)}</div>
    ${unions(p).map(u => {
      const m = u.fam.marriages?.[0] || {};
      const quoi = [dateFr(m.date), m.plac, u.fam.div ? `divorcés${u.fam.divDate ? ` le ${dateFr(u.fam.divDate)}` : ''}` : ''].filter(Boolean).join(' · ');
      return fait(u.conjoint ? `Union avec ${nom(u.conjoint)}` : 'Union', quoi);
    }).join('')}
    ${fait('Notes', p.note)}${fait('Sources', sources.join(' ; '))}
    <h4>Point de départ de l’arbre</h4><button type="button" class="btn partir" data-ancrer="${esc(p.id)}">⚓ Partir de cette personne</button>
    <h4>Voir dans l’arbre</h4><div class="proches"><button type="button" data-lignee="ancestors">↑ Ancêtres</button><button type="button" data-lignee="descendants">↓ Descendants</button><button type="button" data-lignee="both">↕ Les deux</button></div>`;
}
/** Vignettes des photos et documents ; `edition` ajoute les boutons. */
const tousMedias = p => (p?.media || []).map(i => M.state.media.get(i)).filter(m => m?.file);
const mediasDe = p => tousMedias(p).filter(m => m.type !== 'portrait');       // la photo de profil est à part
const portraitDe = p => tousMedias(p).find(m => m.type === 'portrait');
let filtreMedias = '';
const photosDe = (p, edition = false) => grille(mediasDe(p), { ajout: edition, filtre: filtreMedias });

const montrerMedias = p => {
  $('fiche-medias').innerHTML = `<div class="card"><div class="card-body">${photosDe(p || {}, true)}<p class="note">Les médias sont enregistrés dès leur ajout.</p></div></div>${
    p ? `<div class="valider"><button type="button" class="btn" data-fini="${esc(p.id)}">✓ Terminer et voir sur l’arbre</button></div>` : ''}`;
};
function montrerSources(p) {
  const liste = p ? sourcesDe(p) : [];
  $('fiche-sources').innerHTML = liste.length ? `<h4>Sources enregistrées</h4>${liste.map((t, i) =>
    `<div class="source-ligne"><span>${esc(t)}</span><button type="button" class="retirer" data-moins-source="${i}" aria-label="Retirer cette source">×</button></div>`).join('')}` : '';
}

/** Sous la fiche : photos et proches. `p` absent : une personne pas encore créée. */
function plusDe(p) {
  const conjoint = !p ? 'U' : p.sex === 'M' ? 'F' : 'M';
  const proches = [['parent', 'M', '＋ Père'], ['parent', 'F', '＋ Mère'], ['spouse', conjoint, '＋ Conjoint'], ['child', 'U', '＋ Enfant'], ['sibling', 'U', '＋ Frère / sœur']];
  return `<div class="card"><div class="card-body"><h4>Ajouter un proche</h4><div class="proches">${
    proches.map(([t, s, n]) => `<button type="button" data-proche="${t}" data-sexe="${s}">${n}</button>`).join('')}</div>${
    p ? '' : '<p class="note">La personne est enregistrée d’abord.</p>'}</div></div>`;
}

/** À l'ajout d'un conjoint : il est peut-être déjà dans l'arbre. */
function dejaLa(de) {
  const exclus = new Set([de.id, ...unions(de).map(u => u.conjoint?.id)]);
  return `<div class="field full" style="margin-bottom:13px"><label>Conjoint déjà dans l’arbre ?</label><select id="fExistant"><option value="">Non, je remplis sa fiche ci-dessous</option>${
    gens().filter(x => !exclus.has(x.id)).sort((a, b) => nom(a).localeCompare(nom(b), 'fr'))
      .map(x => `<option value="${esc(x.id)}">${esc(nom(x))}${x.birthYear ? ` (${x.birthYear})` : ''}</option>`).join('')}</select></div>`;
}

function montrer(id) {
  const liste = mediasDe(personne(page === 'fiche' ? edite : vu));
  const m = liste.find(x => x.id === id);
  if (!m) return;
  $('visionneuse').innerHTML = vueMedia(liste, m, page === 'fiche');
  $('visionneuse').hidden = false;
}

/** Ce qui a été tapé dans l'aperçu est gardé, même si on le quitte sans « Enregistrer ». */
function garderSaisie() {
  const form = $('visionneuse').querySelector('form');
  if (!form) return false;
  const id = form.closest('[data-vu]').dataset.vu;
  const m = M.state.media.get(id);
  const titre = form.elements.titre.value.trim(), note = form.elements.note.value.trim();
  // le dossier n'est écrit que s'il est changé : sinon il continue de suivre le titre
  const choix = form.elements.dossier;
  const type = choix && !choix.options[choix.selectedIndex].defaultSelected ? choix.value : undefined;
  if (!m || (!type && titre === (m.title || '') && note === (m.note || ''))) return false;
  M.decrireMedia(id, { titre, note, type });
  return true;
}

function fermerVue() {
  const change = garderSaisie();
  $('visionneuse').hidden = true;
  $('visionneuse').innerHTML = '';
  if (page === 'fiche') montrerMedias(personne(edite));
  if (change) toast('Média enregistré');
}

/** Une personne pas encore créée est d'abord enregistrée. */
function ficheCreee() {
  if (edite) return edite;
  const id = enregistrer();
  if (id) editerFiche(id, null, ongletActif);
  else onglet('editer');
  return id;
}

async function ajouterFichiers(fichiers, { titre = '', note = '' } = {}) {
  const pour = ficheCreee();
  if (!pour) return;
  for (const [i, f] of fichiers.entries()) {
    toast(fichiers.length > 1 ? `Envoi ${i + 1}/${fichiers.length}…` : 'Envoi…');
    try {
      const envoye = await envoyer(f);
      const id = M.ajouterMedia(pour, envoye);
      // un titre commun à plusieurs fichiers ne les distinguerait plus
      // ajouté depuis un dossier ouvert : il y reste
      M.decrireMedia(id, { titre: (fichiers.length === 1 && titre) || envoye.titre, note, type: filtreMedias === 'lien' ? '' : filtreMedias });
      toast('Média enregistré');
    } catch (err) {
      toast(err.message);
    }
  }
  if (edite === pour) montrerMedias(personne(pour));
}

function ajouterDepuis(form) {
  const { fichiers, url, titre, note } = form.elements;
  const infos = { titre: titre.value.trim(), note: note.value.trim() };
  if (fichiers.files.length) return ajouterFichiers([...fichiers.files], infos);
  const lienWeb = url.value.trim();
  if (!lienWeb) return toast('Choisissez un fichier ou collez un lien');
  if (!/^https?:\/\/\S+$/i.test(lienWeb)) return toast('Le lien doit commencer par https://');
  const pour = ficheCreee();
  if (!pour) return;
  const id = M.ajouterMedia(pour, { chemin: lienWeb, titre: infos.titre });
  M.decrireMedia(id, infos);
  toast('Lien enregistré');
  montrerMedias(personne(pour));
}

/** Détache de la fiche ouverte, puis efface le fichier devenu inutile. */
function retirer(obje) {
  const chemin = M.retirerMedia(edite, obje);
  if (chemin && !/^https?:/i.test(chemin)) effacer(chemin);
  $('visionneuse').hidden = true;
  montrerMedias(personne(edite));
}

const sourcesDe = p => sources().filter(s => s.p.id === p.id).map(s => s.titre);

/** Le rond en haut de la page d'édition : la photo de profil, sinon les initiales. */
function montrerPortrait(p) {
  const photo = portraitDe(p);
  $('fichePic').innerHTML = photo ? `<img src="${esc(urlDe(photo.file))}" alt="">` : esc(p ? initiales(p) : '?');
  $('sansPortrait').hidden = !photo;
  $('choisirPortrait').textContent = photo ? '📷 Changer la photo' : '📷 Ajouter une photo de profil';
}

async function changerPortrait(fichier) {
  if (!fichier) return;
  if (!fichier.type.startsWith('image/')) return toast('Choisissez une photo');
  const pour = ficheCreee();
  if (!pour) return;
  toast('Envoi…');
  try {
    const { chemin } = await envoyer(fichier);
    M.definirPortrait(pour, chemin).forEach(effacer);
    toast('Photo de profil enregistrée');
  } catch (err) {
    toast(err.message);
  }
  if (edite === pour) montrerPortrait(personne(pour));
}

/** Au clic : on regarde. */
function ouvrirFiche(id) {
  const p = M && personne(id);
  if (!p) return;
  vu = id;
  $('modalTitle').textContent = nom(p);
  $('apercu').innerHTML = apercuDe(p);
  $('apercu').scrollTop = 0;
  $('modalback').classList.add('show');
}
const fermer = () => $('modalback').classList.remove('show');

const activer = (barre, cle, nom) => barre.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset[cle] === nom));

/** Les onglets de la page d'édition : Aperçu, Informations, Médias. */
let ongletActif = 'editer';
function onglet(nom) {
  ongletActif = nom;
  for (const o of ['apercu', 'editer', 'medias']) $(`onglet-${o}`).hidden = o !== nom;
  activer($('ficheOnglets'), 'onglet', nom);
  if (nom !== 'apercu') return;
  vu = edite;
  $('onglet-apercu').innerHTML = `<div class="card"><div class="card-body">${edite ? apercuDe(personne(edite)) : vide('Enregistrez d’abord cette personne.')}</div></div>`;
}

// ── Père et mère ─────────────────────────────────────────────────────────
const lireParents = () => $('fPere') ? { pere: $('fPere').value, mere: $('fMere').value } : null;
const NOUVEAU = '+';          // un parent qui n'est pas encore dans l'arbre
const ROLES = { pere: ['fPere', 'M', 'du père'], mere: ['fMere', 'F', 'de la mère'] };
const saisieNouveau = role => ({ givn: $(`${ROLES[role][0]}Prenom`).value.trim(), surn: $(`${ROLES[role][0]}Nom`).value.trim() });

/** Les deux listes « Père » et « Mère » ; `de` : le parent dont on ajoute un enfant. */
function filiation(p, de) {
  const famille = p && M.state.families.get(p.famc?.[0]);
  let pere = famille?.husb || '', mere = famille?.wife || '';
  if (de) {
    const conjoints = [...new Set(unions(de).map(u => u.conjoint?.id).filter(Boolean))];
    // un seul conjoint : proposé ; plusieurs : il faut choisir
    const autre = conjoints.length === 1 ? conjoints[0] : conjoints.length ? '?' : '';
    [pere, mere] = de.sex === 'F' ? [autre, de.id] : [de.id, autre];
  }
  // ni soi-même ni sa descendance
  const exclus = new Set();
  const descendre = x => { if (x && !exclus.has(x.id)) { exclus.add(x.id); unions(x).forEach(u => u.fam.chil.forEach(c => descendre(personne(c)))); } };
  descendre(p);
  const proches = new Set(de ? unions(de).map(u => u.conjoint?.id) : []);
  const tous = gens().filter(x => !exclus.has(x.id)).sort((a, b) => proches.has(b.id) - proches.has(a.id) || nom(a).localeCompare(nom(b), 'fr'));
  const liste = (id, titre, ecarte, choisi) => `<div class="field"><label>${titre}</label><select id="${id}">${
    choisi === '?' ? '<option value="?" selected>Choisir…</option>' : ''}<option value="">Inconnu</option><option value="${NOUVEAU}">＋ Nouvelle personne…</option>${
    tous.filter(x => x.sex !== ecarte || x.id === choisi).map(x => `<option value="${esc(x.id)}"${x.id === choisi ? ' selected' : ''}>${
      esc(nom(x))}${x.birthYear ? ` (${x.birthYear})` : ''}</option>`).join('')}</select></div>`;
  const nouveau = (id, de_) => `<div class="formgrid" id="${id}Nouveau" style="margin-bottom:13px" hidden><div class="field"><label>Prénom ${de_}</label><input id="${id}Prenom"></div><div class="field"><label>Nom ${de_}</label><input id="${id}Nom"></div></div>`;
  return `<div class="formgrid" style="margin-bottom:13px">${liste('fPere', 'Père', 'F', pere)}${liste('fMere', 'Mère', 'M', mere)}</div>${
    Object.values(ROLES).map(([id, , de_]) => nouveau(id, de_)).join('')}`;
}

/** La page d'édition ; sans id, une nouvelle personne (liée ou non). */
function editerFiche(id, nouveauLien = null, ouvert = 'editer') {
  if (!M || compte.visiteur) return;
  if (page !== 'fiche') retourVers = page;
  fermer();
  const p = id ? personne(id) : null;
  edite = p ? id : null;
  lien = nouveauLien;
  const de = lien ? personne(lien.cible) : null;
  $('ficheTitre').textContent = p ? nom(p) : lien ? `${lien.titre} de ${nom(de)}` : 'Ajouter une personne';
  $('fFirst').value = p?.givn || '';
  $('fLast').value = p?.surn || (lien?.type === 'child' ? de.surn : '') || '';
  $('fBirth').value = dateFr(p?.birth?.date);
  $('fPlace').value = p?.birth?.plac || '';
  $('fDeath').value = dateFr(p?.death?.date);
  $('fDPlace').value = p?.death?.plac || '';
  $('fSex').value = p?.sex || lien?.sexe || 'U';
  $('fLevel').value = p ? M.niveau(p) ?? '' : '';
  $('fSource').value = '';
  $('fNote').value = p?.note || '';
  $('fJob').value = p?.occu || '';
  $('fMaiden').value = p?.maidenName || '';
  $('fDead').checked = Boolean(p && (p.deceased || p.death?.date || p.death?.plac));
  $('fCause').value = p?.death?.caus || '';
  initial = lire();
  $('supprimer').hidden = !p;
  $('mariages').innerHTML = p ? unions(p).filter(u => u.conjoint).map(u => {
    const m = u.fam.marriages?.[0] || {};
    return `<div class="formgrid" style="margin-top:13px"><div class="field"><label>Mariage avec ${esc(nom(u.conjoint))}</label><input data-fam="${esc(u.id)}" data-cle="date" placeholder="JJ/MM/AAAA" value="${esc(dateFr(m.date))}"></div>
      <div class="field"><label>Lieu du mariage</label><input data-fam="${esc(u.id)}" data-cle="plac" data-lieu autocomplete="off" placeholder="Commune" value="${esc(m.plac || '')}"></div>
      <div class="field"><label class="coche"><input type="checkbox" data-fam="${esc(u.id)}" data-cle="div"${u.fam.div ? ' checked' : ''}> Divorcés / séparés</label></div>
      <div class="field"><label>Date du divorce</label><input data-fam="${esc(u.id)}" data-cle="divDate" placeholder="JJ/MM/AAAA" value="${esc(dateFr(u.fam.divDate))}"></div>${
      u.fam.chil.length ? '' : `<div class="field full"><button type="button" class="lien" data-delier="${esc(u.id)}">Retirer cette union</button></div>`}</div>`;
  }).join('') : '';
  $('filiation').innerHTML = p || !lien || lien.type === 'child' ? filiation(p, lien?.type === 'child' ? de : null)
    : lien.type === 'spouse' ? dejaLa(de) : '';
  initial = { ...lire(), mariages: lireMariages(), parents: lireParents() };
  $('fiche-plus').innerHTML = p || !lien ? plusDe(p) : '';
  montrerMedias(p);
  montrerSources(p);
  montrerPortrait(p);
  onglet(ouvert);
  aller('fiche');
}
const modifiee = () => JSON.stringify({ ...lire(), mariages: lireMariages(), parents: lireParents() }) !== JSON.stringify(initial);
/** Revient d'où l'on venait ; `montre` rouvre la fenêtre de cette personne. */
function quitter(montre) {
  edite = lien = null;
  aller(retourVers);
  if (montre) ouvrirFiche(montre);
}

/** Après un enregistrement : l'arbre, centré sur la personne. */
function surArbre(id) {
  edite = lien = null;
  fermer();
  aller('tree');
  M.montrer(id);
}

function enregistrer() {
  const v = lire();
  if (!v.givn && !v.surn) { toast('Saisissez au moins un prénom ou un nom'); return null; }
  // seuls les champs touchés partent : le reste du fichier ne bouge pas
  const change = edite ? Object.fromEntries(Object.entries(v).filter(([k, x]) => x !== initial[k])) : v;
  const mariages = {};
  for (const [f, m] of Object.entries(lireMariages())) {
    const modifs = Object.entries(m).filter(([k, x]) => x !== initial.mariages?.[f]?.[k]);
    if (modifs.length) mariages[f] = Object.fromEntries(modifs);
  }
  if (Object.keys(mariages).length) change.mariages = mariages;
  const choisis = lireParents();
  if (choisis && Object.values(choisis).includes('?')) { toast('Choisissez le père et la mère (ou « Inconnu »)'); return null; }
  if (choisis && (!edite || JSON.stringify(choisis) !== JSON.stringify(initial.parents))) change.parents = choisis;
  if (change.source && change.niveau === undefined) change.niveau = v.niveau;
  if (change.parents) {
    const aCreer = Object.keys(ROLES).filter(r => change.parents[r] === NOUVEAU);
    if (aCreer.some(r => !saisieNouveau(r).givn && !saisieNouveau(r).surn)) { toast('Saisissez le nom du nouveau parent'); return null; }
    for (const r of aCreer) change.parents[r] = M.enregistrer(null, { ...saisieNouveau(r), sex: ROLES[r][1] }, null);
  }
  let id = edite;
  if (Object.keys(change).length) { id = M.enregistrer(edite, change, lien); toast('Fiche enregistrée'); }
  return id;
}

// ── Événements ───────────────────────────────────────────────────────────
document.addEventListener('click', e => {
  const c = sel => e.target.closest(sel);
  let el;
  if ((el = c('.nav button[data-page], [data-go]'))) {
    if (page === 'fiche' && modifiee() && !confirm('Abandonner les modifications ?')) return;
    return aller(el.dataset.page || el.dataset.go);
  }
  if (c('#burger')) {
    if (tiroir.matches) { $('sidebar').classList.add('open'); $('voile').classList.add('show'); return; }
    document.body.classList.toggle('replie');
    return;
  }
  if (c('#voile')) { $('sidebar').classList.remove('open'); $('voile').classList.remove('show'); return; }
  if (c('#bascule')) {
    const v = document.body.classList.contains('dark') ? 'clair' : 'sombre';
    if (M) M.theme(v);
    window.appliquerTheme(v);
    return;
  }
  if (c('#visionneuse')) {
    if ((el = c('[data-voisin]'))) { garderSaisie(); return montrer(el.dataset.voisin); }
    if (c('[data-fermer-vue]') || c('[data-decrire]') || e.target.classList.contains('scene')) return fermerVue();
    if ((el = c('[data-retirer]')) && confirm('Retirer ce média ?')) retirer(el.dataset.retirer);
    return;
  }
  if (c('[data-fermer]') || e.target.id === 'modalback') return fermer();
  if (!M) return;
  if (c('#ajouter, [data-ajout]')) return editerFiche(null);
  if ((el = c('[data-editer]'))) return editerFiche(el.dataset.editer);
  if (c('#editer')) return editerFiche(vu);
  if ((el = c('[data-fiche]'))) return ouvrirFiche(el.dataset.fiche);
  if ((el = c('[data-onglet]'))) return onglet(el.dataset.onglet);
  if ((el = c('[data-proche]'))) {
    // d'abord garder ce qui vient d'être saisi sur la fiche de départ
    const cible = edite && !modifiee() ? edite : enregistrer();
    if (cible) editerFiche(null, { type: el.dataset.proche, sexe: el.dataset.sexe, titre: el.textContent.replace('＋ ', ''), cible });
    return;
  }
  if (c('[data-retour]')) {
    if (modifiee() && !confirm('Abandonner les modifications ?')) return;
    return quitter(edite || lien?.cible);
  }
  if ((el = c('[data-media]'))) return montrer(el.dataset.media);
  if (c('#sansPortrait')) {
    if (!confirm('Retirer la photo de profil ?')) return;
    M.definirPortrait(edite, '').forEach(effacer);
    return montrerPortrait(personne(edite));
  }
  if ((el = c('#fiche-medias [data-retirer]'))) {
    if (confirm('Supprimer ce fichier de la fiche ?')) retirer(el.dataset.retirer);
    return;
  }
  if ((el = c('[data-genre]'))) {
    filtreMedias = el.dataset.genre;
    if (page === 'fiche') return montrerMedias(personne(edite));
    $('apercu').innerHTML = apercuDe(personne(vu));
    return;
  }
  if (c('#ouvrir-ajout')) {
    const form = $('ajout');
    form.hidden = !form.hidden;
    if (!form.hidden) form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    return;
  }
  if ((el = c('[data-moins-source]'))) {
    if (confirm('Retirer cette source ?')) { M.retirerSource(edite, Number(el.dataset.moinsSource)); montrerSources(personne(edite)); }
    return;
  }
  if ((el = c('[data-delier]'))) {
    if (!confirm('Retirer cette union ?')) return;
    if (M.delierUnion(edite, el.dataset.delier)) { toast('Union retirée'); el.closest('.formgrid').remove(); }
    return;
  }
  if ((el = c('[data-fini]'))) return surArbre(el.dataset.fini);
  if ((el = c('[data-lignee]'))) { M.lignee(vu, el.dataset.lignee); lignee = true; fermer(); return aller('tree'); }
  if ((el = c('[data-ancrer]'))) { M.ancrer(el.dataset.ancrer); lignee = false; fermer(); return aller('tree'); }
  if (c('#ma-lignee')) { M.seulementLignee(); return dessiner(); }
  if (c('#effacer-lignee')) { M.effacerLignee(); lignee = false; return dessiner(); }
  if (c('#enregistrer')) { const id = enregistrer(); if (id) surArbre(id); return; }
  if (c('#supprimer')) {
    if (confirm(`Supprimer ${nom(personne(edite))} de l’arbre ?`)) {
      // ses photos partent avec la fiche
      for (const obje of [...(personne(edite).media || [])]) retirer(obje);
      M.supprimer(edite); quitter();
    }
    return;
  }
  if ((el = c('[data-vue]'))) {
    document.querySelectorAll('[data-vue]').forEach(b => b.classList.toggle('active', b === el));
    return M.vue(el.dataset.vue);
  }
  if ((el = c('[data-zoom]'))) return M.zoom(Number(el.dataset.zoom));
  if (c('#cadrer')) return M.toutCadrer();
  if ((el = c('[data-tout]'))) { M.toutVoir(el.dataset.tout === '1'); return dessiner(); }
  if (c('#gensEffacer')) { vue = depart(); recherche = ''; return dessiner(); }
  if (c('#plusTri')) { vue.tris.push({ champ: 'naissance', desc: false }); return refairePanneau(); }
  if (c('#plusCond')) { vue.conditions.push({ champ: 'nom', op: 'contient', v: '', v2: '' }); return refairePanneau(); }
  if ((el = c('[data-moins-tri]'))) { vue.tris.splice(Number(el.dataset.moinsTri), 1); return refairePanneau(); }
  if ((el = c('[data-moins-cond]'))) { vue.conditions.splice(Number(el.dataset.moinsCond), 1); return refairePanneau(); }
  if (c('#gensResume')) { panneauOuvert = !$('gensDetails').open; return; }
  if (c('#valider')) { aller('tree'); return toast('Réglages appliqués'); }
  if (c('#exporter')) return exporter();
  if (c('#exporterZip')) return exporterZip();
  if (c('#fusionner') && ajout && confirm('Ajouter ces personnes à votre arbre ?')) {
    sauvegardeAvant('avant-rattachement').then(async ok => {
      if (!ok || !ajout) return;
      await deposerPhotos(ajout.medias);
      const b = M.rattacher(ajout.texte, ajout.moi, ajout.lui, false);
      ajout = null;
      toast(`${b.ajoutes.length} personnes ajoutées`);
      aller('tree');
    });
    return;
  }
  if (c('#sauver')) return sauvegarder().then(ok => { toast(ok ? 'Sauvegarde faite' : 'Sauvegarde impossible'); montrerSauvegardes(); });
  if ((el = c('[data-restaurer]'))) return restaurer(el.dataset.restaurer);
  if ((el = c('[data-oublier]'))) {
    if (confirm('Supprimer cette sauvegarde ?')) supprimerSauvegarde(el.dataset.oublier).then(montrerSauvegardes);
    return;
  }
  if (c('#importer') && apercu && confirm('Remplacer l’arbre actuel par ce fichier ?')) {
    importerApercu();
  }
});

document.addEventListener('submit', e => {
  if (e.target.id !== 'ajout') return;
  e.preventDefault();
  ajouterDepuis(e.target);
});
// sur ordinateur : lâcher des fichiers sur l'onglet Médias
const surMedias = e => e.target.closest?.('#fiche-medias') && e.dataTransfer.types.includes('Files');
document.addEventListener('dragover', e => { if (surMedias(e)) e.preventDefault(); });
document.addEventListener('drop', e => {
  if (!surMedias(e)) return;
  e.preventDefault();
  ajouterFichiers([...e.dataTransfer.files]);
});

document.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'portrait') {
    changerPortrait(el.files[0]);
    el.value = '';
    return;
  }
  if (el.dataset.cal) {
    const [a, m, j] = el.value.split('-');
    if (j) $(el.dataset.cal).value = `${j}/${m}/${a}`;
    return;
  }
  if (el.id === 'fExistant' && el.value) {
    const cible = lien.cible, autre = personne(el.value);
    if (!confirm(`Unir ${nom(autre)} et ${nom(personne(cible))} ?`)) { el.value = ''; return; }
    M.enregistrer(autre.id, {}, lien);
    toast('Conjoint ajouté');
    return surArbre(cible);
  }
  if (el.id === 'fPere' || el.id === 'fMere') { $(`${el.id}Nouveau`).hidden = el.value !== NOUVEAU; return; }
  if (el.dataset.tri) {
    vue.tris[el.dataset.tri][el.dataset.quoi] = el.dataset.quoi === 'desc' ? el.value === '1' : el.value;
    return montrerGens();
  }
  if (el.dataset.cond) {
    const c = vue.conditions[el.dataset.cond], quoi = el.dataset.quoi;
    if (quoi === 'champ') {
      Object.assign(c, { champ: el.value, op: Object.keys(OPERATEURS[CHAMPS[el.value].type])[0], v: '', v2: '' });
      return refairePanneau();
    }
    c[quoi] = el.value;
    return quoi === 'op' ? refairePanneau() : montrerGens();
  }
  if (el.id === 'unSeul') { vue.unSeul = el.value === '1'; return montrerGens(); }
  if (el.id === 'file' && el.files[0]) {
    const f = await ouvrirFichier(el.files[0], M.decoder).catch(err => { toast(err.message); return null; });
    if (!f) return;
    const r = M.lire(f.texte);
    if (!r.individuals.size) { toast('Ce fichier ne contient aucune personne'); return; }
    apercu = { ...f, personnes: r.individuals.size, familles: r.families.size };
    return dessiner();
  }
  if (el.id === 'fichierAjout' && el.files[0]) {
    const f = await ouvrirFichier(el.files[0], M.decoder).catch(err => { toast(err.message); return null; });
    if (!f) return;
    const autre = M.lireAutre(f.texte);
    if (!autre.individuals.size) { toast('Ce fichier ne contient aucune personne'); return; }
    ajout = { nom: el.files[0].name, texte: f.texte, medias: f.medias, gens: [...autre.individuals.values()], moi: '', lui: '' };
    return dessiner();
  }
  if (el.dataset.commun && ajout) {
    ajout[el.dataset.commun] = el.value;
    // la même personne de l'autre côté, si le prénom ne désigne qu'elle
    if (el.dataset.commun === 'moi' && el.value && !ajout.lui) {
      const prenom = p => sansAccents(p.givn || '').split(/[\s-]+/)[0];
      const memes = ajout.gens.filter(p => prenom(p) && prenom(p) === prenom(personne(el.value)));
      if (memes.length === 1) ajout.lui = memes[0].id;
    }
    return dessiner();
  }
  const cle = el.dataset.reglage;
  if (!cle) return;
  if (cle === 'theme') { M.theme(el.value); window.appliquerTheme(el.value); return; }
  let v = el.value;
  if (cle.startsWith('profondeur')) v = Number(v);
  if (cle === 'surligner') v = v ? { axe: v.split(':')[0], valeur: Number(v.split(':')[1]) } : null;
  M.regler(cle, v);
  dessiner();
});

function chercher(q) {
  recherche = q;
  if (page !== 'people') aller('people'); else dessiner();
}
document.addEventListener('input', e => {
  const el = e.target;
  if (el.id === 'personFilter') recherche = el.value;
  else if (el.dataset.cond && el.tagName === 'INPUT') vue.conditions[el.dataset.cond][el.dataset.quoi] = el.value;
  else return;
  montrerGens();
});
$('globalSearch').addEventListener('keydown', e => {
  if (e.key === 'Enter') { chercher(e.target.value); e.target.blur(); }
});

// La maquette assombrit avec body.dark ; le thème, lui, est posé sur <html>.
const suivreTheme = () => document.body.classList.toggle('dark', document.documentElement.dataset.theme === 'dark');
new MutationObserver(suivreTheme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
suivreTheme();

// ── Taille d'écran ───────────────────────────────────────────────────────
// Sur petit écran le menu est un tiroir ; sinon il se replie.
const tiroir = matchMedia('(max-width: 999px), (max-height: 500px)');

// Si l'arbre change de largeur (menu, rotation, fenêtre), on le recadre.
let _largeur = 0, _recadrage = 0;
new ResizeObserver(([e]) => {
  const l = Math.round(e.contentRect.width);
  if (l === _largeur) return;
  _largeur = l;
  clearTimeout(_recadrage);
  _recadrage = setTimeout(() => M?.cadrer(), 250);
}).observe($('moteur'));

// ── Communes ─────────────────────────────────────────────────────────────
// En tapant un lieu : d'abord ceux déjà dans l'arbre, puis les communes de
// France (service public geo.api.gouv.fr, qui ne reçoit que le texte tapé).
const plierLieu = s => sansAccents(s).replace(/[^a-z0-9]+/g, ' ').trim();
let _attente = 0, _champ = null;

function proposer(champ, liste) {
  fermerLieux();
  if (!liste.length || champ !== _champ) return;
  const boite = document.createElement('div');
  boite.id = 'lieux';
  for (const l of liste) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = l;
    b.addEventListener('pointerdown', e => e.preventDefault());   // garder le champ actif
    b.addEventListener('click', () => { champ.value = l; fermerLieux(); });
    boite.append(b);
  }
  champ.parentElement.append(boite);
}
const fermerLieux = () => document.getElementById('lieux')?.remove();

async function chercherLieux(champ) {
  const texte = champ.value.trim();
  const q = plierLieu(texte);
  if (q.length < 2) return fermerLieux();
  const connus = lieux().map(x => x.lieu).filter(l => plierLieu(l).includes(q)).slice(0, 4);
  proposer(champ, connus);
  const r = await fetch(`https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(texte.split(',')[0])}&fields=nom,departement&boost=population&limit=8`)
    .then(x => x.ok ? x.json() : []).catch(() => []);
  if (champ.value.trim() !== texte) return;        // on a continué à taper
  const communes = r.map(c => [c.nom, c.departement?.nom, 'France'].filter(Boolean).join(', '));
  const vus = new Set(connus.map(plierLieu));
  proposer(champ, [...connus, ...communes.filter(c => !vus.has(plierLieu(c)))].slice(0, 8));
}
document.addEventListener('input', e => {
  if (!e.target.matches('[data-lieu]')) return;
  _champ = e.target;
  clearTimeout(_attente);
  _attente = setTimeout(() => chercherLieux(e.target), 250);
});
document.addEventListener('focusout', e => { if (e.target.matches('[data-lieu]')) { _champ = null; fermerLieux(); } });

// ── La porte des visiteurs ───────────────────────────────────────────────
$('porte').querySelector('form').addEventListener('submit', async e => {
  e.preventDefault();
  const res = await fetch('api/acces.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'genea' },
    body: JSON.stringify({ mot: $('mot').value }),
  }).catch(() => null);
  if (res?.ok) { location.reload(); return; }
  $('porte-erreur').textContent = res?.status === 429 ? 'Trop d’essais, réessayez dans une heure.'
    : res?.status === 403 ? 'Ce n’est pas le bon mot.' : 'Impossible de vérifier, réessayez.';
});

// ── Appelé par le moteur ─────────────────────────────────────────────────
let _redessin = 0;
window.ouvrirFiche = ouvrirFiche;
window.showIndiDetail = ouvrirFiche;      // les noms de la chronologie
window.moteurPret = moteur => {
  M = moteur;
  if (ficheDemandee && personne(ficheDemandee)) editerFiche(ficheDemandee);
  ficheDemandee = null;
  if (M.affichage.r?.theme) window.appliquerTheme(M.affichage.r.theme);
  $('moteur').contentWindow.surModif = () => { clearTimeout(_redessin); _redessin = setTimeout(dessiner, 200); };
  dessiner();
};
window.surAlerte = (texte, actions) => {
  const a = $('alerte');
  a.hidden = !texte;
  if (!texte) return;
  a.textContent = texte;
  for (const [nomAction, faire] of actions) {
    if (!nomAction) continue;
    const b = document.createElement('button');
    b.textContent = nomAction;
    b.onclick = faire;
    a.append(b);
  }
};
window.addEventListener('beforeunload', () => $('moteur').contentWindow.document.dispatchEvent(new Event('visibilitychange')));

fetch('api/me.php').then(async r => {
  if (r.status === 401) {                       // visiteur : lecture seule
    compte.visiteur = true;
    document.body.classList.add('visiteur');
    const acces = await fetch('api/acces.php').then(x => x.json()).catch(() => ({}));
    $('porte').hidden = !!acces.ok;
    if (['admin', 'gedcom', 'fiche'].includes(page)) return aller('home');
  } else {
    compte = { ...compte, ...await r.json() };
    $('moi').textContent = compte.email;
    $('avatar').textContent = compte.email[0].toUpperCase();
    $('role').textContent = compte.admin ? 'Administrateur' : 'Membre';
  }
  dessiner();
});
// la fiche en cours d'édition se rouvre quand l'arbre est chargé
if (ficheDemandee) page = retourVers = 'people';
else if (demandee !== 'fiche' && Object.hasOwn(TITRES, demandee)) page = demandee;
dessiner();
