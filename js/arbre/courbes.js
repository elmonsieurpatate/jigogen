/**
 * Les courbes de filiation. Une courbe qui passe derrière la carte de quelqu'un
 * d'autre ferait croire que c'est son enfant : on la contourne.
 */
const ECART = 3;                          // frôler une carte, c'est la traverser
const PAS = 48;                           // points testés le long d'un morceau
const PLIS = [0.7, 0.85, 0.3, 0.95, 0.15];
const POIGNEES = [0.5, 0.2, 0.8, 0, 1, -0.3, 1.3];
const DECALAGES = [0, -60, 60, -130, 130];

/** Un chemin est une liste de cubiques : [départ, poignée, poignée, arrivée]. */
const enS = ([sx, sy], [tx, ty], pli) => [[[sx, sy], [sx, pli], [tx, pli], [tx, ty]]];

/** Descendre par un couloir libre : courbe, segment droit, courbe. */
const parCouloir = (s, t, x, haut, bas) => [
  ...enS(s, [x, haut], (s[1] + haut) / 2), [[x, haut], [x, haut], [x, bas], [x, bas]], ...enS([x, bas], t, (bas + t[1]) / 2)];

function point([p0, p1, p2, p3], t, axe) {
  const u = 1 - t;
  return u * u * u * p0[axe] + 3 * u * u * t * p1[axe] + 3 * u * t * t * p2[axe] + t * t * t * p3[axe];
}

function traverse(cubique, carte) {
  for (let i = 0; i <= PAS; i++) {
    const x = point(cubique, i / PAS, 0), y = point(cubique, i / PAS, 1);
    if (x > carte.x0 - ECART && x < carte.x1 + ECART && y > carte.y0 - ECART && y < carte.y1 + ECART) return true;
  }
  return false;
}

/** Combien de cartes un chemin traverse. */
const gene = (chemin, cartes) => cartes.filter(c => chemin.some(m => traverse(m, c))).length;

const arrondi = ([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`;
const enSvg = chemin => chemin.reduce((d, [, a, b, fin]) => `${d}C${arrondi(a)} ${arrondi(b)} ${arrondi(fin)}`, `M${arrondi(chemin[0][0])}`);

/** Les autres formes à essayer, de la moins déformée à la plus tordue. */
function* variantes(s, t, obstacles, origine) {
  for (const f of PLIS) yield enS(s, t, s[1] + f * (t[1] - s[1]));
  // une autre courbe d'un seul tenant
  const dy = t[1] - s[1], formes = [];
  for (const a of POIGNEES) for (const b of POIGNEES) for (const da of DECALAGES) for (const db of DECALAGES) {
    formes.push({ ecart: (Math.abs(a - 0.5) + Math.abs(b - 0.5)) * 100 + Math.abs(da) + Math.abs(db),
      chemin: [[s, [s[0] + da, s[1] + a * dy], [t[0] + db, s[1] + b * dy], t]] });
  }
  for (const f of formes.sort((p, q) => p.ecart - q.ecart)) yield f.chemin;
  // sinon passer à côté des cartes qui gênent
  const bloquent = obstacles.filter(c => gene(origine, [c]));
  const haut = Math.max(Math.min(s[1], t[1]) + 4, Math.min(...bloquent.map(c => c.y0)) - 10);
  const bas = Math.min(Math.max(s[1], t[1]) - 4, Math.max(...bloquent.map(c => c.y1)) + 10);
  const detour = x => Math.abs(x - s[0]) + Math.abs(x - t[0]);
  const couloirs = [t[0], s[0], ...obstacles.flatMap(c => [c.x0 - 8, c.x1 + 8])].sort((a, b) => detour(a) - detour(b));
  for (const x of couloirs.slice(0, 60)) yield parCouloir(s, t, x, haut, bas);
}

/**
 * s : l'union [x, y] ; t : l'enfant [x, y] ; pli : la hauteur du S d'origine ;
 * cartes : à ne pas traverser. Rend le tracé SVG d'un détour, ou null quand le
 * S d'origine convient ou que rien n'est mieux.
 */
export function contourner(s, t, pli, cartes) {
  const x0 = Math.min(s[0], t[0]) - 400, x1 = Math.max(s[0], t[0]) + 400;
  const y0 = Math.min(s[1], t[1]) - 40, y1 = Math.max(s[1], t[1]) + 40;
  const obstacles = cartes.filter(c => c.x1 > x0 && c.x0 < x1 && c.y1 > y0 && c.y0 < y1);
  const origine = enS(s, t, pli);
  let moindre = gene(origine, obstacles), choix = null;
  if (!moindre) return null;
  for (const chemin of variantes(s, t, obstacles, origine)) {
    const g = gene(chemin, obstacles);
    if (g < moindre) { moindre = g; choix = chemin; }
    if (!g) break;
  }
  return choix && enSvg(choix);
}
