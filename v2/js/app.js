/** La coque : navigation, adresse, recherche globale, actions. */
import { VUES } from '../../js/vues.js';
import { creerActions } from './actions.js';
import { acte, actes, notes, personnes, plier, qui, sources, vie } from './donnees.js';
import { etat, nomArbre } from './etat.js';
import * as admin from './pages/admin.js';
import { accueil } from './pages/accueil.js';
import * as archives from './pages/archives.js';
import * as compte from './pages/compte.js';
import * as explorateur from './pages/explorateur.js';
import * as gestion from './pages/gestion.js';
import * as lieux from './pages/lieux.js';
import * as gens from './pages/personnes.js';
import * as recherche from './pages/recherche.js';
import { avis, btn, esc, fermer, ic, ico, ouvrir } from './ui.js';

const $ = id => document.getElementById(id);
const page = $('page'), cadre = $('arbre');
const large = () => matchMedia('(min-width:900px)').matches;
etat.modes = VUES.map(([id, nom]) => [id, nom]);
etat.mode = 'arbre';
etat.lien = true;

/** La navigation : un seul emplacement par fonction. [adresse, nom, icône] */
const NAV = [
  ['', [['accueil', 'Accueil', 'accueil'], ['arbre', 'Arbre', 'arbre']]],
  ['Personnes', [['personnes', 'Personnes', 'personnes'], ['familles', 'Familles', 'familles'], ['arbre/parente', 'Parentés', 'chaine'], ['lieux', 'Lieux et carte', 'lieu']]],
  ['Archives', [['actes', 'Actes', 'actes'], ['sources', 'Sources', 'sources'], ['medias', 'Photos et médias', 'medias']]],
  ['Recherche', [['notes', 'Notes', 'notes'], ['pistes', 'Pistes', 'pistes'], ['taches', 'Tâches', 'taches']], 'membre'],
  ['Gestion de l’arbre', [['partage', 'Partage', 'partage'], ['echange', 'Import et export', 'echange'], ['sauvegardes', 'Sauvegardes', 'sauvegarde'], ['qualite', 'Qualité des données', 'qualite']], 'membre'],
  ['Administration', [['admin/utilisateurs', 'Utilisateurs', 'personnes'], ['admin/inscriptions', 'Inscriptions', 'inscription'], ['admin/permissions', 'Permissions', 'droits'], ['admin/arbres', 'Arbres', 'arbre'], ['admin/vues', 'Vues de l’arbre', 'vues'], ['admin/assistant', 'Assistant Dot', 'assistant'], ['admin/configuration', 'Configuration', 'reglages'], ['admin/restauration', 'Restauration', 'restauration']], 'admin'],
];
const permis = role => !role || etat.role === 'admin' || (role === 'membre' && etat.role === 'membre');
const route = () => (location.hash.slice(1) || 'accueil').split('/');
const trouver = () => {
  const [a, b] = route(), entrees = NAV.flatMap(([g, l, role]) => l.map(([h, n, k]) => ({ h, n, k, g, role })));
  return entrees.find(e => e.h === `${a}/${b}`) ?? entrees.find(e => e.h === a) ?? entrees.find(e => e.h.startsWith(`${a}/`)) ?? { h: a, n: { compte: 'Compte et préférences', plan: 'Plan de la maquette', connexion: 'Connexion' }[a] ?? 'Accueil', g: '' };
};

