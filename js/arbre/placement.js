/**
 * Les positions horizontales, l'ordre des calques étant fixé : chacun au plus
 * près de la moyenne pondérée de ses voisins, sans se chevaucher. Les conjoints
 * qui se suivent avancent d'un bloc.
 */
import { COL, ENTRE_FRATRIES, ENTRE_LIGNEES, MARQUE, moyenne } from './mesures.js';

const BORD = COL / 2;

/** Les voisins d'un même ménage, réunis en blocs. */
export function blocs(liste, pair, menageDe) {
  const sortie = [];
  for (const id of liste) {
    const dernier = sortie.at(-1);
    if (pair && dernier && menageDe.get(dernier[0]) === menageDe.get(id)) dernier.push(id);
    else sortie.push([id]);
  }
  return sortie;
}

/** L'écart à garder avant chaque bloc : plus large entre familles et lignées. */
export function ecarts(liste, pair, { origines, lignee }) {
  return liste.map((bloc, i) => {
    const base = pair ? COL : MARQUE;
    if (!i || !pair) return base;
    const a = liste[i - 1].at(-1), b = bloc[0];
    const fa = origines.get(a)[0], fb = origines.get(b)[0];
    const lignees = lignee.has(a) && lignee.has(b) && lignee.get(a) !== lignee.get(b);
    return base + (fa && fb && fa !== fb ? ENTRE_FRATRIES : 0) + (lignees ? ENTRE_LIGNEES : 0);
  });
}

/** « Arbre » : les parents sur l'axe, chaque lignée de son côté. */
function bornes(bloc, { axe, secteur }) {
  const [pere, mere] = axe.map(p => bloc.indexOf(p));
  if (pere >= 0 || mere >= 0) {
    let x = BORD - mere * COL;
    if (pere >= 0) x = mere >= 0 ? -(pere + mere) / 2 * COL : -BORD - pere * COL;
    return [x, x];
  }
  const s = secteur(bloc[0]);
  if (s < 0) return [-Infinity, -BORD - (bloc.length - 1) * COL];
  return s > 0 ? [BORD, Infinity] : [-Infinity, Infinity];
}

/**
 * Serre des blocs autour des positions voulues. Tassés depuis chaque bout puis
 * moyennés, pour ne pas tout pousser d'un même côté.
 */
export function serrer(largeurs, vises, ecart, limites) {
  const n = largeurs.length, bas = [], haut = [];
  const pas = i => largeurs[i - 1] + ecart[i];
  for (let i = 0; i < n; i++) bas[i] = i ? Math.max(vises[i], bas[i - 1] + pas(i)) : vises[i];
  for (let i = n - 1; i >= 0; i--) haut[i] = i < n - 1 ? Math.min(vises[i], haut[i + 1] - pas(i + 1)) : vises[i];
  const x = bas.map((v, i) => (v + haut[i]) / 2);
  for (let i = 1; i < n; i++) x[i] = Math.max(x[i], x[i - 1] + pas(i));
  if (!limites) return x;
  for (let i = 0; i < n; i++) x[i] = Math.min(limites[i][1], Math.max(x[i], limites[i][0], i ? x[i - 1] + pas(i) : -Infinity));
  for (let i = n - 2; i >= 0; i--) x[i] = Math.min(x[i], x[i + 1] - pas(i + 1));
  return x;
}

function poserCalque(n, x, dessin, contexte) {
  const pair = !(n % 2), ecart = pair ? COL : MARQUE;
  const liste = blocs(dessin.calques.get(n), pair, contexte.menageDe);
  if (!liste.length) return;
  const vises = liste.map(bloc => {
    let total = 0, poids = 0;
    bloc.forEach((id, i) => {
      for (const [v, w] of dessin.voisins.get(id) ?? []) {
        if (bloc.includes(v)) continue;
        total += (x.get(v) - i * ecart) * w;
        poids += w;
      }
    });
    return poids ? total / poids : x.get(bloc[0]);
  });
  const places = serrer(liste.map(b => (b.length - 1) * ecart), vises, ecarts(liste, pair, contexte),
    contexte.axe && pair && liste.map(b => bornes(b, contexte)));
  liste.forEach((bloc, i) => bloc.forEach((id, k) => x.set(id, places[i] + k * ecart)));
}

/** `marques` : l'ordre des calques de losanges au départ de chaque essai. */
export function placer(dessin, contexte, marques, passes = 8) {
  for (const [n, l] of marques) dessin.calques.set(n, [...l]);
  const x = new Map();
  for (const n of dessin.rangs) dessin.calques.get(n).forEach((id, i) => x.set(id, i * COL));
  const milieu = new Map(contexte.unions.map(u => [u.id, u.par]));
  const cible = id => (milieu.get(id).length ? moyenne(milieu.get(id).map(p => x.get(p))) : x.get(id));
  for (let passe = 0; passe < passes; passe++) {
    for (const n of passe % 2 ? [...dessin.rangs].reverse() : dessin.rangs) {
      if (n % 2) dessin.calques.get(n).sort((a, b) => cible(a) - cible(b));
      poserCalque(n, x, dessin, contexte);
    }
  }
  return x;
}
