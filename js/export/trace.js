/** Un attribut « d » de SVG en segments absolus : M, L, C et Z seulement. */
const PRISE = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 };

export function segments(d) {
  const mots = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+)(?:e-?\d+)?/g) ?? [];
  const sortie = [];
  let i = 0, commande = '', x = 0, y = 0, departX = 0, departY = 0;
  while (i < mots.length) {
    if (/[a-zA-Z]/.test(mots[i])) commande = mots[i++];
    const C = commande.toUpperCase(), relatif = commande !== C;
    if (!(C in PRISE)) throw new Error(`Tracé non pris en charge : ${commande}`);
    const v = mots.slice(i, i + PRISE[C]).map(Number);
    i += PRISE[C];
    const X = a => (relatif ? x + a : a), Y = a => (relatif ? y + a : a);
    if (C === 'Z') { sortie.push(['Z']); x = departX; y = departY; continue; }
    if (C === 'M') {
      x = departX = X(v[0]);
      y = departY = Y(v[1]);
      sortie.push(['M', x, y]);
      commande = relatif ? 'l' : 'L';
    } else if (C === 'C') {
      const p = [X(v[0]), Y(v[1]), X(v[2]), Y(v[3]), X(v[4]), Y(v[5])];
      sortie.push(['C', ...p]);
      [x, y] = p.slice(4);
    } else if (C === 'Q') {                     // en cubique : la seule courbe du PDF
      const cx = X(v[0]), cy = Y(v[1]), fx = X(v[2]), fy = Y(v[3]);
      sortie.push(['C', x + (cx - x) * 2 / 3, y + (cy - y) * 2 / 3, fx + (cx - fx) * 2 / 3, fy + (cy - fy) * 2 / 3, fx, fy]);
      x = fx; y = fy;
    } else {
      x = C === 'V' ? x : X(v[0]);
      y = C === 'H' ? y : Y(v[C === 'V' ? 0 : 1]);
      sortie.push(['L', x, y]);
    }
  }
  return sortie;
}

const K = 0.5523;                               // la courbe qui imite un quart de cercle
export const cercle = (cx, cy, r) => [['M', cx + r, cy],
  ['C', cx + r, cy + r * K, cx + r * K, cy + r, cx, cy + r], ['C', cx - r * K, cy + r, cx - r, cy + r * K, cx - r, cy],
  ['C', cx - r, cy - r * K, cx - r * K, cy - r, cx, cy - r], ['C', cx + r * K, cy - r, cx + r, cy - r * K, cx + r, cy], ['Z']];

export function rectangle(x, y, l, h, r = 0) {
  if (!r) return [['M', x, y], ['L', x + l, y], ['L', x + l, y + h], ['L', x, y + h], ['Z']];
  const k = r * (1 - K), d = x + l, b = y + h;
  return [['M', x + r, y], ['L', d - r, y], ['C', d - k, y, d, y + k, d, y + r], ['L', d, b - r], ['C', d, b - k, d - k, b, d - r, b],
    ['L', x + r, b], ['C', x + k, b, x, b - k, x, b - r], ['L', x, y + r], ['C', x, y + k, x + k, y, x + r, y], ['Z']];
}