const lienNav = ([h, n, k], ici) => `<a class="lien" href="#${h}"${h === ici ? ' aria-current="page"' : ''} title="${n}">${ic(k)}<span>${n}</span>${h === 'admin/inscriptions' && admin.attente() ? `<em>${admin.attente()}</em>` : ''}</a>`;
function dessinerNav() {
  const ici = trouver().h;
  const defile = $('nav').querySelector('.nav-corps')?.scrollTop ?? 0;
  $('nav').innerHTML = `<div class="nav-tete"><button type="button" class="lien arbre-choix" data-action="arbres" title="Changer d’arbre"><i class="marque">${esc(nomArbre()[0] === 'F' ? 'K' : 'A')}</i><span>${esc(nomArbre())}</span>${ic('bas')}</button>
      <button type="button" class="lien" data-action="palette" title="Recherche globale (Ctrl K)">${ic('loupe')}<span>Rechercher</span><em>Ctrl K</em></button></div>
    <div class="nav-corps">${NAV.filter(g => permis(g[2])).map(([g, l]) => {
    const ouvert = !etat.groupesFermes.has(g) || l.some(e => e[0] === ici) || etat.replie;
    return `${g ? `<button type="button" class="nav-groupe" data-groupe="${g}" aria-expanded="${ouvert}">${g}${ic('bas')}</button>` : ''}<div${ouvert ? '' : ' hidden'}>${l.map(e => lienNav(e, ici)).join('')}</div>`;
  }).join('')}</div>
    <div class="nav-pied">${lienNav(['compte', etat.role === 'visiteur' ? 'Se connecter' : 'Compte et préférences', 'compte'], ici)}${lienNav(['plan', 'Plan de la maquette', 'plan'], ici)}</div>`;
  $('nav').querySelector('.nav-corps').scrollTop = defile;
  $('nav').querySelector('.nav-corps [aria-current]')?.scrollIntoView({ block: 'nearest' });
  const quatre = [['accueil', 'Accueil', 'accueil'], ['arbre', 'Arbre', 'arbre'], ['personnes', 'Personnes', 'personnes'], ['actes', 'Archives', 'actes']];
  const menuOuvert = document.body.classList.contains('menu');
  $('onglets').innerHTML = quatre.map(([h, n, k]) => `<a href="#${h}"${!menuOuvert && route()[0] === h && ici !== 'arbre/parente' ? ' aria-current="page"' : ''}>${ic(k)}${n}</a>`).join('')
    + `<button type="button" data-action="menu" aria-expanded="${menuOuvert}"${menuOuvert || !quatre.some(q => q[0] === route()[0]) ? ' aria-current="page"' : ''}>${ic(menuOuvert ? 'x' : 'menu')}Menu</button>`;
}

const AJOUT = { personnes: () => gens.ajouter(rendre), familles: () => gens.ajouter(rendre), actes: () => archives.deposer(rendre), medias: () => archives.deposer(rendre, true), sources: () => ACTIONS.source(), notes: () => recherche.ajouterNote(rendre), pistes: () => recherche.ajouterPiste(rendre), taches: () => recherche.ajouterTache(rendre) };
function dessinerBarre() {
  const e = trouver(), [a, b] = route();
  const detail = b && (a === 'personnes' ? qui(b)?.complet : a === 'actes' ? acte(b)?.titre : a === 'sources' ? sources.find(s => s.id === b)?.cote : a === 'notes' ? notes.find(n => n.id === b)?.titre : a === 'medias' ? acte(b)?.titre : '');
  const arbre = a === 'arbre';
  $('barre').innerHTML = `${ico('volet', 'Réduire ou agrandir le menu', 'data-action="replier" id="replier"')}<div class="fil">${detail ? `<a class="btn nu icone retour" href="#${a}" aria-label="Retour">${ic('g')}</a>` : ''}${e.g && !detail ? `<span>${e.g}</span><span>/</span>` : ''}${detail ? `<a href="#${a}">${e.n}</a><span>/</span><b>${esc(detail)}</b>` : `<b>${e.n}</b>`}</div>
    ${arbre ? `<div class="segments modes">${etat.modes.map(([id, n]) => `<button type="button" data-mode="${id}" aria-pressed="${id === etat.mode}">${n}</button>`).join('')}</div>${btn(`${etat.modes.find(m => m[0] === etat.mode)[1]} ${ic('bas')}`, 'data-action="modes" id="mode-court"')}` : ''}
    ${ico('theme', 'Thèmes', 'data-action="themes"')}${ico('loupe', 'Rechercher', 'data-action="palette" id="loupe"')}${AJOUT[a] && etat.role !== 'visiteur' && !detail ? btn(`${ic('plus')}<span>Nouveau</span>`, 'data-action="ajouter" aria-label="Nouveau"', 'plein') : ''}`;
}

