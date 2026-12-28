/**
 * Plus c'est petit, plus le dessin est lisible : liens courts, fratries qui ne
 * se recouvrent pas, couples serrés, personne centrale pas au bord, et en
 * « Arbre » le moins de croisements possible.
 */
import { moyenne } from './mesures.js';

const sens = (ax, ay, bx, by, x, y) => Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));

function croisements(traits) {
  let n = 0;
  for (let i = 0; i < traits.length; i++) {
    const [a, b, c, d, u] = traits[i];
    for (let j = i + 1; j < traits.length; j++) {
      const [e, f, g, h, v] = traits[j];
      if (u === v || Math.max(b, f) >= Math.min(d, h) || Math.max(e, g) < Math.min(a, c) || Math.max(a, c) < Math.min(e, g)) continue;
      if (sens(a, b, c, d, e, f) * sens(a, b, c, d, g, h) < 0 && sens(e, f, g, h, a, b) * sens(e, f, g, h, c, d) < 0) n++;
    }
  }
  return n;
}

/** La barre de chaque fratrie, par rangée d'enfants, et la longueur des liens. */
function fratries(x, { unions, rang }) {
  const barres = [], traits = [];
  let longueur = 0;
  for (const u of unions) {
    if (!u.par.length || !u.enf.length) continue;
    const milieu = moyenne(u.par.map(p => x.get(p))), y = Math.max(...u.par.map(p => rang.get(p)));
    const rangs = new Map();
    for (const e of u.enf) {
      const ex = x.get(e), g = rang.get(e);
      longueur += Math.abs(ex - milieu);
      traits.push([milieu, y, ex, g, u]);
      const b = rangs.get(g) ?? { g, milieu, a: milieu, z: milieu, xs: [] };
      b.a = Math.min(b.a, ex);
      b.z = Math.max(b.z, ex);
      b.xs.push(ex);
      rangs.set(g, b);
    }
    barres.push(...rangs.values());
  }
  return { barres, traits, longueur };
}

export function cout(x, contexte) {
  const { barres, traits, longueur } = fratries(x, contexte);
  let total = longueur;
  for (let i = 0; i < barres.length; i++) {
    const p = barres[i];
    total += (p.z - p.a) * 0.5;
    for (let j = i + 1; j < barres.length; j++) {
      const q = barres[j];
      const commun = p.g === q.g ? Math.min(p.z, q.z) - Math.max(p.a, q.a) : 0;
      if (commun <= 0) continue;
      total += commun * 3;
      for (const a of p.xs) for (const b of q.xs) if ((p.milieu - q.milieu) * (a - b) < 0) total += 1500;
    }
  }
  for (const u of contexte.unions) if (u.par.length === 2) total += Math.abs(x.get(u.par[0]) - x.get(u.par[1])) * 2;
  if (contexte.axe) total += croisements(traits) * 700;
  let min = Infinity, max = -Infinity;
  for (const id of contexte.ids) { min = Math.min(min, x.get(id)); max = Math.max(max, x.get(id)); }
  const ici = x.get(contexte.sujet);
  return total + Math.max(0, Math.max(ici - min, max - ici) - 1.8 * Math.min(ici - min, max - ici)) * 5;
}
