/** Tout ce qu'on atteint en suivant des voisins, départs compris. */
export function atteints(departs, voisins) {
  const vus = new Set(departs);
  for (const x of vus) for (const y of voisins(x)) vus.add(y);   // un Set grandit pendant qu'on le lit
  return vus;
}
