/** L'application : chargement, menu, écrans et tiroir (fiche ou document). */
import { menu as choisirDans } from './ui/menu.js';
import { brancherRecherche } from './barre-recherche.js';
import { charger, etat } from './donnees.js';
import { retenir } from './recents.js';
import { lire } from './serveur.js';
import { bouton, icone, rond, vide } from './ui/composants.js';
import { localiser } from './ecrans/arbre.js';
import { trouver as trouverDocument } from './documents/catalogue.js';
import { monterDocument } from './documents/vue/detail.js';
import { formulaire } from './ecrans/edition.js';
import { ecranEntree } from './ecrans/entree.js';
import { adresseFiche, monterFiche } from './ecrans/fiche.js';
import { titreDe } from './marque.js';
import { brancherMenu, dessinerMenu, section as trouver } from './menu.js';

const zone = document.getElementById('ecran'), tiroir = document.getElementById('tiroir');
const menu = document.getElementById('menu'), burger = document.getElementById('burger');
const titre = document.getElementById('titre'), ajouter = document.getElementById('ajouter');
let section = '', sousPage = '', dessine = '';

/** L'adresse dit tout : #section ou #section/quoi, pour que « retour » marche. */
function adresse() {
  const [s, ...reste] = location.hash.slice(1).split('/');
  return [trouver(s).id, decodeURIComponent(reste.join('/'))];
}
const aller = (quoi = '') => { location.hash = quoi ? `${section}/${encodeURIComponent(quoi)}` : section; };

function ouvrir() {
  tiroir.innerHTML = `<div class="tiroir-tete"><span></span><i></i>${rond('fermer', 'Fermer', 'data-fermer')}</div><div class="tiroir-corps"></div>`;
  tiroir.classList.remove('large');
  if (!tiroir.open) tiroir.showModal();
  return tiroir.lastElementChild;
}

/** Remplace l'écran courant ; il peut laisser une fonction `quitter`. */
function dessiner(entree, quoi) {
  zone.quitter?.();
  zone.onclick = zone.onchange = zone.oninput = zone.onsubmit = zone.rafraichir = zone.quitter = null;
  zone.innerHTML = '';
  zone.className = '';
  entree.ecran(zone, { recharger, ouvrir: aller, quoi });
  dessine = etat.gedcom;
}

/** La fiche, le document ou l'ajout que dit l'adresse, dans le tiroir. */
function montrerTiroir(quoi, entree) {
  const p = etat.arbre.personnes.get(quoi);
  const d = quoi.startsWith('doc:') && trouverDocument(etat.documents, quoi.slice('doc:'.length));
  if (p) { retenir(p.id); monterFiche(ouvrir(), p, aller, situer); }
  else if (d) montrerDocument(d.cle);
  else if (quoi === 'nouveau' && etat.compte) formulaire(ouvrir(), null, '', id => aller(id));
  else if (tiroir.open) {
    tiroir.close();
    if (zone.rafraichir) zone.rafraichir();
    else if (dessine !== etat.gedcom) dessiner(entree, sousPage);
    dessine = etat.gedcom;
  }
}

/** Le document dans le tiroir, élargi ; après une écriture il suit sa nouvelle clé. */
function montrerDocument(cle) {
  const corps = ouvrir();
  tiroir.classList.add('large');
  monterDocument(corps, cle, {
    surChange: neuf => { if (neuf && neuf !== cle) history.replaceState(null, '', `#${section}/${encodeURIComponent(`doc:${neuf}`)}`); },
  });
}

const surUneFiche = () => sousPage.startsWith('fiche:');

/** La fiche comme un écran à part entière, avec de quoi revenir. */
const enPage = p => ({
  nom: p.nom,
  ecran: cadre => {
    cadre.innerHTML = `<div class="outils">${bouton('← Retour', { genre: 'doux', attrs: 'data-revenir' })}</div><div class="fiche-page"></div>`;
    monterFiche(cadre.lastElementChild, p, id => { location.hash = id ? adresseFiche(id) : 'personnes'; }, situer, { page: true });
  },
});

