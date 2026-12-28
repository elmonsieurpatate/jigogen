/**
 * La vue 3D : on tourne autour de l'arbre ; la hauteur dit l'année de naissance.
 * Les réglages (forces, épaisseurs, lumières, axe) sont ceux de la production.
 */
import { menuCarte } from '../arbre/menu.js';
import { relief } from '../arbre/relief.js';
import { habilleur } from '../arbre/teinte.js';
import { bibliotheque } from '../arbre/vendor.js';
import { centre } from '../donnees.js';
import { cadrage, etiquette } from './arbre-3d-outils.js';

const COULEURS = { union: '#2ecc71', divorce: '#e74c3c', couple: '#9b59b6', enfant: '#3498db', autre: '#8b94a7' };
const FIABILITE = ['#c0453f', '#b7791f', '#3d6bd6', '#2f855a'];     // comme la barre des cartes
const VAL = { union: 0.06, mort: 0.7, vivant: 1 };

/** Un axe des années au milieu : un trait fin, un anneau et l'année tous les 25 ou 50 ans. */
function axe(THREE, [debut, fin], hauteur, clair) {
  const groupe = new THREE.Group();
  const matiere = couleur => new THREE.MeshBasicMaterial({ color: couleur, transparent: true, opacity: 0.6, depthWrite: false });
  const haut = hauteur(debut), bas = hauteur(fin);
  const fut = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, haut - bas, 8), matiere(0x4466bb));
  fut.position.set(0, (haut + bas) / 2, 0);
  groupe.add(fut);
  const pas = fin - debut > 200 ? 50 : 25, anneau = matiere(0x5588cc);
  for (let an = Math.ceil(debut / pas) * pas; an <= fin; an += pas) {
    const cercle = new THREE.Mesh(new THREE.TorusGeometry(14, 0.5, 8, 40), anneau);
    cercle.rotation.x = Math.PI / 2;
    cercle.position.set(0, hauteur(an), 0);
    const annee = etiquette(THREE, [String(an)], clair, 8);
    annee.position.set(28, hauteur(an), 0);
    groupe.add(cercle, annee);
  }
  return groupe;
}

