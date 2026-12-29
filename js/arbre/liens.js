/**
 * Ce qui relie les cartes : les traits des couples, les barres des fratries et
 * les courbes vers les enfants (qui contournent les cartes sur leur passage).
 */
import { contourner } from './courbes.js';
import { CARTE, COL, PHOTO, RANG } from './mesures.js';

const SOUS = 0.24 * RANG;                 // le premier losange sous ses parents
const BARRE = 48;                         // la barre au-dessus des enfants
const VOIE = 20;

/** La hauteur de la barre de chaque fratrie : des voies distinctes si elles se recouvrent. */
function barres(unions, places) {
  const lignes = new Map(), hauteurs = new Map();
  for (const u of unions) {
    for (const e of u.enf) {
      const { x, y } = places.get(e), m = places.get(u.id);
      const l = lignes.get(y) ?? new Map();
      const b = l.get(u) ?? { u, x0: m.x, x1: m.x };
      b.x0 = Math.min(b.x0, x);
      b.x1 = Math.max(b.x1, x);
      lignes.set(y, l.set(u, b));
    }
  }
  for (const [y, l] of lignes) {
    const fins = [], liste = [...l.values()].sort((a, b) => a.x0 - b.x0);
    for (const b of liste) {
      let voie = fins.findIndex(fin => fin + 24 < b.x0);
      if (voie < 0) voie = fins.length;
      fins[voie] = b.x1;
      b.voie = voie;
    }
    const bas = y - BARRE, toit = Math.max(...liste.map(b => places.get(b.u.id).y + 14));
    const pas = fins.length > 1 ? Math.max(7, Math.min(VOIE, (bas - toit) / (fins.length - 1))) : 0;
    for (const b of liste) hauteurs.set(`${b.u.id} ${y}`, Math.max(bas - b.voie * pas, places.get(b.u.id).y + 14));
  }
  return hauteurs;
}

/**
 * Le trait d'un mariage : direct entre voisins ; à des hauteurs différentes,
 * droit puis vertical ; lointain, il passe sous la rangée.
 */
function mariage(p, m) {
  const memeRang = Math.abs(m.y - p.y) < 1;
  if (Math.abs(m.x - p.x) <= COL * (memeRang ? 1.2 : 0.75)) return memeRang ? `M${p.x} ${p.y}L${m.x} ${m.y}` : `M${p.x} ${p.y}H${m.x}V${m.y}`;
  return `M${p.x} ${p.y}V${memeRang ? p.y + SOUS : m.y}H${m.x}V${m.y}`;
}

/** `barre` : false pour la vue Temps, où les barres n'ont plus de sens. */
export function liens(unions, places, ids, { barre = true, photos = new Set() } = {}) {
  const hauteurs = barre ? barres(unions, places) : new Map();
  const cartes = ids.map(id => {
    const p = places.get(id);
    return { id, x0: p.x - CARTE.l / 2, x1: p.x + CARTE.l / 2, y0: p.y - CARTE.h / 2 - (photos.has(id) ? PHOTO : 0), y1: p.y + CARTE.h / 2 };
  });
  const couples = [], filiations = [], losanges = [], bouts = { couples: [], filiations: [] };
  for (const u of unions) {
    const m = places.get(u.id);
    for (const p of u.par) { couples.push(mariage(places.get(p), m)); bouts.couples.push([p, u.id]); }
    for (const e of u.enf) {
      bouts.filiations.push([u.id, e]);
      const c = places.get(e);
      const my = hauteurs.get(`${u.id} ${c.y}`) ?? (m.y + c.y) / 2;
      const autres = cartes.filter(k => k.id !== e && !u.par.includes(k.id));
      filiations.push(contourner([m.x, m.y], [c.x, c.y], my, autres) ?? `M${m.x} ${m.y}C${m.x} ${my} ${c.x} ${my} ${c.x} ${c.y}`);
    }
    losanges.push({ id: u.id, x: m.x, y: m.y, divorce: u.divorce });
  }
  return { couples, filiations, losanges, bouts };
}
