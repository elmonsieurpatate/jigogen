/** La coque : navigation, adresse, recherche globale, actions. */
import { VUES } from '../../js/vues.js';
import { creerActions } from './actions.js';
import { actes, notes, personnes, plier, qui, sources, vie } from './donnees.js';
import { etat } from './etat.js';
import { dessinerBarre as barre, dessinerNav as nav, NAV, NAV_ADMIN, permis, route, trouver } from './navigation.js';
import * as admin from './pages/admin.js';
import { accueil } from './pages/accueil.js';
import * as archives from './pages/archives.js';
import * as compte from './pages/compte.js';
import * as bibliotheque from './pages/bibliotheque.js';
import * as gestion from './pages/gestion.js';
import * as lieux from './pages/lieux.js';
import * as gens from './pages/personnes.js';
import * as recherche from './pages/recherche.js';
import { avis, btn, esc, fermer, ic, ouvrir, titre } from './ui.js';

const $ = id => document.getElementById(id);
const page = $('page'), cadre = $('arbre');
const large = () => matchMedia('(min-width:900px)').matches;
etat.modes = VUES.map(([id, nom]) => [id, nom]);
etat.mode = 'arbre';
etat.lien = true;

const dessinerNav = () => nav($('nav'));
const AJOUT = { personnes: () => gens.ajouter(rendre), familles: () => gens.ajouter(rendre), actes: () => archives.deposer(rendre), medias: () => bibliotheque.parcourir(), sources: () => ACTIONS.source(), notes: () => recherche.ajouterNote(rendre), pistes: () => recherche.ajouterPiste(rendre), taches: () => recherche.ajouterTache(rendre) };
const dessinerBarre = () => barre($('barre'));

function contenu(a, b, c) {
  const PAGES = {
    accueil, personnes: () => (b ? gens.fiche(b) : gens.liste()), familles: gens.familles, lieux: lieux.page,
    actes: () => (b ? archives.lecture(b) : archives.liste()), sources: () => archives.listeSources(b),
    pistes: recherche.listePistes, taches: recherche.listeDesTaches,
    partage: gestion.partage, echange: gestion.echange, sauvegardes: gestion.copies, qualite: gestion.qualite,
    admin: () => admin.admin(b, c), compte: compte.compte, plan: compte.plan, connexion: compte.connexion,
  };
  return envelopper(a, b, (PAGES[a] ?? accueil)());
}
/** Les listes arrivent nues : on leur donne leur titre et leur panneau. */
const ENTETES = { personnes: ['Personnes', 'Toutes les personnes de l’arbre.', 'Personne'], actes: ['Actes', 'Registres, actes et pièces justificatives.', 'Acte'], pistes: ['Dossiers & pistes', 'Les hypothèses à vérifier.', 'Piste'], admin: ['Utilisateurs', 'Les comptes du site.', ''] };
function envelopper(a, b, html) {
  const sousNav = a === 'admin' ? `<nav class="segments sous-nav">${NAV_ADMIN.map(([h, n]) => `<a href="#${h}" aria-current="${h === `admin/${b ?? 'utilisateurs'}` ? 'page' : 'false'}">${n}</a>`).join('')}</nav>` : '';
  if (html.startsWith('<div class="outils">')) {
    const [nom, legende, ajout] = ENTETES[a];
    return `<div class="page">${titre(nom, legende, ajout && etat.role !== 'visiteur' ? btn(`${ic('plus')} ${ajout}`, 'data-action="ajouter"', 'plein') : '')}${sousNav}<section class="panneau">${html}</section></div>`;
  }
  return sousNav ? html.replace('<div class="page">', `<div class="page">${sousNav}`) : html;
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
  document.body.classList.toggle('sur-arbre', arbre);
  page.hidden = arbre;
  if (arbre) {
    versArbre({});                 // la première visite charge le cadre
    const voulu = b === 'parente' ? 'parente' : etat.mode === 'parente' ? 'arbre' : etat.mode;
    if (voulu !== etat.mode) { etat.mode = voulu; if (pret) choisirMode(voulu); }
  } else if (a === 'notes' || a === 'medias') bibliotheque.monter(page, a);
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
const ACTIONS = creerActions({ rendre, route, situer, palette, dessinerNav, choisirMode, AJOUT,
  theme: () => { if (cadre.src) versArbre({ theme: window.theme.choix() }); } });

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
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.note && t.dataset.champ) {
    const n = notes.find(x => x.id === t.dataset.note);
    if (t.dataset.champ === 'titre') n.titre = t.textContent;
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
  const [a] = route();
  // changer de rubrique remet les filtres à zéro ; ouvrir un détail les garde
  if (a !== avant) { etat.q = ''; etat.vue = ''; etat.dossier = ''; etat.apercu = ''; }
  else if (a === 'personnes') etat.vue = '';
  avant = a;
  document.body.classList.remove('menu');
  fermer();
  rendre();
  page.scrollTop = 0;
  scrollTo(0, 0);                        // sur téléphone, c’est la page entière qui défile
});
matchMedia('(min-width:900px)').addEventListener('change', rendre);
avant = route()[0];
rendre();
