/**
 * « Arbre 3 » : chaque zone est un bloc rigide qui s'emboîte contre les autres
 * selon son contour, rangée par rangée. Puis les blocs, et les sous-arbres
 * entiers, glissent pour raccourcir les liens. L'ordre d'une rangée ne change
 * jamais : deux lignées ne se mêlent pas.
 */
const PASSES = 30;

const mediane = l => {
  const t = [...l].sort((a, b) => a - b), m = t.length >> 1;
  return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2;
};

/** La clé d'une zone commence par le chemin de chacun des sous-arbres qui la contiennent. */
function groupes(cles) {
  const tous = new Map(cles.map(c => [c, [c]]));
  for (const c of cles) {
    for (let n = 1; n < c.length; n++) {
      const chemin = c.slice(0, n);
      if (!tous.has(chemin)) tous.set(chemin, cles.filter(x => x.startsWith(chemin)));
    }
  }
  return [...tous.values()].map(l => new Set(l));
}

/** Entre deux voisins de zones différentes : `vers` reste à au moins `min` de `de`. */
function contraintes(rangees, local, zone, ecart) {
  return rangees.flatMap(rangee => {
    const l = rangee.flat();
    return l.slice(1).flatMap((b, i) => {
      const a = l[i];
      return zone.get(a) === zone.get(b) ? [] : [{ de: zone.get(a), vers: zone.get(b), min: local.get(a) - local.get(b) + ecart(a, b) }];
    });
  });
}

/** Au plus serré à gauche : chaque zone contre le contour de celles qui la précèdent. */
function emboiter(cles, regles) {
  const decalage = new Map();
  for (const c of cles) {
    decalage.set(c, regles.filter(r => r.vers === c).reduce((max, r) => Math.max(max, decalage.get(r.de) + r.min), 0));
  }
  return decalage;
}

/** Glisse un groupe de zones vers la longueur médiane de ses liens sortants, sans rien chevaucher. */
function glisser(groupe, decalage, regles, liens, position) {
  const voulu = [];
  for (const [a, b] of liens) {
    if (groupe.has(a.zone) !== groupe.has(b.zone)) voulu.push(groupe.has(a.zone) ? position(b) - position(a) : position(a) - position(b));
  }
  if (!voulu.length) return;
  let bas = -Infinity, haut = Infinity;
  for (const r of regles) {
    const jeu = decalage.get(r.vers) - decalage.get(r.de) - r.min;
    if (groupe.has(r.vers) && !groupe.has(r.de)) bas = Math.max(bas, -jeu);
    if (groupe.has(r.de) && !groupe.has(r.vers)) haut = Math.min(haut, jeu);
  }
  const pas = Math.min(haut, Math.max(bas, mediane(voulu)));
  if (Math.abs(pas) > 0.5) for (const c of groupe) decalage.set(c, decalage.get(c) + pas);
}

/**
 * rangees : des listes de blocs, zone après zone ; local : id → x dans sa zone ;
 * voisins : id → [ids] ; ecart(a, b) : la place à garder. Rend id → x.
 */
export function emboiterZones({ rangees, local, zone, voisins, ecart }) {
  const cles = [...new Set(rangees.flat(2).map(id => zone.get(id)))].sort();
  const regles = contraintes(rangees, local, zone, ecart), decalage = emboiter(cles, regles);
  const point = id => ({ zone: zone.get(id), x: local.get(id) });
  const liens = [...voisins].flatMap(([a, l]) => l.map(b => [point(a), point(b)])).filter(([a, b]) => a.zone !== b.zone);
  const position = p => p.x + decalage.get(p.zone);
  const tous = groupes(cles);
  for (let passe = 0; passe < PASSES; passe++) for (const groupe of tous) glisser(groupe, decalage, regles, liens, position);
  return new Map(rangees.flat(2).map(id => [id, local.get(id) + decalage.get(zone.get(id))]));
}