function contenu(a, b, c) {
  const PAGES = {
    accueil, personnes: () => (b ? gens.fiche(b) : gens.liste()), familles: gens.familles, lieux: lieux.page,
    actes: () => (b ? archives.lecture(b) : archives.liste()), sources: () => archives.listeSources(b),
    pistes: recherche.listePistes, taches: recherche.listeDesTaches,
    partage: gestion.partage, echange: gestion.echange, sauvegardes: gestion.copies, qualite: gestion.qualite,
    admin: () => admin.admin(b, c), compte: compte.compte, plan: compte.plan, connexion: compte.connexion,
  };
  return (PAGES[a] ?? accueil)();
}

/** L'arbre reste chargé d'une page à l'autre : on le cache, on ne le refait pas. */
let pret = false;
const attente = [];
function versArbre(message) {
  if (!cadre.src) cadre.src = 'arbre.html';
  if (pret) cadre.contentWindow.postMessage(message, location.origin);
  else attente.push(message);
}
function choisirMode(id) {
  etat.mode = id;
  cadre.contentDocument?.querySelector(`.arbre-vues [data-vue="${id}"]`)?.click();
  dessinerBarre();
}
const situer = id => { location.hash = 'arbre'; if (etat.mode === 'parente') choisirMode('arbre'); versArbre({ localiser: id }); };

function rendre() {
  const [a, b, c] = route();
  const e = trouver();
  if (!permis(e.role)) { location.hash = 'accueil'; return; }
  const arbre = a === 'arbre';
  cadre.classList.toggle('cache', !arbre);
  page.hidden = arbre;
  if (arbre) {
    versArbre({});                 // la première visite charge le cadre
    const voulu = b === 'parente' ? 'parente' : etat.mode === 'parente' ? 'arbre' : etat.mode;
    if (voulu !== etat.mode) { etat.mode = voulu; if (pret) choisirMode(voulu); }
  } else if (a === 'notes' || a === 'medias') explorateur.monter(page, a);
  else page.innerHTML = contenu(a, b, c);
  if (a === 'lieux') lieux.monter();
  const volet = $('apercu');
  volet.hidden = !(a === 'personnes' && !b && etat.apercu && qui(etat.apercu) && large());
  volet.innerHTML = volet.hidden ? '' : gens.apercu(etat.apercu);
  document.body.classList.toggle('replie', etat.replie && large());
  dessinerNav();
  dessinerBarre();
}

function palette() {
  const tout = [...personnes.map(p => [`personnes/${p.id}`, p.complet, `Personne · ${vie(p)}`, 'personnes']), ...actes.map(a => [`actes/${a.id}`, a.titre, `Acte · ${a.an}`, 'actes']), ...notes.map(n => [`notes/${n.id}`, n.titre, 'Note', 'notes']),
    ...sources.map(s => [`sources/${s.id}`, s.titre, `Source · ${s.cote}`, 'sources']), ...NAV.filter(g => permis(g[2])).flatMap(g => g[1]).map(([h, n, k]) => [h, n, 'Page', k])];
  const d = ouvrir(`<input type="search" placeholder="Personne, acte, note, source ou page…" aria-label="Recherche globale"><div class="menu-liste"></div>`, 'palette');
  const champ = d.querySelector('input'), boite = d.querySelector('.menu-liste');
  const montrer = () => { boite.innerHTML = tout.filter(x => plier(`${x[1]} ${x[2]}`).includes(plier(champ.value))).slice(0, 12).map(([h, n, s, k]) => `<a class="lien" href="#${h}" data-fermer>${ic(k)}<span>${esc(n)}</span><em>${esc(s)}</em></a>`).join('') || '<p class="vide">Rien trouvé.</p>'; };
  champ.oninput = montrer;
  champ.onkeydown = e => { if (e.key === 'Enter') boite.querySelector('a')?.click(); };
  montrer();
  champ.focus();
}
const ACTIONS = creerActions({ rendre, route, situer, palette, dessinerNav, choisirMode, AJOUT });

