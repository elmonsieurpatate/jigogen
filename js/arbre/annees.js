/**
 * Les années de naissance, estimées d'après les proches quand elles manquent, et
 * les générations comptées de proche en proche (pour les vues Temps et 3D).
 */
import { moyenne } from './mesures.js';

const ECART = 28;                         // entre un parent et son enfant

/**
 * Depuis la personne la plus reliée de chaque famille : un conjoint est à la
 * même hauteur, un parent au-dessus, un enfant au-dessous. Le premier lien qui
 * atteint quelqu'un gagne.
 */
export function generations({ ids, unions, enCouple, origines }) {
  const gen = new Map(), familles = [];
  const poids = id => enCouple.get(id).length + origines.get(id).length;
  for (const depart of [...ids].sort((a, b) => poids(b) - poids(a))) {
    if (gen.has(depart)) continue;
    const famille = [depart];
    const poser = (id, g, suite) => { if (id && !gen.has(id)) { gen.set(id, g); suite.push(id); famille.push(id); } };
    gen.set(depart, 0);
    for (let front = [depart]; front.length;) {
      for (let i = 0; i < front.length; i++) for (const u of enCouple.get(front[i])) for (const c of u.par) poser(c, gen.get(front[i]), front);
      const suite = [];
      for (const id of front) {
        for (const u of origines.get(id)) for (const p of u.par) poser(p, gen.get(id) - 1, suite);
        for (const u of enCouple.get(id)) for (const e of u.enf) poser(e, gen.get(id) + 1, suite);
      }
      front = suite;
    }
    familles.push(famille);
  }
  return { gen, familles: familles.length > 1 ? familles : [], unions };
}

export function estimer({ ids, unions }, naissance) {
  const annee = new Map(ids.filter(id => naissance(id)).map(id => [id, naissance(id)]));
  const connue = l => l.map(id => annee.get(id)).filter(Boolean);
  for (let change = true, tour = 0; change && tour <= ids.length; tour++) {
    change = false;
    const poser = (id, an) => { if (!annee.has(id)) { annee.set(id, an); change = true; } };
    for (const u of unions) {
      const parents = connue(u.par), enfants = connue(u.enf);
      if (parents.length) u.enf.forEach(e => poser(e, Math.round(moyenne(parents) + ECART)));
      if (enfants.length) u.par.forEach(p => poser(p, Math.round(moyenne(enfants) - ECART)));
      if (u.par.length === 2) for (const [a, b] of [u.par, [...u.par].reverse()]) if (annee.has(a)) poser(b, annee.get(a));
    }
  }
  return annee;
}

/** Les familles sans lien entre elles sont recalées d'après leurs années. */
export function aligner({ gen, familles }, annee) {
  const parRang = new Map();
  for (const [id, an] of annee) parRang.set(gen.get(id), [...parRang.get(gen.get(id)) ?? [], an]);
  const [premier, ...autres] = familles;
  if (!premier) return gen;
  const origine = l => l.filter(id => annee.has(id)).map(id => annee.get(id) - gen.get(id) * ECART);
  const reference = origine(premier);
  if (!reference.length) return gen;
  for (const famille of autres) {
    const siennes = origine(famille);
    if (!siennes.length) continue;
    const decalage = Math.round((moyenne(siennes) - moyenne(reference)) / ECART);
    for (const id of famille) gen.set(id, gen.get(id) + decalage);
  }
  return gen;
}

/** Qui reste sans année prend celle de sa génération. */
export function completer({ ids }, gen, annee) {
  const parRang = new Map();
  for (const [id, an] of annee) parRang.set(gen.get(id), [...parRang.get(gen.get(id)) ?? [], an]);
  const rangs = [...parRang].map(([g, l]) => [g, moyenne(l)]).sort((a, b) => a[0] - b[0]);
  if (!rangs.length) return annee;
  const [g0, a0] = rangs[0], [g1, a1] = rangs.at(-1);
  const pente = g1 === g0 ? ECART : Math.max(15, Math.min(40, (a1 - a0) / (g1 - g0)));
  for (const id of ids) if (!annee.has(id)) annee.set(id, Math.round(a0 + (gen.get(id) - g0) * pente));
  return annee;
}

/** En 3D, les étages suivent les générations et non les couples de cousins. */
export function rangsDuTemps(f, naissance) {
  const g = generations(f), nees = estimer(f, naissance);
  const gen = aligner(g, nees);
  completer(f, gen, nees);
  for (let passe = 0, change = true; change && passe < 4; passe++) {
    change = false;
    for (const { par } of f.unions) {
      if (par.length < 2) continue;
      const haut = Math.min(...par.map(p => gen.get(p)));
      for (const p of par) if (gen.get(p) !== haut) { gen.set(p, haut); change = true; }
    }
  }
  return { rang: new Map(f.ids.map(id => [id, gen.get(id) - gen.get(f.sujet)])), nees };
}
