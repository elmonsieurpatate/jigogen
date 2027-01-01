import { UI } from '../../components/ui/index.js';
import { arbreFamilial } from '../modele.js';
/** L'arbre entier : positions calculées en tâche de fond, zoom tactile de d3. */
import { affichage, toutMontrer } from '../affichage.js';
import { ouvrirPanneau } from '../arbre/panneau.js';
import { calculer } from '../arbre/calcul.js';
import { camera } from '../arbre/camera.js';
import { suivreLiens, svgLiens } from '../arbre/liaisons.js';
import { bulles, carte } from '../arbre/carte.js';
import { replis, retirer, toutAfficher, visible } from '../arbre/masques.js';
import { menuCarte } from '../arbre/menu.js';
import { boutonReference, choisirReference } from '../arbre/reference.js';
import { horsPortee } from '../arbre/portee.js';
import { reperes } from '../arbre/reperes.js';
import { habilleur } from '../arbre/teinte.js';
import { bibliotheque } from '../arbre/vendor.js';
import { centre, etat } from '../donnees.js';
import { exporterArbre } from '../export/exporter.js';
import { bouton, choix, esc, rond, vide } from '../ui/composants.js';
import { vueProposee, vuesReglees } from '../vues.js';
import { monter3d } from './arbre-3d.js';
import { monterParente } from './arbre-parente.js';

const A_PART = { '3d': monter3d, parente: monterParente };   // les vues qui ont leur propre écran
const PLATES = ['arbre', 'epure', 'arbre3', 'temps', 'force'];
// une vue qui n'a pas survécu à son affichage (iPhone à court de mémoire) n'est pas rouverte
const ESSAI = 'genea-essai';
const memoire = localStorage.getItem(ESSAI) ? 'arbre' : localStorage.getItem('genea-arbre');
let mode = memoire;          // ramené à une vue proposée à chaque ouverture

// le cadrage et la personne choisie survivent aussi à un rechargement de la page (Safari en fait de lui-même)
const PLACE = 'genea-place';
let place = JSON.parse(sessionStorage.getItem(PLACE) ?? 'null');     // lue une fois, au chargement
let vue = null;          // le cadrage, gardé d'un passage à l'autre
let aCadrer = true;
let choisi = place?.choisi ?? '';
let ecriture = 0;
function retenirPlace() {
  clearTimeout(ecriture);
  ecriture = setTimeout(() => sessionStorage.setItem(PLACE, JSON.stringify({ mode, vue, choisi })), 250);
}
let cherchee = '';
const garde = { id: '', mode: '' };   // les fils qui restent en valeur

/** La prochaine ouverture de l'arbre se fait sur cette personne. */
export function localiser(id) {
  cherchee = id;
  if (A_PART[mode]) mode = 'arbre';        // « vueProposee » choisit une autre si elle est retirée
}

function toileHtml(total, masques) {
  return `<div class="arbre-toile"><div class="arbre-annees" aria-hidden="true"></div>
    <svg class="arbre-dessin" width="100%" height="100%"><g class="arbre-plan"></g></svg>
    <p class="arbre-attente">Préparation de l’arbre…</p>
    <span class="arbre-compte">${total - masques} personnes${masques ? ` · ${masques} masquées ${UI.button("type=\"button\" data-tout", "Tout afficher")}` : ''}</span>
    <div class="arbre-entete">${choix('data-vue', vuesReglees(etat.vues).filter(v => v.actif).map(v => [v.id, esc(v.nom)]), mode, 'arbre-vues')}${boutonReference()}</div>
    ${mode === '3d' ? bouton('Noms', { genre: 'doux', attrs: 'data-noms' }) : ''}
    <div class="arbre-outils">${rond('curseurs', 'Affichage', 'data-options')}${PLATES.includes(mode) ? rond('telecharger', 'Exporter en PDF ou SVG', 'data-exporter') : ''}${rond('cible', 'Revenir au centre', 'data-moi')}${rond('voir', 'Tout voir', 'data-voir')}${rond('ajouter', 'Zoomer', 'data-zoom="1.3"')}${rond('moins', 'Dézoomer', 'data-zoom="0.77"')}</div></div>`;
}

