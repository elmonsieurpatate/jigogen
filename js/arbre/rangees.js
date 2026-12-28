/**
 * La rangée de chacun. Une règle ne plie jamais : un enfant est plus bas que ses
 * parents. Deux souhaits, tenus tant qu'ils ne la contredisent pas : les
 * conjoints à la même hauteur, puis les frères et sœurs.
 */
import { atteints } from './parcours.js';

const TOURS = 200;                        // le resserrage converge bien avant

/** Des groupes de personnes qui partagent une rangée, et la descendance de chacun. */
function groupes(ids) {
  const chef = new Map(ids.map(id => [id, id]));
  const enfantsDe = new Map(ids.map(id => [id, new Set()]));
  const de = id => {
    while (chef.get(id) !== id) { chef.set(id, chef.get(chef.get(id))); id = chef.get(id); }
    return id;
  };
  const sousGroupes = g => [...enfantsDe.get(g)].map(de);
  const descend = (a, b) => atteints(sousGroupes(a), sousGroupes).has(b);
  return {
    de,
    /** Refusé quand quelqu'un se retrouverait son propre ancêtre. */
    filiation(parent, enfant) {
      if (parent === enfant || descend(de(enfant), de(parent))) return false;
      enfantsDe.get(de(parent)).add(enfant);
      return true;
    },
    /** Refusé entre deux étages d'une même lignée : oncle et nièce mariés, par exemple. */
    reunir(x, y) {
      const a = de(x), b = de(y);
      if (a === b || descend(a, b) || descend(b, a)) return;
      chef.set(b, a);
      for (const c of enfantsDe.get(b)) enfantsDe.get(a).add(c);
    },
  };
}

/** Les groupes reliés par leurs filiations : qui est au-dessus, qui est en dessous. */
function graphe(ids, familles) {
  const g = groupes(ids), filiations = [];
  for (const f of familles) {
    for (const p of f.parents) for (const c of f.enfants) if (g.filiation(p, c)) filiations.push([p, c]);
  }
  for (const f of familles) for (const p of f.parents.slice(1)) g.reunir(f.parents[0], p);
  for (const f of familles) for (const c of f.enfants.slice(1)) g.reunir(f.enfants[0], c);
  const noeuds = [...new Set(ids.map(g.de))];
  const haut = new Map(noeuds.map(n => [n, []])), bas = new Map(noeuds.map(n => [n, []]));
  for (const [p, c] of filiations) {
    bas.get(g.de(p)).push(g.de(c));
    haut.get(g.de(c)).push(g.de(p));
  }
  return { noeuds, haut, bas, de: g.de };
}

/** Au plus haut d'abord : chacun juste sous le plus bas de ses parents. */
function auPlusHaut({ noeuds, haut }) {
  const rang = new Map();
  const poser = n => {
    if (!rang.has(n)) rang.set(n, haut.get(n).reduce((m, p) => Math.max(m, poser(p) + 1), 0));
    return rang.get(n);
  };
  noeuds.forEach(poser);
  return rang;
}

/** Une branche courte descend vers ceux qu'elle rejoint ; un étage resté trop bas remonte. */
function resserrer({ noeuds, haut, bas }, rang) {
  const voisins = sens => (sens > 0 ? bas : haut);
  const colle = (x, y, sens) => (rang.get(y) - rang.get(x)) * sens === 1;
  const bloc = (n, sens) => atteints([n], x => voisins(sens).get(x).filter(y => colle(x, y, sens)));
  // tout ce qui se tient par des liens d'une seule rangée
  const soude = n => atteints([n], x => [1, -1].flatMap(sens => voisins(sens).get(x).filter(y => colle(x, y, sens))));
  const sortants = (lot, sens) => [...lot].reduce((s, x) => s + voisins(sens).get(x).filter(y => !lot.has(y)).length, 0);
  const deplacer = (lot, sens) => { for (const x of lot) rang.set(x, rang.get(x) + sens); };

  for (let tour = 0, bouge = true; bouge && tour < TOURS; tour++) {
    bouge = false;
    for (const sens of [1, -1]) {
      for (const n of noeuds) {
        const lot = bloc(n, sens), devant = sortants(lot, sens), derriere = sortants(lot, -sens);
        // à égalité, on descend : les écarts restent chez les ancêtres
        if (devant > derriere || (sens > 0 && devant && devant === derriere)) { deplacer(lot, sens); bouge = true; }
      }
    }
    for (const n of noeuds) {
      const lot = soude(n), ecart = sortants(lot, -1) - sortants(lot, 1);
      if (ecart) { deplacer(lot, ecart > 0 ? -1 : 1); bouge = true; }
    }
  }
}

/** ids : les personnes ; familles : [{ parents, enfants }]. Rend Map id → rangée, 0 en haut. */
export function calculerRangees(ids, familles) {
  const g = graphe(ids, familles);
  const rang = auPlusHaut(g);
  resserrer(g, rang);
  // chaque famille sans lien avec les autres repart de la première rangée
  const sommet = new Map();
  for (const n of g.noeuds) {
    if (sommet.has(n)) continue;
    const lot = atteints([n], x => [...g.haut.get(x), ...g.bas.get(x)]);
    const min = Math.min(...[...lot].map(x => rang.get(x)));
    for (const x of lot) sommet.set(x, min);
  }
  return new Map(ids.map(id => [id, rang.get(g.de(id)) - sommet.get(g.de(id))]));
}