function montrer(forcer = false) {
  const [s, quoi] = adresse();
  const fiche = quoi.startsWith('fiche:') && etat.arbre.personnes.get(quoi.slice('fiche:'.length));
  const entree = fiche ? enPage(fiche) : trouver(s);
  // un document ouvert depuis une page (fiche, note) passe par-dessus, sans la quitter
  if (sousPage && s === section && quoi.startsWith('doc:')) return montrerTiroir(quoi, surUneFiche() ? enPage(etat.arbre.personnes.get(sousPage.slice('fiche:'.length))) : entree);
  // « #notes/12 » est une page ; les fiches, elles, s'ouvrent par-dessus
  const page = fiche ? quoi : entree.interne && !etat.arbre.personnes.has(quoi) && !quoi.startsWith('doc:') ? quoi : '';
  if (s !== section || page !== sousPage || forcer === true) {
    section = s;
    sousPage = page;
    dessiner(entree, page);
    titre.textContent = entree.nom;
    ajouter.hidden = !etat.compte;
    scrollTo(0, 0);
  }
  dessinerMenu(menu, s);
  document.title = titreDe(etat.marque);
  montrerTiroir(page ? '' : quoi, surUneFiche() ? enPage(fiche) : entree);
}

// les pictogrammes de la barre viennent de la même liste que les autres
for (const [id, nom] of [['burger', 'menu'], ['theme', 'theme']]) document.getElementById(id).innerHTML = icone(nom);
ajouter.innerHTML = `${icone('ajouter')}<span>Ajouter</span>`;
/** Montrer quelqu'un sur l'arbre, d'où qu'on vienne. */
function situer(id) {
  localiser(id);
  if (adresse()[0] !== 'arbre') { location.hash = 'arbre'; return; }
  // déjà sur l'arbre, fiche ouverte comprise : changer l'adresse seule ne redessinerait pas
  history.replaceState(null, '', '#arbre');
  montrer(true);
}
brancherRecherche(document.getElementById('chercher'), { fiche: id => aller(id), localiser: situer });
document.getElementById('theme').addEventListener('click', async e => {
  const actuel = window.theme.choix();
  const choisi = await choisirDans('Thème', window.theme.liste.map(t => ({ valeur: t.id, texte: `${t.id === actuel ? '✓ ' : ''}${t.nom}` })), { pres: { x: e.clientX, y: e.clientY } });
  if (!choisi) return;
  window.theme.choisir(choisi);
  dispatchEvent(new HashChangeEvent('hashchange'));         // les dessins reprennent les couleurs
});

function brancher() {
  const fermer = () => {
    if (sousPage && adresse()[1].startsWith('doc:')) history.back();
    else if (adresse()[1]) aller();
  };
  document.addEventListener('click', e => {
    const lien = e.target.closest('[data-fiche],[data-document]'), ou = e.target.closest('[data-situer]');
    if (ou) situer(ou.dataset.situer);
    else if (e.target.closest('[data-revenir]')) history.back();
    else if (lien) {
      e.preventDefault();
      if (lien.dataset.fiche && surUneFiche() && !tiroir.open) location.hash = adresseFiche(lien.dataset.fiche);
      else aller(lien.dataset.fiche ?? `doc:${lien.dataset.document}`);
    } else if (e.target === tiroir || e.target.closest('[data-fermer]')) fermer();
  });
  // « cancel » remonte aussi d'un choix de fichier abandonné : seul celui du tiroir ferme
  tiroir.addEventListener('cancel', e => { if (e.target === tiroir) { e.preventDefault(); fermer(); } });
  // tirer la poignée vers le bas ferme la fiche
  let depart = null;
  tiroir.addEventListener('pointerdown', e => {
    const tete = e.target.closest('.tiroir-tete');
    if (!tete || e.target.closest('button')) return;
    depart = e.clientY;
    tete.setPointerCapture(e.pointerId);
  });
  tiroir.addEventListener('pointermove', e => { if (depart !== null) tiroir.style.translate = `0 ${Math.max(0, e.clientY - depart)}px`; });
  for (const fin of ['pointerup', 'pointercancel']) {
    tiroir.addEventListener(fin, e => {
      if (depart === null) return;
      if (e.clientY - depart > 90) fermer();
      depart = null;
      tiroir.style.translate = '';
    });
  }
  addEventListener('hashchange', () => montrer());
}

let branche = false;
async function recharger(puis) {
  await charger();
  if (typeof puis === 'string') history.replaceState(null, '', `#${puis}`);
  if (!etat.arbre) {
    document.body.classList.add('sans-menu');
    titre.textContent = titreDe(etat.marque);
    ajouter.hidden = true;
    ecranEntree(zone, etat.compte && { ...etat.compte, id: etat.compteId }, recharger);
    return;
  }
  zone.onsubmit = null;
  document.body.classList.remove('sans-menu');
  if (!branche) { brancher(); brancherMenu(menu, burger, document.getElementById('voile')); branche = true; }
  montrer(true);
}

recharger().catch(async () => {
  // serveur tout neuf : on part vers l'installation
  if ((await lire('install.php').catch(() => null))?.installe === false) location.href = 'installer.html';
  else zone.innerHTML = vide('L’arbre n’a pas pu être chargé. Rechargez la page.');
});
