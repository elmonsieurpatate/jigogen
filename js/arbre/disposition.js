/**
 * Où dessiner tout le monde, pour les deux vues : « arbre » (générations,
 * paternel à gauche et maternel à droite) et « temps » (hauteur selon l'année de
 * naissance). Ne touche pas au DOM.
 */
import { placerChronologie, PX_PAR_AN } from './chrono.js';
import { calculerCotes } from './cotes.js';
import { affiner } from './affinage.js';
import { aligner, completer, estimer, generations } from './annees.js';
import { balayer, calquesDe } from './calques.js';
import { ordreDeDepart } from './depart.js';
import { famille, plusReliee } from './famille.js';
import { liens } from './liens.js';
import { lignees } from './lignees.js';
import { CARTE, COL, moyenne, PHOTO, RANG } from './mesures.js';
import { ecarts, placer, serrer } from './placement.js';

const NIVEAUX = 4;                        // mariages lointains empilés sous le couple
const annee = p => Number(/\d{4}/.exec(p.naissance?.date ?? '')?.[0]) || null;

/** L'axe des parents et le secteur de chacun (rien à séparer en « Temps »). */
function secteursDe(f, separe) {
  if (!separe) return { axe: null, secteur: () => 0 };
  const cote = calculerCotes(f.ids, f.unions.map(u => ({ pere: u.mari, mere: u.femme, enfants: u.enf })), f.sujet);
  const mienne = f.origines.get(f.sujet)[0];
  const axe = [mienne?.mari ?? null, mienne?.femme ?? null];
  const duMenage = new Map(f.menages.map(m => {
    const [i, j] = axe.map(p => m.indexOf(p));
    if (i >= 0 && j >= 0 && i > j) m.reverse();           // le père à gauche de la mère
    const vus = new Set(m.map(id => cote.get(id)));
    return [m, axe.some(p => m.includes(p)) || vus.size > 1 ? 0 : [...vus][0]];
  }));
  return { axe, secteur: id => duMenage.get(f.menageDe.get(id)) ?? 0 };
}

/** Les losanges : entre les conjoints, sans se monter dessus, puis en hauteur. */
function marques(f, dessin, x) {
  const cible = u => (u.par.length ? moyenne(u.par.map(p => x.get(p))) : x.get(u.id));
  const parId = new Map(f.unions.map(u => [u.id, u]));
  for (const n of dessin.rangs.filter(r => r % 2)) {
    const liste = dessin.calques.get(n).sort((a, b) => cible(parId.get(a)) - cible(parId.get(b)));
    const places = serrer(liste.map(() => 0), liste.map(id => cible(parId.get(id))), ecarts(liste.map(id => [id]), false, f));
    liste.forEach((id, i) => x.set(id, places[i]));
  }
  return new Map(f.unions.map(u => {
    const portee = u.par.length === 2 ? Math.round(Math.abs(x.get(u.par[0]) - x.get(u.par[1])) / COL) - 1 : 0;
    const niveau = Math.max(0, Math.min(NIVEAUX, portee));
    return [u.id, { x: x.get(u.id), y: ((dessin.calque.get(u.id) - 1) / 2 + 0.24) * RANG + niveau * 13 }];
  }));
}

/** La vue « Temps » garde l'ordre de gauche à droite et change les hauteurs. */
function chronologie(arbre, f, places, nees) {
  const hauteur = CARTE.h + 14 + (f.ids.some(id => arbre.personnes.get(id).photo) ? PHOTO : 0);
  const r = placerChronologie(f.ids.map(id => ({ id, x: places.get(id).x, annee: nees.get(id) })),
    f.unions.map(u => ({ id: u.id, parents: u.par, enfants: u.enf })), { largeur: COL, hauteur });
  for (const [id, p] of r.pos) places.set(id, p);
  return { annee0: r.annee0, parAn: PX_PAR_AN, estimes: f.ids.filter(id => !arbre.personnes.get(id).dates[0]) };
}

/** En vue Temps, les rangées suivent les générations et non les couples de cousins. */
export function rangsDuTemps(f, naissance) {
  const g = generations(f), nees = estimer(f, naissance);
  const gen = aligner(g, nees);
  completer(f, gen, nees);
  for (let passe = 0, change = true; change && passe < 4; passe++) {
    change = false;
    for (const { par } of f.unions) {
      if (par.length < 2) continue;
      const haut = Math.min(...par.map(p => gen.get(p)));
      for (const p of par) if (gen.get(p) !== haut) { gen.set(p, haut); change = true; }
    }
  }
  return { rang: new Map(f.ids.map(id => [id, gen.get(id) - gen.get(f.sujet)])), nees };
}

export function disposition(arbre, moi, vue = 'arbre') {
  const separe = vue !== 'temps';
  const sujet = separe ? moi : plusReliee(arbre);
  const f = famille(arbre, sujet);
  const naissance = id => annee(arbre.personnes.get(id));
  const temps = vue === 'temps' ? rangsDuTemps(f, naissance) : null;
  if (temps) f.rang = temps.rang;
  const contexte = { ...f, ...secteursDe(f, separe), lignee: lignees(f) };
  const suite = ordreDeDepart(f, id => naissance(id) ?? 9999);
  const dessin = calquesDe(f, suite, contexte.secteur);
  balayer(dessin, { ...contexte, suite });
  const impairs = new Map(dessin.rangs.filter(n => n % 2).map(n => [n, [...dessin.calques.get(n)]]));
  affiner(dessin, contexte, impairs);
  const x = placer(dessin, contexte, impairs, 24);    // le dessin final se pose

  const losange = marques(f, dessin, x);
  const places = new Map(f.ids.map(id => [id, { x: x.get(id), y: f.rang.get(id) * RANG }]));
  for (const [id, p] of losange) places.set(id, p);
  const chrono = temps ? chronologie(arbre, f, places, temps.nees) : null;
  const photos = new Set(f.ids.filter(id => arbre.personnes.get(id).photo));
  const traits = liens(f.unions, places, f.ids, { barre: !chrono, photos });
  return { noeuds: new Map(f.ids.map(id => [id, places.get(id)])), ...traits, temps: chrono };
}
