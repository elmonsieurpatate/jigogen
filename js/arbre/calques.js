/**
 * Les calques : les personnes d'une génération (calque pair), puis les losanges
 * sous elles (calque impair). Chaque calque est une liste ordonnée.
 */
import { moyenne } from './mesures.js';

const BALAYAGES = 6;

export function calquesDe(f, suite, secteur) {
  const calque = new Map(), voisins = new Map();
  for (const id of f.ids) calque.set(id, 2 * f.rang.get(id));
  for (const u of f.unions) {
    const g = u.par.length ? Math.max(...u.par.map(p => f.rang.get(p))) : Math.min(...u.enf.map(e => f.rang.get(e))) - 1;
    calque.set(u.id, 2 * g + 1);
  }
  // un mariage tire plus fort qu'une filiation : le couple ne se défait pas
  const lier = (a, b, poids) => {
    for (const [x, y] of [[a, b], [b, a]]) voisins.set(x, [...voisins.get(x) ?? [], [y, poids]]);
  };
  for (const u of f.unions) {
    for (const p of u.par) lier(p, u.id, 3);
    for (const e of u.enf) lier(u.id, e, 1);
    if (u.par.length === 2) lier(u.par[0], u.par[1], 2);
  }
  const rangs = [...new Set(calque.values())].sort((a, b) => a - b);
  const calques = new Map(rangs.map(n => [n, []]));
  for (const [id, n] of calque) calques.get(n).push(id);
  for (const [n, l] of calques) l.sort((a, b) => (n % 2 ? 0 : secteur(a) - secteur(b)) || suite.get(a) - suite.get(b));
  return { calques, rangs, calque, voisins };
}

/** Trie chaque calque d'après la place des voisins dans le calque précédent. */
export function balayer({ calques, rangs, calque, voisins }, { menageDe, suite, secteur }) {
  const place = new Map();
  const noter = n => calques.get(n).forEach((id, i) => place.set(id, i));
  rangs.forEach(noter);
  const premier = id => Math.min(...menageDe.get(id).map(m => suite.get(m)));
  const depart = id => (menageDe.has(id) ? premier(id) : suite.get(id));
  const rangMenage = id => menageDe.get(id)?.indexOf(id) ?? 0;

  for (let passe = 0; passe < BALAYAGES; passe++) {
    const ordre = passe % 2 ? [...rangs].reverse() : rangs;
    for (let i = 1; i < ordre.length; i++) {
      const n = ordre[i], avant = ordre[i - 1], l = calques.get(n);
      const vise = new Map();
      for (const id of l) {
        const pres = (voisins.get(id) ?? []).filter(([v]) => calque.get(v) === avant);
        if (pres.length) vise.set(id, moyenne(pres.map(([v]) => place.get(v))));
      }
      if (!(n % 2)) {                       // un ménage vise d'un seul bloc
        const parMenage = new Map();
        for (const id of l) if (vise.has(id)) parMenage.set(menageDe.get(id), [...parMenage.get(menageDe.get(id)) ?? [], vise.get(id)]);
        for (const id of l) if (parMenage.has(menageDe.get(id))) vise.set(id, moyenne(parMenage.get(menageDe.get(id))));
      }
      let dernier = -1;                     // sans voisin : après celui qui précède
      for (const id of l) {
        if (vise.has(id)) dernier = vise.get(id);
        else vise.set(id, dernier + 1e-6);
      }
      l.sort((a, b) => (n % 2 ? 0 : secteur(a) - secteur(b)) || vise.get(a) - vise.get(b)
        || depart(a) - depart(b) || rangMenage(a) - rangMenage(b) || suite.get(a) - suite.get(b));
      noter(n);
    }
  }
}
