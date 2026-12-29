/**
 * « Arbre 2 » : le dessin de « Force » avec une seule règle en plus, les parents
 * toujours au-dessus de leurs enfants. Pas de lignes de génération : chacun
 * monte ou descend comme il veut tant que cet ordre est respecté.
 */
export const ETAGE = 170;                 // d'une génération à l'autre, au départ
const SOUS = 45;                          // un losange sous chacun de ses parents
const DESSOUS = 85;                       // un enfant sous le losange
const RAPPEL = 0.04;                      // retient chacun près de sa génération

const ecart = l => (l.conjoint ? SOUS : DESSOUS);

/** La force à ajouter à la simulation : écarte ceux qui sont dans le mauvais ordre. */
export function pente(d3, simulation, liens, y) {
  return simulation
    .force('generation', d3.forceY(n => y.get(n.id)).strength(RAPPEL))
    .force('pente', () => {
      for (const l of liens) {          // d3 a remplacé les identifiants par les nœuds
        const manque = ecart(l) - (l.target.y + l.target.vy - l.source.y - l.source.vy);
        if (manque <= 0) continue;
        l.source.vy -= manque / 2;
        l.target.vy += manque / 2;
      }
    });
}

/** Ce que la simulation n'a pas tout à fait tenu : on fait descendre les retardataires. */
export function ranger(places, liens) {
  const ou = new Map(places.map(n => [n.id, n]));
  for (let tour = 0, bouge = true; bouge && tour < places.length; tour++) {
    bouge = false;
    for (const l of liens) {
      const bas = ou.get(l.source).y + ecart(l), n = ou.get(l.target);
      if (n.y < bas - 0.01) { n.y = bas; bouge = true; }
    }
  }
  return places;
}