document.addEventListener('click', e => {
  const t = e.target;
  if (t === $('dialogue')) return fermer();
  if (t.closest('[data-fermer]')) fermer();
  const b = t.closest('[data-action],[data-va],[data-vue],[data-nuance],[data-role],[data-groupe],[data-mode]');
  if (!b) return;
  const x = b.dataset;
  if (x.action) { if (b.tagName !== 'SELECT') ACTIONS[x.action](b); }
  else if (x.mode) { if (x.mode === 'parente') location.hash = 'arbre/parente'; else { if (route()[1]) location.hash = 'arbre'; etat.mode = 'arbre'; choisirMode(x.mode); } }
  else if (x.va) {
    const [p, id] = x.va.slice(1).split('/');
    // grand écran : un clic sur une ligne de personne ouvre d'abord l'aperçu
    if (p === 'personnes' && route()[0] === 'personnes' && !route()[1] && large() && b.tagName === 'TR' && etat.apercu !== id) { etat.apercu = id; rendre(); } else location.hash = x.va;
  } else if ('vue' in x) { etat.vue = x.vue; rendre(); }
  else if (x.nuance) { window.theme.choisir(x.nuance); if (cadre.src) versArbre({ theme: x.nuance }); fermer(); rendre(); }
  else if (x.role) { etat.role = x.role; rendre(); }
  else if (x.groupe) { if (!etat.groupesFermes.delete(x.groupe)) etat.groupesFermes.add(x.groupe); dessinerNav(); }
});
document.addEventListener('change', e => {
  if (e.target.matches('select[data-action]')) avis('Enregistré');
});
let minuterie = 0;
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.note && t.dataset.champ) {
    const n = notes.find(x => x.id === t.dataset.note);
    if (t.dataset.champ === 'titre') { n.titre = t.textContent; clearTimeout(minuterie); minuterie = setTimeout(explorateur.titrer, 600); }
    else { n.html = t.innerHTML; n.texte = t.textContent; }
  } else if (t.matches('#page input.filtre[type=search]')) {
    etat.q = t.value;
    const place = t.selectionStart;
    rendre();
    const champ = page.querySelector('input.filtre[type=search]');
    champ.focus();
    champ.setSelectionRange(place, place);
  }
});
document.addEventListener('submit', e => {
  const f = e.target.dataset.form;
  if (!f) return;
  e.preventDefault();
  etat.role = f === 'mot' ? 'visiteur' : 'admin';
  location.hash = 'accueil';
  avis(f === 'mot' ? 'Entré avec le mot d’accès' : 'Connecté');
});
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); palette(); }
  else if (e.key === 'Enter' && e.target.matches('tr[data-va],[data-action="lieu"]')) e.target.click();
});
addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== cadre.contentWindow) return;
  if (e.data.pret) {
    if (!pret) { pret = true; attente.splice(0).forEach(versArbre); if (etat.mode !== 'arbre') choisirMode(etat.mode); }
  }
  if (e.data.fiche) location.hash = `personnes/${e.data.fiche}`;
});
let avant = '';
addEventListener('hashchange', () => {
  const [a, b] = route();
  // changer de rubrique remet les filtres à zéro ; ouvrir un détail les garde
  if (a !== avant) { etat.q = ''; etat.vue = ''; etat.dossier = ''; etat.apercu = ''; }
  else if (b && a === 'personnes') etat.vue = '';
  avant = a;
  document.body.classList.remove('menu');
  fermer();
  rendre();
  page.scrollTop = 0;
});
matchMedia('(min-width:900px)').addEventListener('change', rendre);
avant = route()[0];
rendre();
