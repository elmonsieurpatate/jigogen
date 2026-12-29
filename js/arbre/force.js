/**
 * La vue « Force » : personnes et unions se repoussent, les liens les retiennent,
 * chacun parti de la hauteur de sa génération ; puis on démêle. Plusieurs départs
 * sont essayés sur un petit arbre, et le plus lisible est gardé. « Arbre 2 » est
 * le même calcul avec les parents en haut. d3 est fourni par le travailleur.
 */
import { nombreDeRangees } from '../bilan.js';
import { calculerCotes, MATERNEL, PATERNEL } from './cotes.js';
import { demeler } from './demeler.js';
import { ETAGE, pente, ranger } from './descente.js';
import { genes, graphe } from './geometrie.js';
import { CARTE, PHOTO } from './mesures.js';

const R = { conjoint: 31, filiation: 53, personne: 600, union: 200, portee: 1000, rayon: 50, rayonUnion: 9 };
const CADRE = { l: 1100, h: 700 };
const PETIT = 200;                        // en dessous : repos lent et plusieurs départs
const DEPARTS = 5;

/** Les unions qui relient vraiment quelqu'un, et leurs liens. */
export function reseau({ personnes, familles }) {
  const noeuds = [...personnes.keys()].map(id => ({ id }));
  const liens = [];
  for (const [id, f] of familles) {
    const parents = [...new Set(f.conjoints)].filter(p => personnes.has(p)), enfants = f.enfants.filter(e => personnes.has(e));
    if (parents.length + enfants.length < 2) continue;
    noeuds.push({ id, union: true, divorce: f.divorce });
    for (const p of parents) liens.push({ source: p, target: id, conjoint: true, homme: f.maris.includes(p) });
    for (const e of enfants) liens.push({ source: id, target: e });
  }
  return { noeuds, liens };
}

/** La hauteur de départ : la génération ; une union entre parents et enfants. */
function hauteurs(arbre, { noeuds, liens }, descend) {
  const rangees = nombreDeRangees(arbre);
  const max = Math.max(1, ...rangees.values());
  const haut = r => (descend ? r * ETAGE : 30 + r / max * (CADRE.h - 60));
  const y = new Map([...rangees].map(([id, r]) => [id, haut(r)]));
  for (const n of noeuds.filter(q => q.union)) {
    const proches = liens.filter(l => l.source === n.id || l.target === n.id).map(({ source, target }) => y.get(source === n.id ? target : source));
    y.set(n.id, proches.reduce((s, v) => s + v, 0) / proches.length);
  }
  return y;
}

/** Un hasard reproductible : le même arbre donne le même dessin. */
function hasard(graine) {
  let n = graine;
  return () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
}

function simuler(d3, { noeuds, liens }, y, graine, descend) {
  const tirer = hasard(graine);
  const places = noeuds.map(n => ({ ...n, x: CADRE.l * (0.2 + 0.6 * tirer()), y: y.get(n.id) }));
  const copie = liens.map(l => ({ ...l }));
  const k = Math.max(1, Math.cbrt(noeuds.length / 250));       // les grands arbres ont besoin d'air
  const simulation = d3.forceSimulation(places).randomSource(tirer)
    .force('lien', d3.forceLink(copie).id(n => n.id).distance(l => (l.conjoint ? R.conjoint : R.filiation) * k).strength(l => (l.conjoint ? 1 : 0.78)))
    .force('charge', d3.forceManyBody().strength(n => -(n.union ? R.union : R.personne) * k).distanceMax(R.portee * k))
    .force('collision', d3.forceCollide(n => (n.union ? R.rayonUnion : R.rayon) * k).strength(0.7))
    .velocityDecay(0.2).alphaDecay(noeuds.length > PETIT ? 0.05 : 0.005).stop();
  if (descend) pente(d3, simulation, copie, y);
  simulation.tick(Math.ceil(Math.log(simulation.alphaMin()) / Math.log(1 - simulation.alphaDecay())));
  return descend ? ranger(places, liens) : places;
}

/** Une disposition démêlée, et ce qu'il y reste de gênes. */
function essai(d3, arbre, r, y, graine, descend) {
  const places = simuler(d3, r, y, graine, descend);
  const taille = q => (q.union ? { w: 14, h: 14 } : { w: CARTE.l, h: CARTE.h + (arbre.personnes.get(q.id).photo ? PHOTO : 0) });
  const g = demeler(graphe(places.map(n => ({ id: n.id, x: n.x, y: n.y, carte: !n.union, ...taille(n) })), r.liens.map(l => [l.source, l.target])));
  const x = new Map(g.noeuds.map(n => [n.id, n.x]));
  return { places: places.map(n => ({ ...n, x: x.get(n.id) })), genes: genes(g).length };
}

/** Vrai si le côté du père est tombé à droite : « Arbre » le met à gauche. */
function aRetourner(arbre, moi, places) {
  const familles = [...arbre.familles.values()].map(f => {
    const pere = f.maris[0] ?? f.conjoints[0];
    return { pere, mere: f.conjoints.find(c => c !== pere), enfants: f.enfants };
  });
  const cotes = calculerCotes(places.map(n => n.id), familles, moi);
  const milieu = cote => {
    const x = places.filter(n => cotes.get(n.id) === cote).map(n => n.x);
    return x.length ? x.reduce((s, v) => s + v, 0) / x.length : null;
  };
  const paternel = milieu(PATERNEL), maternel = milieu(MATERNEL);
  return paternel !== null && maternel !== null && paternel > maternel;
}

export function force(arbre, moi, { descend = false } = {}) {
  const { d3 } = globalThis;
  const r = reseau(arbre), y = hauteurs(arbre, r, descend);
  // « Arbre 2 » a moins de liberté : il lui faut plusieurs départs, même grand
  const departs = r.noeuds.length <= PETIT ? DEPARTS : descend ? 3 : 1;
  let meilleur = essai(d3, arbre, r, y, 1, descend);
  for (let g = 2; g <= departs && meilleur.genes; g++) {
    const autre = essai(d3, arbre, r, y, g * 7919, descend);
    if (autre.genes < meilleur.genes) meilleur = autre;
  }
  // en miroir, rien ne change entre les cartes : les gênes restent les mêmes
  if (aRetourner(arbre, moi, meilleur.places)) for (const n of meilleur.places) n.x = CADRE.l - n.x;
  const ou = new Map(meilleur.places.map(n => [n.id, n]));
  const trait = l => `M${ou.get(l.source).x} ${ou.get(l.source).y}L${ou.get(l.target).x} ${ou.get(l.target).y}`;
  return {
    noeuds: new Map(meilleur.places.filter(n => !n.union).map(n => [n.id, { x: n.x, y: n.y }])),
    couples: r.liens.filter(l => l.conjoint).map(trait),
    filiations: r.liens.filter(l => !l.conjoint).map(trait),
    losanges: meilleur.places.filter(n => n.union).map(n => ({ x: n.x, y: n.y, divorce: n.divorce })),
    temps: null,
    genes: meilleur.genes,
  };
}
