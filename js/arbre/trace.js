/**
 * « Arbre 3 » : les liens à angles droits, et les petits ponts là où deux liens
 * de familles différentes se croisent (jamais un faux point de jonction).
 */
import { allocateTracks } from './routage.js';

const SOUS_FICHES = 10;                   // la première voie des couples
export const VOIE_COUPLE = 8;
const PONT = 4;
const ENTRE_DEPARTS = 10;                 // deux unions d'une même personne

const milieu = n => n.x + n.width / 2;
const chemin = points => points.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ');

/** D'où part le trait de `p` vers son union `u` : un départ par union. */
function depart(p, u, unions) {
  const siennes = unions.filter(x => x.partnerNodes.some(n => n.id === p.id)).sort((a, b) => a.x - b.x);
  return milieu(p) + (siennes.findIndex(x => x.id === u.id) - (siennes.length - 1) / 2) * ENTRE_DEPARTS;
}

/** La voie de chaque couple, sous la rangée des parents ; `nombre` : la plus chargée. */
export function voiesCouples(unions) {
  const parRang = new Map();
  for (const u of unions) {
    if (!u.partnerNodes.length) continue;
    const xs = [u.x, ...u.partnerNodes.map(p => depart(p, u, unions))];
    parRang.set(u.generation, [...parRang.get(u.generation) ?? [], { id: u.id, start: Math.min(...xs), end: Math.max(...xs) }]);
  }
  const voies = new Map();
  let nombre = 0;
  for (const liste of parRang.values()) {
    const { assignments, count } = allocateTracks(liste, 6);
    assignments.forEach((v, id) => voies.set(id, v));
    nombre = Math.max(nombre, count);
  }
  return { voies, nombre };
}

/** `colonne(cle)` : l'abscisse libre réservée à un lien qui saute des rangées. */
export function traits(fiches, unions, voies, colonne) {
  const liste = Object.values(unions), bas = new Map();
  for (const n of Object.values(fiches)) bas.set(n.generation, Math.max(bas.get(n.generation) ?? -Infinity, n.y + n.height));
  const edges = [];
  const relier = (u, sourceId, targetId, points, couple) =>
    edges.push({ id: `${sourceId}>${targetId}`, sourceId, targetId, union: u.id, couple, pathD: chemin(points) });
  for (const u of liste) {
    u.y = u.partnerNodes.length ? bas.get(u.generation) + SOUS_FICHES + (voies.get(u.id) ?? 0) * VOIE_COUPLE : u.busCoord - SOUS_FICHES;
    for (const p of u.partnerNodes) {
      const x = depart(p, u, liste), via = colonne(`${p.id} ${u.id}`);
      const sous = bas.get(p.generation) + SOUS_FICHES / 2;
      const detour = via === undefined ? [] : [[x, sous], [via, sous], [via, u.y]];
      relier(u, p.id, u.id, [[x, p.y + p.height], ...(detour.length ? detour : [[x, u.y]]), [u.x, u.y]], true);
    }
    for (const c of u.childrenNodes) {
      const via = colonne(`${u.id} ${c.id}`), haut = c.y - 2 * PONT;
      const fin = via === undefined ? [[milieu(c), u.busCoord]] : [[via, u.busCoord], [via, haut], [milieu(c), haut]];
      relier(u, u.id, c.id, [[u.x, u.y], [u.x, u.busCoord], ...fin, [milieu(c), c.y]], false);
    }
  }
  return edges;
}

const points = d => [...d.matchAll(/[ML] (\S+) (\S+)/g)].map(m => [Number(m[1]), Number(m[2])]);

/** Là où un montant coupe la barre d'une autre famille, il l'enjambe. Rend le nombre de ponts. */
export function ponter(edges) {
  const barres = [];
  for (const e of edges) {
    const p = points(e.pathD);
    for (let i = 1; i < p.length; i++) if (p[i][1] === p[i - 1][1]) barres.push({ y: p[i][1], a: Math.min(p[i][0], p[i - 1][0]), z: Math.max(p[i][0], p[i - 1][0]), union: e.union });
  }
  const faits = new Set();
  for (const e of edges) {
    const p = points(e.pathD);
    let d = `M ${p[0][0]} ${p[0][1]}`;
    for (let i = 1; i < p.length; i++) {
      const [x, y] = p[i], [x0, y0] = p[i - 1], sens = Math.sign(y - y0);
      if (x === x0 && sens) {
        const coupes = barres.filter(b => b.union !== e.union && x > b.a + PONT && x < b.z - PONT && b.y > Math.min(y, y0) + PONT && b.y < Math.max(y, y0) - PONT);
        for (const h of [...new Set(coupes.map(b => b.y))].sort((a, b) => sens * (a - b))) {
          d += ` L ${x} ${h - sens * PONT} A ${PONT} ${PONT} 0 0 ${sens > 0 ? 1 : 0} ${x} ${h + sens * PONT}`;
          faits.add(`${e.union} ${x} ${h}`);
          e.hasHop = true;
        }
      }
      d += ` L ${x} ${y}`;
    }
    e.pathD = d;
  }
  return faits.size;
}
