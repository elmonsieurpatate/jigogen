/**
 * La vue « Temps » : la disposition de l'arbre garde l'ordre de gauche à droite,
 * la hauteur suit l'année de naissance, puis les cartes qui se chevaucheraient
 * sont écartées.
 */
import { moyenne } from './mesures.js';

export const PX_PAR_AN = 6;
const ANNEE_PAR_DEFAUT = 1900;

/** Chacun à sa hauteur, poussé vers la droite tant que la place est prise. */
function poser(gens, annee0, { largeur, hauteur }) {
  const places = new Map();
  for (const g of [...gens].sort((a, b) => a.x - b.x)) {
    const y = (Number.isFinite(g.annee) ? g.annee - annee0 : 0) * PX_PAR_AN;
    const prise = x => [...places.values()].find(p => Math.abs(p.x - x) < largeur - 0.01 && Math.abs(p.y - y) < hauteur);
    let x = g.x;
    // la marge de 0,01 : sans elle, les arrondis feraient boucler sans fin
    for (let gene = prise(x); gene; gene = prise(x)) x = gene.x + largeur;
    places.set(g.id, { x, y });
  }
  return places;
}

/** Le losange d'une union : sous le plus jeune des parents, au-dessus des enfants. */
function losange(parents, enfants, hauteur) {
  const autour = parents.length ? parents : enfants;
  const premier = Math.min(...enfants.map(p => p.y)), dernier = Math.max(...parents.map(p => p.y));
  let y = parents.length ? dernier + hauteur : premier - hauteur;
  if (parents.length && y > premier - hauteur / 2) y = dernier + (premier - dernier) / 2;
  return { x: moyenne(autour.map(p => p.x)), y };
}

/**
 * gens : [{ id, x, annee }] ; unions : [{ id, parents, enfants }].
 * Rend { pos: Map id → {x, y}, annee0 }.
 */
export function placerChronologie(gens, unions, taille) {
  const connues = gens.map(g => g.annee).filter(Number.isFinite);
  const annee0 = connues.length ? Math.min(...connues) : ANNEE_PAR_DEFAUT;
  const pos = poser(gens, annee0, taille);
  const trouver = ids => ids.map(id => pos.get(id)).filter(Boolean);
  for (const u of unions) {
    const parents = trouver(u.parents), enfants = trouver(u.enfants);
    if (parents.length || enfants.length) pos.set(u.id, losange(parents, enfants, taille.hauteur));
  }
  return { pos, annee0 };
}
