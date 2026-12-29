/**
 * La vue « Temps » : le dessin de « Arbre 1 », où seule la hauteur change. Chacun
 * descend à son année de naissance sans bouger de côté, donc sans changer l'ordre.
 */
import { completer, estimer } from './annees.js';
import { CARTE, COL, PHOTO } from './mesures.js';

export const PX_PAR_AN = 6;
const ANNEE_PAR_DEFAUT = 1900;

/** Chacun à sa hauteur, poussé vers le bas tant que la place est prise. */
function poser(gens, annee0, { largeur, hauteur }) {
  const places = new Map();
  const hautDe = g => (Number.isFinite(g.annee) ? g.annee - annee0 : 0) * PX_PAR_AN;
  for (const g of [...gens].sort((a, b) => hautDe(a) - hautDe(b))) {
    const voisins = [...places.values()].filter(p => Math.abs(p.x - g.x) < largeur - 0.01);
    let y = hautDe(g);
    // la marge de 0,01 : sans elle, les arrondis feraient boucler sans fin
    const prise = () => voisins.find(p => Math.abs(p.y - y) < hauteur - 0.01);
    for (let gene = prise(); gene; gene = prise()) y = gene.y + hauteur;
    places.set(g.id, { x: g.x, y });
  }
  return places;
}

/** La hauteur du losange : sous le plus jeune des parents, au-dessus des enfants. */
function losange(parents, enfants, hauteur) {
  const premier = Math.min(...enfants.map(p => p.y)), dernier = Math.max(...parents.map(p => p.y));
  if (!parents.length) return premier - hauteur;
  const y = dernier + hauteur;
  return y > premier - hauteur / 2 ? dernier + (premier - dernier) / 2 : y;
}

/**
 * gens : [{ id, x, annee }] ; unions : [{ id, x, parents, enfants }].
 * Rend { pos: Map id → {x, y}, annee0 }.
 */
export function placerChronologie(gens, unions, taille) {
  const connues = gens.map(g => g.annee).filter(Number.isFinite);
  const annee0 = connues.length ? Math.min(...connues) : ANNEE_PAR_DEFAUT;
  const pos = poser(gens, annee0, taille);
  const trouver = ids => ids.map(id => pos.get(id)).filter(Boolean);
  for (const u of unions) {
    const parents = trouver(u.parents), enfants = trouver(u.enfants);
    if (parents.length || enfants.length) pos.set(u.id, { x: u.x, y: losange(parents, enfants, taille.hauteur) });
  }
  return { pos, annee0 };
}

/** Descend chacun à son année (modifie `places`) ; rend les repères des années. */
export function chronologie(arbre, f, places) {
  const annee = p => Number(/\d{4}/.exec(p.naissance?.date ?? '')?.[0]) || null;
  const nees = completer(f, f.rang, estimer(f, id => annee(arbre.personnes.get(id))));
  const hauteur = CARTE.h + 14 + (f.ids.some(id => arbre.personnes.get(id).photo) ? PHOTO : 0);
  const r = placerChronologie(f.ids.map(id => ({ id, x: places.get(id).x, annee: nees.get(id) })),
    f.unions.map(u => ({ id: u.id, x: places.get(u.id).x, parents: u.par, enfants: u.enf })), { largeur: COL, hauteur });
  for (const [id, p] of r.pos) places.set(id, p);
  return { annee0: r.annee0, parAn: PX_PAR_AN, estimes: f.ids.filter(id => !arbre.personnes.get(id).dates[0]) };
}
