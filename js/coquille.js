/**
 * La coquille de l'application (menu, barre du haut, pages) autour du moteur.
 * stemma n'est pas réécrit : ses boutons sont déplacés, ses fonctions appelées.
 */

import { state } from './state.js';
import { escHtml, escJs, downloadGEDCOM } from './gedcom-io.js';
import { goToPerson } from './graph-data.js';
import { niveau } from './fiabilite.js';
import { selectDesignView } from './design-d.js';

const $ = id => document.getElementById(id);
const icone = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONES = {
  arbre:     '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="M12 8v4M5 15v-3h14v3"/>',
  personnes: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.4-3.6 2.5-5.5 6.5-5.5s6.1 1.9 6.5 5.5M16 5.2a3.5 3.5 0 0 1 0 6.6M17 15c2.8.2 4.3 1.8 4.5 4.5"/>',
  importer:  '<path d="M12 15V3m-4 4 4-4 4 4M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  exporter:  '<path d="M12 3v12m-4-4 4 4 4-4M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
  reglages:  '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.5"/><circle cx="8" cy="17" r="2.5"/>',
  compte:    '<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.5-3.5 4.3-5 7.5-5s6 1.5 7.5 5"/>',
  menu:      '<path d="M4 6h16M4 12h16M4 18h16"/>',
};

const PAGES = { arbre: 'Arbre familial', personnes: 'Personnes' };
const entree = (nom, ic, action, page) =>
  `<button type="button" data-action="${action}"${page ? ` data-page="${page}"` : ''}>${icone(ICONES[ic])}${nom}</button>`;

export function activerCoquille(email) {
  if ($('jt-menu')) return;
  document.documentElement.classList.add('jt');

  const menu = document.createElement('aside');
  menu.id = 'jt-menu';
  menu.innerHTML = `
    <div class="jt-marque"><img src="img/logo.webp" alt="" width="42" height="42">
      <div><strong>Jigo Tree</strong><small>votre histoire, reliée</small></div></div>
    <div class="jt-rubrique">ESPACE FAMILIAL</div>
    <nav>${entree('Arbre familial', 'arbre', 'page', 'arbre')}${entree('Personnes', 'personnes', 'page', 'personnes')}</nav>
    <div class="jt-rubrique">GESTION</div>
    <nav>${entree('Importer un GEDCOM', 'importer', 'importer')}${entree('Exporter en GEDCOM', 'exporter', 'exporter')}
      ${entree('Réglages', 'reglages', 'reglages')}${entree('Mon compte', 'compte', 'compte')}</nav>
    <div class="jt-espace"></div>
    <div class="jt-langue"><span>Langue</span></div>
    <div class="jt-profil"><div class="jt-rond">${escHtml((email || '?')[0].toUpperCase())}</div>
      <div><strong>${escHtml(email || '')}</strong><small>connecté</small></div></div>`;
  const voile = document.createElement('div');
  voile.id = 'jt-voile';
  voile.onclick = () => ouvrirMenu(false);
  document.body.append(voile, menu);
  menu.querySelector('.jt-langue').append($('lang-switcher'));
  menu.addEventListener('click', e => {
    const b = e.target.closest('button[data-action]');
    if (!b) return;
    ouvrirMenu(false);
    ({
      page:     () => allerA(b.dataset.page),
      importer: () => { allerA('arbre'); window.openImport(); },
      exporter: downloadGEDCOM,
      reglages: () => { allerA('arbre'); window.ouvrirReglages(); },
      compte:   () => { location.href = 'compte.html'; },
    })[b.dataset.action]();
  });

  // La barre du haut : menu, titre, recherche, thème, ajouter.
  const barre = $('topbar');
  const burger = document.createElement('button');
  burger.type = 'button';
  burger.id = 'jt-burger';
  burger.setAttribute('aria-label', 'Menu');
  burger.innerHTML = icone(ICONES.menu);
  burger.onclick = () => ouvrirMenu(true);
  const titre = document.createElement('div');
  titre.id = 'jt-titre';
  barre.prepend(burger, titre);
  barre.append($('cmdk-btn'), $('theme-bouton'), $('new-person-btn'));
  // fiche et résultat de recherche s'ouvrent sur la page Arbre
  for (const id of ['cmdk-btn', 'new-person-btn']) $(id).addEventListener('click', () => allerA('arbre'), true);

  // La barre d'outils de la page Arbre.
  const outils = document.createElement('div');
  outils.id = 'jt-outils';
  outils.append($('view-switch'), $('history-wrap'));
  const noms = document.createElement('button');
  noms.type = 'button';
  noms.textContent = 'Filtres';
  noms.onclick = () => window.toggleSidebar();
  outils.append(noms, $('tools-wrap'));
  barre.after(outils);

  const page = document.createElement('section');
  page.id = 'jt-page';
  page.hidden = true;
  $('main-layout').after(page);

  // « Arbre » par défaut ; la 3D n'est plus proposée.
  selectDesignView('chart');
  allerA('arbre');
}

