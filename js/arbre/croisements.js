/** Combien de liens d'un dessin se croisent : la mesure pour comparer les vues. */
const sens = (a, b, p) => Math.sign((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x));

/** `segments` : [[point, point]] ; deux liens partis d'un même point ne comptent pas. */
export function compterCroisements(segments) {
  const tries = segments.map(([a, b]) => (a.y <= b.y ? [a, b] : [b, a])).sort((s, t) => s[0].y - t[0].y);
  let n = 0;
  for (let i = 0; i < tries.length; i++) {
    const [a, b] = tries[i];
    for (let j = i + 1; j < tries.length && tries[j][0].y < b.y; j++) {
      const [c, d] = tries[j];
      if (a === c || b === d || a === d || b === c) continue;
      if (sens(a, b, c) * sens(a, b, d) < 0 && sens(c, d, a) * sens(c, d, b) < 0) n++;
    }
  }
  return n;
}

/**
 * Les croisements d'un dessin de famille. `losanges` suit l'ordre des unions ;
 * `detours` : les points par lesquels passe un lien qui ne va pas tout droit.
 */
export function croisementsDe(unions, noeuds, losanges, detours = new Map()) {
  const segments = [];
  unions.forEach((u, i) => {
    for (const p of u.par) segments.push([noeuds.get(p), losanges[i]]);
    for (const e of u.enf) {
      const chemin = [losanges[i], ...detours.get(`${u.id} ${e}`) ?? [], noeuds.get(e)];
      for (let k = 1; k < chemin.length; k++) segments.push([chemin[k - 1], chemin[k]]);
    }
  });
  return compterCroisements(segments);
}