export async function ecranArbre(zone, { ouvrir }) {
  zone.classList.add('plein');
  mode = vueProposee(mode, etat.vues);
  if (place?.mode === mode) { vue = place.vue; aCadrer = false; }
  place = null;
  const familial=arbreFamilial(etat.arbre);
  if (!familial.personnes.size) { zone.innerHTML = vide('L’arbre est vide.'); return; }
  const voir = () => visible(familial, horsPortee(familial, centre(), affichage));
  let vus = voir();
  if (familial.personnes.has(cherchee) && !vus.arbre.personnes.has(cherchee)) {
    toutAfficher();                        // on cherche quelqu'un de caché : on le montre
    toutMontrer();
    vus = voir();
  }
  const { arbre, masques, cle } = vus;
  zone.innerHTML = toileHtml(familial.personnes.size, masques);
  const toile = zone.querySelector('.arbre-toile'), plan = zone.querySelector('.arbre-plan');
  const redessiner = () => { zone.quitter?.(); return ecranArbre(zone, { ouvrir }); };
  zone.quitter = null;
  const reference = id => { cherchee = id; aCadrer = true; return redessiner(); };
  toile.querySelector('[data-reference]').addEventListener('click', async e => {
    const id = await choisirReference(e.currentTarget);
    if (id) await reference(id);
  });
  zone.onclick = e => {                    // les onglets répondent pendant le calcul
    const b = e.target.closest('[data-vue]');
    if (!b || b.dataset.vue === mode) return;
    mode = b.dataset.vue;
    localStorage.setItem('genea-arbre', mode);
    aCadrer = true;                        // les places changent : même effet qu'à l'ouverture
    redessiner();
  };
  const changerDeVue = zone.onclick;
  toile.querySelector('[data-options]').addEventListener('click', e => {
    e.stopPropagation();
    const recentrer = () => document.querySelector('.arbre-toile [data-moi]')?.click();
    ouvrirPanneau({ recentrer, redessiner: () => { aCadrer = true; return redessiner(); } });
  });

  const echec = () => { zone.innerHTML = vide('L’arbre n’a pas pu être chargé. Rechargez la page.'); };
  if (A_PART[mode]) return A_PART[mode](zone, toile, arbre, { changerDeVue, redessiner, ouvrir }).catch(echec);

  const moi = arbre.personnes.has(centre()) ? centre() : arbre.personnes.keys().next().value;
  const dessinDe = v => calculer(arbre, `${etat.gedcom}${cle}`, moi, v);
  let lib, dessin;
  localStorage.setItem(ESSAI, mode);
  try { [lib, dessin] = await Promise.all([bibliotheque('d3.v7.min.js', 'd3'), dessinDe(mode)]); } catch { return echec(); }
  if (!toile.isConnected) return;          // on a changé d'écran entre-temps
  toile.querySelector('.arbre-attente').remove();

  if (arbre.personnes.has(cherchee)) choisi = cherchee;
  if (!arbre.personnes.has(choisi)) choisi = moi;
  const places = dessin.noeuds, estimes = new Set(dessin.temps?.estimes);
  if (dessin.croisements !== undefined) toile.querySelector('.arbre-compte').append(` · ${dessin.croisements} croisement${dessin.croisements > 1 ? 's' : ''}${dessin.defauts ? ` · ${dessin.defauts} trait(s) sur une fiche` : ''}`);
  const habit = habilleur(arbre, moi);
  plan.innerHTML = svgLiens(dessin) + [...places.keys()].map(id => carte(arbre.personnes.get(id), places.get(id),
    `${id === moi ? 'moi' : ''}${id === choisi ? ' choisi' : ''}`, estimes.has(id), habit(arbre.personnes.get(id)))).join('')
    + [...replis(familial)].filter(([id]) => places.has(id)).map(([id, l]) => bulles(id, places.get(id), l)).join('');

  const suivre = reperes(toile.querySelector('.arbre-annees'), dessin.temps, Math.max(...[...places.values()].map(p => p.y)));
  const cam = camera(lib, toile, plan, places, moi, vue, t => { vue = t; suivre(t); retenirPlace(); });
  if (places.has(cherchee)) cam.surPersonne(cherchee);
  else if (aCadrer) cam.ouvrir();
  aCadrer = false;
  cherchee = '';
  setTimeout(() => localStorage.removeItem(ESSAI), 4000);

  // le menu qu'on déplie ou un écran qu'on tourne change la largeur : on recadre
  let largeur = toile.clientWidth, attente = 0;
  const taille = new ResizeObserver(() => {
    if (!toile.clientWidth || toile.clientWidth === largeur) return;
    largeur = toile.clientWidth;
    clearTimeout(attente);
    attente = setTimeout(cam.recadrer, 250);
  });
  taille.observe(toile);
  zone.quitter = () => { taille.disconnect(); clearTimeout(attente); };

  const choisir = id => {
    plan.querySelector('.choisi')?.classList.remove('choisi');
    plan.querySelector(`[data-noeud="${CSS.escape(id)}"]`).classList.add('choisi');
    choisi = id;
    retenirPlace();
  };
  if (!places.has(garde.id)) garde.id = '';
  const lier = suivreLiens(plan, dessin.bouts, garde);
  const agir = { fiche: ouvrir, redessiner, reference, lier, lie: () => garde };

  zone.onclick = e => {
    const b = e.target.closest('[data-vue],[data-menu],[data-noeud],[data-zoom],[data-voir],[data-moi],[data-tout],[data-deplier],[data-exporter]');
    // un clic ailleurs (le fond, une autre fiche) éteint les fils gardés en valeur
    if (garde.id && (b ? b.dataset.noeud && b.dataset.noeud !== garde.id : e.target.closest('.arbre-dessin'))) lier();
    if (!b) return;
    if (b.dataset.vue) changerDeVue(e);
    else if (b.dataset.menu) menuCarte(b.dataset.menu, { x: e.clientX, y: e.clientY }, agir);
    else if (b.hasAttribute('data-tout')) { toutAfficher(); toutMontrer(); redessiner(); }
    else if (b.dataset.deplier) { retirer(b.dataset.de, b.dataset.deplier); redessiner(); }
    else if (b.hasAttribute('data-exporter')) exporterArbre(plan, dessin.temps);
    else if (b.dataset.zoom) cam.zoomer(Number(b.dataset.zoom));
    else if (b.hasAttribute('data-moi')) cam.surPersonne(moi);
    else if (b.hasAttribute('data-voir')) cam.toutVoir();
    else if (b.dataset.noeud === choisi) ouvrir(choisi);
    else {
      choisir(b.dataset.noeud);
      cam.surPersonne(choisi, cam.echelle);
    }
  };
}