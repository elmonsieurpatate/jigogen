/**
 * Où dessiner tout le monde : générations, paternel à gauche et maternel à
 * droite. Ne touche pas au DOM.
 */
import { calculerCotes } from './cotes.js';
import { affiner } from './affinage.js';
import { balayer, calquesDe } from './calques.js';
import { ordreDeDepart } from './depart.js';
import { famille } from './famille.js';
import { liens } from './liens.js';
import { lignees } from './lignees.js';
import { COL, moyenne, RANG } from './mesures.js';
import { ecarts, placer, serrer } from './placement.js';

const NIVEAUX = 4;                        // mariages lointains empilés sous le couple
const annee = p => Number(/\d{4}/.exec(p.naissance?.date ?? '')?.[0]) || null;

/** L'axe des parents et le secteur de chacun. */
function secteursDe(f) {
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

export function disposition(arbre, moi) {
  const f = famille(arbre, moi);
  const naissance = id => annee(arbre.personnes.get(id));
  const contexte = { ...f, ...secteursDe(f), lignee: lignees(f) };
  const suite = ordreDeDepart(f, id => naissance(id) ?? 9999);
  const dessin = calquesDe(f, suite, contexte.secteur);
  balayer(dessin, { ...contexte, suite });
  const impairs = new Map(dessin.rangs.filter(n => n % 2).map(n => [n, [...dessin.calques.get(n)]]));
  affiner(dessin, contexte, impairs);
  const x = placer(dessin, contexte, impairs, 24);    // le dessin final se pose

  const losange = marques(f, dessin, x);
  const places = new Map(f.ids.map(id => [id, { x: x.get(id), y: f.rang.get(id) * RANG }]));
  for (const [id, p] of losange) places.set(id, p);
  const photos = new Set(f.ids.filter(id => arbre.personnes.get(id).photo));
  const traits = liens(f.unions, places, f.ids, { barre: true, photos });
  return { noeuds: new Map(f.ids.map(id => [id, places.get(id)])), ...traits, temps: null };
}
