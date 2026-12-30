/** La coque : le menu, les adresses (#/…), la recherche et le clair/sombre. */
import { rond } from '../js/ui/composants.js';
import { APP, adresseFiche, documentsDe, esc, etat, gens, icone, ouvrir, trouve } from './noyau.js';
import { montrerCadre, sombre, teinter } from './cadre.js';
import { consulter } from './consulter.js';
import { documents } from './pages/documents.js';
import { accueil, qualite, raccourcis, recherches, taches, unions } from './pages/listes.js';
import { fiche, liste_ } from './pages/personnes.js';

const admin = () => Boolean(etat.compte?.admin), membre = () => Boolean(etat.compte);
/** Une page : [adresse, nom, icône, écran (ou cadre), à qui]. */
const MENU = [
  ['', [['', 'Accueil', 'accueil', accueil]]],
  ['Généalogie', [['arbre', 'Arbre familial', 'arbre', 'arbre'], ['personnes', 'Personnes', 'personnes', liste_], ['unions', 'Familles et unions', 'union', unions],
    ['carte', 'Lieux et carte', 'carte', 'carte'], ['parente', 'Calcul de parenté', 'parente', 'parente']]],
  ['Documentation', [['actes', 'Actes', 'biblio', z => documents(z, 'actes')], ['sources', 'Sources et citations', 'source', z => documents(z, 'sources')],
    ['medias', 'Médiathèque', 'image', z => documents(z, 'medias')], ['notes', 'Notes', 'notes', z => documents(z, 'notes'), membre]]],
  ['Recherches', [['recherches', 'Dossiers de recherche', 'dossier', recherches], ['taches', 'Tâches', 'coche', taches], ['qualite', 'Qualité des données', 'admin', qualite]]],
  ['Gestion', [['partage', 'Partage', 'partage', raccourcis('partage'), membre], ['echanges', 'Import / export', 'telecharger', raccourcis('echanges'), membre],
    ['sauvegardes', 'Sauvegardes', 'version', raccourcis('sauvegardes'), membre]]],
];
const BAS = [['admin', 'Administration', 'reglages', raccourcis('admin'), admin], ['compte', 'Mon compte', 'personnes', raccourcis('compte'), membre]];
const PAGES = [...MENU.flatMap(([, l]) => l), ...BAS];
const visible = ([, , , , si]) => !si || si();

const entree = ([id, nom, ico]) => `<a href="#/${id}" data-page="${id}">${icone(ico)}<span>${nom}</span></a>`;
const coque = famille => `<aside class="menu-lateral"><a class="marque" href="#/">${icone('arbre')}<span>jigo<b>Tree</b></span></a><p class="famille">${esc(famille)}</p>
    <nav>${MENU.map(([titre, l]) => `${titre ? `<h2>${titre}</h2>` : ''}${l.filter(visible).map(entree).join('')}`).join('')}</nav><nav class="bas">${BAS.filter(visible).map(entree).join('')}</nav></aside>
  <div class="voile" data-menu></div>
  <div class="page"><header>${rond('menu', 'Menu', 'data-menu')}<b class="fil"></b><button type="button" class="bouton doux chercher" data-chercher>${icone('loupe')}<span>Rechercher</span></button>${rond('theme', 'Clair ou sombre', 'data-theme-v4')}</header>
    <main><div class="contenu"></div><div class="cadres"></div></main></div>`;

const racine = document.getElementById('v4');
function afficher() {
  const [, nom = '', id = '', onglet = ''] = location.hash.split('/').map(decodeURIComponent);
  const estFiche = nom === 'personne';
  const page = PAGES.find(p => p[0] === (estFiche ? 'personnes' : nom) && visible(p)) ?? PAGES[0];
  const [adresse, titre, , ecran] = page, cadre = typeof ecran === 'string';
  racine.querySelectorAll('[data-page]').forEach(a => a.toggleAttribute('aria-current', a.dataset.page === adresse));
  racine.querySelector('.fil').textContent = titre;
  racine.classList.remove('menu-ouvert');
  const ancien = racine.querySelector('.contenu'), zone = ancien.cloneNode(false);   // sans les écouteurs d'avant
  ancien.replaceWith(zone);
  zone.hidden = cadre;
  montrerCadre(racine.querySelector('.cadres'), cadre ? ecran : '');
  if (estFiche) fiche(zone, id, onglet);
  else if (!cadre) ecran(zone);
  racine.querySelector('main').scrollTop = 0;
}

function chercher() {
  const d = Object.assign(document.createElement('dialog'), { className: 'tiroir' });
  d.innerHTML = `<div class="tiroir-tete"><strong>Rechercher</strong>${rond('fermer', 'Fermer', 'data-fermer')}</div><div class="tiroir-corps"><label class="recherche">${icone('loupe')}<input type="search" placeholder="Personne, document, page…" aria-label="Rechercher" autofocus></label><div class="groupe"></div></div>`;
  const l = d.querySelector('.groupe'), lien = (href, nom, detail) => `<a class="ligne" ${href}><span class="ligne-texte"><strong>${esc(nom)}</strong><small>${esc(detail)}</small></span></a>`;
  d.querySelector('input').addEventListener('input', e => {
    const q = e.target.value.trim();
    l.innerHTML = q.length < 2 ? '' : [
      ...gens().filter(p => trouve(p.nom, q)).slice(0, 8).map(p => lien(`href="${adresseFiche(p.id)}"`, p.nom, `${documentsDe(p.id).length} document(s)`)),
      ...etat.documents.filter(x => trouve(x.titre, q)).slice(0, 6).map(x => lien(`href="#" data-doc="${esc(x.cle)}"`, x.titre, 'Document')),
      ...PAGES.filter(p => visible(p) && trouve(p[1], q)).map(p => lien(`href="#/${p[0]}"`, p[1], 'Page')),
    ].join('') || '<p class="vide">Rien trouvé.</p>';
  });
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-fermer],a')) d.close(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d);
  d.showModal();
}

function clic(e) {
  const b = e.target.closest('[data-doc],[data-lien],[data-menu],[data-chercher],[data-theme-v4]');
  if (!b) return;
  if (b.dataset.doc) { e.preventDefault(); consulter(b.dataset.doc); }
  else if (b.dataset.lien && !e.target.closest('a')) location.hash = b.dataset.lien;
  else if (b.hasAttribute('data-menu')) racine.classList.toggle('menu-ouvert');
  else if (b.hasAttribute('data-chercher')) chercher();
  else if (b.hasAttribute('data-theme-v4')) {
    document.documentElement.dataset.theme = sombre() ? 'light' : 'dark';
    delete document.documentElement.dataset.palette;
    teinter();
  }
}

try {
  if (!await ouvrir()) racine.innerHTML = `<div class="vide"><h1>Jigo Tree</h1><p>Connectez-vous dans l’application, puis revenez sur cette page.</p><a class="bouton" href="${APP}">Ouvrir l’application</a></div>`;
  else {
    const moi = gens().find(p => p.patronyme);
    racine.innerHTML = coque(moi ? `Famille ${moi.patronyme}` : 'Mon arbre');
    document.addEventListener('click', clic);
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); chercher(); }
      if (e.key === 'Enter' && e.target.matches('tr[data-doc],tr[data-lien]')) e.target.click();
    });
    addEventListener('hashchange', afficher);
    afficher();
  }
} catch (e) {
  console.error(e);
  racine.innerHTML = '<p class="vide">L’arbre n’a pas pu être chargé. Rechargez la page.</p>';
}