export async function monter3d(zone, toile, arbre, { changerDeVue, redessiner, ouvrir }) {
  const THREE = await bibliotheque('three.min.js', 'THREE');
  const ForceGraph3D = await bibliotheque('3d-force-graph.min.js', 'ForceGraph3D');
  if (!toile.isConnected) return;
  toile.querySelector('.arbre-attente').remove();
  toile.classList.add('en-3d');
  const boite = Object.assign(document.createElement('div'), { className: 'arbre-3d' });
  toile.prepend(boite);
  const habit = habilleur(arbre, arbre.personnes.has(centre()) ? centre() : arbre.personnes.keys().next().value);
  const clair = document.documentElement.dataset.theme === 'light';
  const mobile = innerWidth <= 760;
  const { noeuds, liens, bornes, hauteur, date, demi, ampleur } = relief(arbre);
  let noms = true, touche = false;
  const couleur = id => { const p = arbre.personnes.get(id); return habit(p).teinte || FIABILITE[p.niveau] || COULEURS.autre; };
  const nom = n => {
    if (n.union || !noms) return null;
    const p = arbre.personnes.get(n.id);
    const annees = [p.naissance?.date, p.deces?.date].map(d => /\d{4}/.exec(d ?? '')?.[0] ?? '');
    const s = etiquette(THREE, [p.nom, annees.some(Boolean) ? annees.join(' – ') : ''].filter(Boolean), clair, 8);
    s.position.set(0, 14, 0);
    return s;
  };
  const graphe = ForceGraph3D({ controlType: 'orbit' })(boite)
    .width(boite.clientWidth).height(boite.clientHeight)
    .backgroundColor(document.documentElement.dataset.palette ? getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() : clair ? '#f8f9fc' : '#000000')
    .showNavInfo(false).enableNodeDrag(false)
    .nodeRelSize(5.5).nodeResolution(mobile ? 8 : 12).nodeOpacity(1)
    .nodeVal(n => (n.union ? VAL.union : arbre.personnes.get(n.id).deces ? VAL.mort : VAL.vivant))
    .nodeColor(n => (n.union ? COULEURS[n.divorce ? 'divorce' : 'union'] : couleur(n.id)))
    .nodeThreeObject(nom).nodeThreeObjectExtend(true)
    .linkColor(l => COULEURS[l.conjoint ? 'couple' : 'enfant'])
    .linkWidth(noeuds.length > 1500 ? 0 : 3.1).linkOpacity(clair ? 0.9 : 1)
    // pas de calcul d'avance : on regarde l'arbre se mettre en place
    .d3AlphaDecay(Math.max(0.002, 0.005 / ampleur)).d3VelocityDecay(0.2).cooldownTime(Math.min(60000, 8000 * ampleur))
    .graphData({ nodes: noeuds, links: liens });
  graphe.d3Force('charge').strength(n => -(n.union ? 200 : 600) * ampleur).distanceMax(1000 * ampleur);
  graphe.d3Force('link').distance(l => (l.conjoint ? 31 : 53) * ampleur).strength(l => (l.conjoint ? 1 : 0.78));
  // ambiance et lumière portée par la caméra : les boules ont du volume
  const camera = graphe.camera(), lampe = new THREE.PointLight(0xffffff, 0.5, 0);
  camera.add(lampe);
  graphe.lights([new THREE.AmbientLight(0xffffff, 0.6)]);
  graphe.scene().add(camera);
  if (mobile) {
    graphe.renderer().setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    graphe.renderer().setSize(boite.clientWidth, boite.clientHeight, false);
  }
  if (date) graphe.scene().add(axe(THREE, bornes, hauteur, clair));

  const recadrer = (duree = 800) => {
    const vue = cadrage(graphe.graphData().nodes, camera);
    if (vue) graphe.cameraPosition(vue.position, vue.vise, duree);
  };
  const approcher = facteur => {
    const vise = graphe.controls().target, { x, y, z } = camera.position;
    const vers = (a, b) => b + (a - b) / facteur;
    graphe.cameraPosition({ x: vers(x, vise.x), y: vers(y, vise.y), z: vers(z, vise.z) }, vise, 250);
  };
  // toucher quelqu'un : la caméra vient à lui, il devient l'axe de rotation
  graphe.onNodeClick((n, e) => {
    if (n.union) return;
    touche = true;
    const vise = graphe.controls().target, p = camera.position;
    const loin = Math.hypot(p.x - vise.x, p.y - vise.y, p.z - vise.z), k = Math.min(1, 320 / loin);
    graphe.cameraPosition({ x: n.x + (p.x - vise.x) * k, y: n.y + (p.y - vise.y) * k, z: n.z + (p.z - vise.z) * k }, n, 700);
    menuCarte(n.id, { x: e.clientX, y: e.clientY }, { fiche: ouvrir, redessiner });
  });
  graphe.cameraPosition({ x: 0, y: 0, z: demi * 3 });
  // on suit la mise en place, tant que personne n'a pris la main
  boite.addEventListener('pointerdown', () => { touche = true; });
  boite.addEventListener('wheel', () => { touche = true; }, { passive: true });
  const suivre = () => { if (!touche) recadrer(); };
  const attente = [700, 2500, 5000].map(t => setTimeout(suivre, t));
  graphe.onEngineStop(suivre);
  const taille = new ResizeObserver(() => { if (boite.clientWidth) graphe.width(boite.clientWidth).height(boite.clientHeight); });
  taille.observe(boite);
  zone.quitter = () => { attente.forEach(clearTimeout); taille.disconnect(); graphe._destructor(); };

  zone.onclick = e => {
    const b = e.target.closest('[data-vue],[data-zoom],[data-voir],[data-moi],[data-noms]');
    if (!b) return;
    if (b.dataset.vue) changerDeVue(e);
    else if (b.dataset.zoom) { touche = true; approcher(Number(b.dataset.zoom)); }
    else if (b.hasAttribute('data-noms')) { noms = !noms; graphe.nodeThreeObject(n => nom(n)); }
    else recadrer();
  };
}
