/** L'arbre entier : positions calculées en tâche de fond, zoom tactile de d3. */
import { affichage, regler, toutMontrer } from '../affichage.js';
import { reglagesArbre } from '../reglages-arbre.js';
import { menu } from '../ui/menu.js';
import { calculer } from '../arbre/calcul.js';
import { camera } from '../arbre/camera.js';
import { bulles, carte } from '../arbre/carte.js';
import { replis, retirer, toutAfficher, visible } from '../arbre/masques.js';
import { menuCarte } from '../arbre/menu.js';
import { horsPortee } from '../arbre/portee.js';
import { reperes } from '../arbre/reperes.js';
import { habilleur } from '../arbre/teinte.js';
import { bibliotheque } from '../arbre/vendor.js';
import { centre, etat } from '../donnees.js';
import { exporterArbre } from '../export/exporter.js';
import { bouton, choix, rond, vide } from '../ui/composants.js';
import { monter3d } from './arbre-3d.js';
import { monterParente } from './arbre-parente.js';

const VUES = [['arbre', 'Arbre'], ['epure', 'Arbre 2'], ['arbre3', 'Arbre 3'], ['temps', 'Temps'], ['force', 'Force'], ['3d', '3D'], ['parente', 'Parenté']];
const A_PART = { '3d': monter3d, parente: monterParente };   // les vues qui ont leur propre écran
const PLATES = ['arbre', 'epure', 'arbre3', 'temps', 'force'];
// une vue qui n'a pas survécu à son affichage (iPhone à court de mémoire) n'est pas rouverte
const ESSAI = 'genea-essai';
const memoire = localStorage.getItem(ESSAI) ? 'arbre' : localStorage.getItem('genea-arbre');
let mode = VUES.some(([v]) => v === memoire) ? memoire : 'arbre';

let vue = null;          // le cadrage, gardé d'un passage à l'autre
let aCadrer = true;
let choisi = '';
let cherchee = '';

/** La prochaine ouverture de l'arbre se fait sur cette personne. */
export function localiser(id) {
  cherchee = id;
  if (A_PART[mode]) mode = 'arbre';
}

function toileHtml(total, masques) {
  return `<div class="arbre-toile"><div class="arbre-annees" aria-hidden="true"></div>
    <svg class="arbre-dessin" width="100%" height="100%"><g class="arbre-plan"></g></svg>
    <p class="arbre-attente">Préparation de l’arbre…</p>
    <span class="arbre-compte">${total - masques} personnes${masques ? ` · ${masques} masquées <button type="button" data-tout>Tout afficher</button>` : ''}</span>
    ${choix('data-vue', VUES, mode, 'arbre-vues')}
    ${mode === '3d' ? bouton('Noms', { genre: 'doux', attrs: 'data-noms' }) : ''}
    <div class="arbre-outils">${rond('reglages', 'Options d’affichage', 'data-options')}${PLATES.includes(mode) ? rond('telecharger', 'Exporter en PDF ou SVG', 'data-exporter') : ''}${rond('cible', 'Revenir au centre', 'data-moi')}${rond('voir', 'Tout voir', 'data-voir')}${
      rond('ajouter', 'Zoomer', 'data-zoom="1.3"')}${rond('moins', 'Dézoomer', 'data-zoom="0.77"')}</div></div>`;
}

/** Les liens en SVG : les couleurs viennent de la feuille de style. */
const liens = ({ couples, filiations, losanges }) =>
  `${filiations.map(t => `<path class="filiation" d="${t}"/>`).join('')}<path class="mariage" d="${couples.join('')}"/>${
    losanges.map(l => `<path class="losange${l.divorce ? ' divorce' : ''}" d="M${l.x} ${l.y - 6}l6 6-6 6-6-6z"/>`).join('')}`;

/** Le panneau des options, par-dessus le graphe ; l'arbre se redessine en le fermant. */
async function ouvrirOptions(pres, redessiner) {
  let change = false;
  const ferme = menu('Affichage', [{ valeur: 'voir', texte: 'Voir l’arbre' }], { pres, contenu: reglagesArbre() });
  document.querySelector('dialog.menu').addEventListener('change', e => {
    regler(e.target.dataset.reglage, e.target.value);
    change = true;
  });
  await ferme;
  if (change) { aCadrer = true; redessiner(); }
}

export async function ecranArbre(zone, { ouvrir }) {
  zone.classList.add('plein');
  if (!etat.arbre.personnes.size) { zone.innerHTML = vide('L’arbre est vide.'); return; }
  const voir = () => visible(etat.arbre, horsPortee(etat.arbre, centre(), affichage));
  let vus = voir();
  if (etat.arbre.personnes.has(cherchee) && !vus.arbre.personnes.has(cherchee)) {
    toutAfficher();                        // on cherche quelqu'un de caché : on le montre
    toutMontrer();
    vus = voir();
  }
  const { arbre, masques, cle } = vus;
  zone.innerHTML = toileHtml(etat.arbre.personnes.size, masques);
  const toile = zone.querySelector('.arbre-toile'), plan = zone.querySelector('.arbre-plan');
  const redessiner = () => { zone.quitter?.(); ecranArbre(zone, { ouvrir }); };
  zone.quitter = null;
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
    ouvrirOptions({ x: e.clientX, y: e.clientY }, redessiner);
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
  plan.innerHTML = liens(dessin) + [...places.keys()].map(id => carte(arbre.personnes.get(id), places.get(id),
    `${id === moi ? 'moi' : ''}${id === choisi ? ' choisi' : ''}`, estimes.has(id), habit(arbre.personnes.get(id)))).join('')
    + [...replis(etat.arbre)].filter(([id]) => places.has(id)).map(([id, l]) => bulles(id, places.get(id), l)).join('');

  const suivre = reperes(toile.querySelector('.arbre-annees'), dessin.temps, Math.max(...[...places.values()].map(p => p.y)));
  const cam = camera(lib, toile, plan, places, moi, vue, t => { vue = t; suivre(t); });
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
  };
  const agir = { fiche: ouvrir, redessiner };

  zone.onclick = e => {
    const b = e.target.closest('[data-vue],[data-menu],[data-noeud],[data-zoom],[data-voir],[data-moi],[data-tout],[data-deplier],[data-exporter]');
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
