/** L'application : chargement, menu, écrans et tiroir (fiche ou document). */
import { deplacer } from './components/ui/position.js';
import { menu as choisirDans } from './components/ui/menu.js';
import { brancherRecherche } from './barre-recherche.js';
import { charger, etat } from './donnees.js';
import { retenir } from './recents.js';
import { lire } from './serveur.js';
import { bouton, icone, rond, vide } from './components/ui/composants.js';
import { localiser } from './ecrans/arbre.js';
import { document_ } from './ecrans/documents.js';
import { formulaire } from './ecrans/edition.js';
import { ecranEntree } from './ecrans/entree.js';
import { monterFiche } from './ecrans/fiche.js';
import { titreDe } from './marque.js';
import { brancherMenu, dessinerMenu, section as trouver } from './menu.js';

const barre = document.querySelector('.barre');
barre.insertAdjacentHTML('afterbegin', rond('menu', 'Menu', 'id="burger" aria-expanded="false" aria-controls="menu"'));
barre.insertAdjacentHTML('beforeend', rond('theme', 'Thème', 'id="theme"') +
  bouton(`${icone('ajouter')}<span>Ajouter</span>`, { href: '#personnes/nouveau', attrs: 'id="ajouter" aria-label="Ajouter une personne" hidden' }));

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
  const d = quoi.startsWith('doc:') && etat.documents.find(x => `doc:${x.cle}` === quoi);
  if (p) { retenir(p.id); monterFiche(ouvrir(), p, aller, situer); }
  else if (d) document_(ouvrir(), d);
  else if (quoi === 'nouveau' && etat.compte) formulaire(ouvrir(), null, '', id => aller(id));
  else if (tiroir.open) {
    tiroir.close();
    if (zone.rafraichir) zone.rafraichir();
    else if (dessine !== etat.gedcom) dessiner(entree, '');
    dessine = etat.gedcom;
  }
}

function montrer(forcer = false) {
  const [s, quoi] = adresse();
  const entree = trouver(s);
  // « #notes/12 » est une page ; les fiches, elles, s'ouvrent par-dessus
  const page = entree.interne && !etat.arbre.personnes.has(quoi) && !quoi.startsWith('doc:') ? quoi : '';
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
  montrerTiroir(page ? '' : quoi, entree);
}

/** Montrer quelqu'un sur l'arbre, d'où qu'on vienne. */
function situer(id) {
  localiser(id);
  if (adresse()[0] === 'arbre' && !adresse()[1]) montrer(true);
  else location.hash = 'arbre';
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
  const fermer = () => { if (adresse()[1]) aller(); };
  document.addEventListener('click', e => {
    const lien = e.target.closest('[data-fiche],[data-document]'), ou = e.target.closest('[data-situer]');
    if (ou) situer(ou.dataset.situer);
    else if (lien) {
      e.preventDefault();
      aller(lien.dataset.fiche ?? `doc:${lien.dataset.document}`);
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
  tiroir.addEventListener('pointermove', e => { if (depart !== null) deplacer(tiroir, 0, Math.max(0, e.clientY - depart)); });
  for (const fin of ['pointerup', 'pointercancel']) {
    tiroir.addEventListener(fin, e => {
      if (depart === null) return;
      if (e.clientY - depart > 90) fermer();
      depart = null;
      deplacer(tiroir, 0, 0);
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