function ouvrirMenu(oui) {
  $('jt-menu').classList.toggle('ouvert', oui);
  $('jt-voile').classList.toggle('ouvert', oui);
}

export function allerA(nom) {
  $('jt-titre').textContent = PAGES[nom];
  for (const b of document.querySelectorAll('#jt-menu [data-page]')) b.classList.toggle('actif', b.dataset.page === nom);
  const surArbre = nom === 'arbre';
  $('jt-outils').hidden = !surArbre;
  $('main-layout').hidden = !surArbre;
  $('jt-page').hidden = surArbre;
  if (nom === 'personnes') dessinerPersonnes();
  // le graphe a été caché : il reprend sa taille
  if (surArbre) window.dispatchEvent(new Event('resize'));
}

const sansAccents = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const nomDe = p => p.displayName || p.name || p.id;
const initiales = p => (((p.givn || nomDe(p))[0] || '') + ((p.surn || '')[0] || '')).toUpperCase();

function dessinerPersonnes() {
  const page = $('jt-page');
  page.innerHTML = `
    <div class="jt-entete"><h1>Personnes</h1><p id="jt-compte"></p></div>
    <input type="search" id="jt-filtre" placeholder="Nom, lieu…" autocomplete="off">
    <div class="jt-carte" id="jt-liste"></div>`;
  $('jt-filtre').oninput = e => remplir(e.target.value);
  remplir('');
}

function remplir(filtre) {
  const q = sansAccents(filtre.trim());
  const liste = [...state.individuals.values()]
    .filter(p => !q || sansAccents(`${nomDe(p)} ${p.birth?.plac || ''} ${p.death?.plac || ''}`).includes(q))
    .sort((a, b) => (a.surn || '').localeCompare(b.surn || '', 'fr') || nomDe(a).localeCompare(nomDe(b), 'fr'));
  $('jt-compte').textContent = `${liste.length} sur ${state.individuals.size} fiches`;
  $('jt-liste').innerHTML = liste.map(p => {
    const n = niveau(p);
    const details = [p.birthYear ? `né(e) en ${p.birthYear}` : '', p.birth?.plac || ''].filter(Boolean).join(' · ');
    return `<button type="button" class="jt-ligne" onclick="ouvrirFiche('${escJs(p.id)}')">
      <span class="jt-rond">${escHtml(initiales(p))}</span>
      <span class="jt-qui"><strong>${escHtml(nomDe(p))}</strong><small>${escHtml(details || '—')}</small></span>
      ${n === null ? '' : `<span class="jt-niveau fiab-${n}">${n}</span>`}
    </button>`;
  }).join('') || '<p class="jt-vide">Aucune personne.</p>';
}

window.ouvrirFiche = id => { allerA('arbre'); goToPerson(id); };
