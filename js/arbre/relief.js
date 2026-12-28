/** Ce que montre la vue 3D : la hauteur dit l'année de naissance, estimée au besoin. */
import { rangsDuTemps } from './disposition.js';
import { famille, plusReliee } from './famille.js';
import { reseau } from './force.js';

/** Au-delà de 250 éléments, tout s'écarte un peu : les grands arbres ont besoin d'air. */
export const ampleur = n => Math.max(1, Math.cbrt(n / 250));

/**
 * Le point de départ : chacun reçoit un angle hérité de ses parents, de sorte que
 * la famille proche naît voisine ; la simulation n'a plus qu'à détendre.
 */
function semer(noeuds, liens, rayon) {
  const vers = new Map(noeuds.map(n => [n.id, []])), recus = new Set();
  for (const l of liens) { vers.get(l.source).push(l.target); recus.add(l.target); }
  const angle = new Map();
  const poser = (id, de, a) => {
    if (angle.has(id)) return;
    angle.set(id, (de + a) / 2);
    const suite = vers.get(id).filter(s => !angle.has(s));
    suite.forEach((s, i) => poser(s, de + (a - de) * i / suite.length, de + (a - de) * (i + 1) / suite.length));
  };
  const racines = noeuds.filter(n => !recus.has(n.id));
  racines.forEach((n, i) => poser(n.id, 2 * Math.PI * i / racines.length, 2 * Math.PI * (i + 1) / racines.length));
  noeuds.forEach((n, i) => {
    const a = angle.get(n.id) ?? i;
    n.x = Math.cos(a) * rayon;
    n.z = Math.sin(a) * rayon;
  });
}

export function relief(arbre) {
  const f = famille(arbre, plusReliee(arbre));
  const temps = rangsDuTemps(f, id => Number(/\d{4}/.exec(arbre.personnes.get(id).naissance?.date ?? '')?.[0]) || null);
  // un arbre sans aucune date : les générations donnent la hauteur, sans années affichées
  const date = temps.nees.size > 0;
  const nees = date ? temps.nees : new Map(f.ids.map(id => [id, 1900 + temps.rang.get(id) * 28]));
  const bornes = [Math.min(...nees.values()), Math.max(...nees.values())];
  const { noeuds, liens } = reseau(arbre);
  const S = ampleur(noeuds.length);
  const rangs = [...temps.rang.values()];
  const demi = Math.max(200, Math.min(2400, (Math.max(...rangs) - Math.min(...rangs)) * 110)) * S;
  const hauteur = annee => demi - (annee - bornes[0]) / Math.max(1, bornes[1] - bornes[0]) * 2 * demi;
  for (const n of noeuds) {
    if (!n.union) n.fy = hauteur(nees.get(n.id));
    else {                                // entre les parents et leurs enfants
      const parents = liens.filter(l => l.target === n.id).map(l => nees.get(l.source));
      const enfants = liens.filter(l => l.source === n.id).map(l => nees.get(l.target));
      const annees = parents.length ? parents.map(a => a + 12) : enfants.map(a => a - 12);
      n.fy = hauteur(annees.reduce((s, a) => s + a, 0) / annees.length);
    }
  }
  semer(noeuds, liens, 120 * S);
  return { noeuds, liens, bornes, hauteur, date, demi, ampleur: S };
}
