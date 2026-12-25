/**
 * La vue « Temps » : l'arbre, mais chacun à la hauteur de son année de
 * naissance. La disposition de l'arbre donne l'ordre de gauche à droite ; ici
 * on change la hauteur, puis on écarte les cartes qui se chevaucheraient.
 * Aucune dépendance au DOM ni à l'arbre.
 */

export const PX_PAR_AN = 6;

/**
 * gens : [{ id, x, annee }] ; unions : [{ id, parents: [id], enfants: [id] }].
 * Renvoie { pos: Map id → {x, y}, annee0 } où y = (année − annee0) × PX_PAR_AN.
 */
export function placerChronologie(gens, unions, { largeur, hauteur }) {
  const connues = gens.map(g => g.annee).filter(Number.isFinite);
  const annee0 = connues.length ? Math.min(...connues) : 1900;
  const pos = new Map();
  const poses = [];
  for (const g of [...gens].sort((a, b) => a.x - b.x)) {
    const y = (Number.isFinite(g.annee) ? g.annee - annee0 : 0) * PX_PAR_AN;
    let x = g.x;
    let gene;
    // la marge de 0,01 : « x + largeur - x » peut valoir un cheveu de moins que
    // la largeur, et la boucle ne finirait jamais
    while ((gene = poses.find(p => Math.abs(p.x - x) < largeur - 0.01 && Math.abs(p.y - y) < hauteur))) x = gene.x + largeur;
    const place = { x, y };
    poses.push(place);
    pos.set(g.id, place);
  }
  // le losange d'une union : sous le plus jeune des deux, au-dessus des enfants
  for (const u of unions) {
    const parents = u.parents.map(id => pos.get(id)).filter(Boolean);
    const enfants = u.enfants.map(id => pos.get(id)).filter(Boolean);
    const autour = parents.length ? parents : enfants;
    if (!autour.length) continue;
    let y = parents.length ? Math.max(...parents.map(p => p.y)) + hauteur : Math.min(...enfants.map(p => p.y)) - hauteur;
    const premier = Math.min(...enfants.map(p => p.y));
    if (parents.length && y > premier - hauteur / 2) y = Math.max(...parents.map(p => p.y)) + (premier - Math.max(...parents.map(p => p.y))) / 2;
    pos.set(u.id, { x: autour.reduce((s, p) => s + p.x, 0) / autour.length, y });
  }
  return { pos, annee0 };
}
