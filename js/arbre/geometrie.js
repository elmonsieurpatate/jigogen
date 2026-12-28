/** Ce qui gêne la lecture d'un réseau : liens qui se coupent, liens sous une carte. */
const cote = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
const apart = (a1, a2, b1, b2) => (b1 < a1 && b1 < a2 && b2 < a1 && b2 < a2) || (b1 > a1 && b1 > a2 && b2 > a1 && b2 > a2);
const extremites = (l, m) => l.a === m.a || l.a === m.b || l.b === m.a || l.b === m.b;

/** Deux liens sans carte commune se coupent-ils franchement ? */
export const croise = (l, m) => !extremites(l, m)
  && !apart(l.a.x, l.b.x, m.a.x, m.b.x) && !apart(l.a.y, l.b.y, m.a.y, m.b.y)    // vite écarté
  && cote(l.a, l.b, m.a) * cote(l.a, l.b, m.b) < 0 && cote(m.a, m.b, l.a) * cote(m.a, m.b, l.b) < 0;

/** Le lien passe-t-il sous la carte d'un tiers ? (découpage de Liang-Barsky) */
export function sousCarte({ a, b }, n) {
  if (n === a || n === b) return false;
  const x0 = n.x - n.w / 2, x1 = n.x + n.w / 2, y0 = n.y - n.h / 2, y1 = n.y + n.h / 2;
  if ((a.x < x0 && b.x < x0) || (a.x > x1 && b.x > x1) || (a.y < y0 && b.y < y0) || (a.y > y1 && b.y > y1)) return false;
  const dx = b.x - a.x, dy = b.y - a.y;
  const coins = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map(([x, y]) => dx * (y - a.y) - dy * (x - a.x));
  return !(coins.every(c => c > 0) || coins.every(c => c < 0));
}

export const recouvre = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

/** Le réseau sur lequel on mesure. noeuds : [{ id, x, y, w, h, carte }] ; liens : [[idA, idB]]. */
export function graphe(noeuds, liens) {
  const par = new Map(noeuds.map((d, i) => [d.id, { ...d, i, liens: [] }]));
  const g = { noeuds: [...par.values()], liens: [] };
  g.cartes = g.noeuds.filter(n => n.carte);
  for (const [a, b] of liens) {
    const l = { a: par.get(a), b: par.get(b), i: g.liens.length };
    if (!l.a || !l.b) continue;
    g.liens.push(l);
    l.a.liens.push(l);
    l.b.liens.push(l);
  }
  return reperer(g);
}

/**
 * Les nœuds ne bougent qu'à l'horizontale : deux éléments à des hauteurs
 * différentes ne se gêneront jamais. On note une fois pour toutes qui peut gêner qui.
 */
function reperer(g) {
  const haut = l => Math.min(l.a.y, l.b.y), bas = l => Math.max(l.a.y, l.b.y);
  for (const n of g.noeuds) { n.dessus = []; n.cotoie = g.noeuds.filter(m => m !== n && Math.abs(m.y - n.y) < (m.h + n.h) / 2); }
  for (const l of g.liens) {
    l.voisins = g.liens.filter(m => m !== l && haut(m) <= bas(l) && haut(l) <= bas(m) && !extremites(l, m));
    l.sous = g.cartes.filter(n => n !== l.a && n !== l.b && haut(l) <= n.y + n.h / 2 && bas(l) >= n.y - n.h / 2);
    for (const n of l.sous) n.dessus.push(l);
  }
  return g;
}

/** Pour chaque gêne, les cartes en cause. */
export function genes(g) {
  const liste = [];
  for (const l of g.liens) {
    for (const m of l.voisins) if (m.i > l.i && croise(l, m)) liste.push([l.a, l.b, m.a, m.b]);
    for (const n of l.sous) if (sousCarte(l, n)) liste.push([l.a, l.b, n]);
  }
  return liste;
}
