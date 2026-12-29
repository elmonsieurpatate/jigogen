/**
 * La sélection généalogique : qui entre dans le périmètre choisi autour d'une
 * personne. Ne connaît ni le dessin ni l'écran, et ne modifie rien.
 */
import { TOUTES } from '../affichage.js';
import { calculerCotes, MATERNEL, PATERNEL } from './cotes.js';
import { parente } from './masques.js';

/** Ceux qu'on atteint en `max` pas, rang par rang. */
function rangs(depart, voisins, max) {
  const vus = new Set([depart]), parRang = [];
  let rang = [depart];
  for (let n = 0; n < max && rang.length; n++) {
    rang = rang.flatMap(voisins).filter(p => !vus.has(p) && vus.add(p));
    if (rang.length) parRang.push(rang);
  }
  return parRang;
}

function liensDe(arbre) {
  const { parents, enfants } = parente(arbre);
  const connus = id => arbre.personnes.has(id);
  return {
    parents: id => parents(id).filter(connus),
    enfants: id => enfants(id).filter(connus),
    conjoints: id => arbre.personnes.get(id).enCouple.flatMap(ref => arbre.familles.get(ref)?.conjoints ?? []).filter(c => c !== id && connus(c)),
  };
}

/** Le nombre de générations connues au-dessus et en dessous de quelqu'un. */
export function hauteurs(arbre, centre) {
  if (!arbre.personnes.has(centre)) return { asc: 0, desc: 0 };
  const l = liensDe(arbre);
  return { asc: rangs(centre, l.parents, TOUTES).length, desc: rangs(centre, l.enfants, TOUTES).length };
}

/** Les frères et sœurs choisis : ceux de la personne, puis ceux de ses ancêtres. */
function collateraux(centre, ancetres, directe, l, r) {
  const freres = id => l.parents(id).flatMap(l.enfants).filter(s => !directe.has(s));
  const choisis = new Set(r.fratrie ? freres(centre) : []);
  ancetres.slice(0, r.collateraux).forEach(rang => rang.flatMap(freres).forEach(s => choisis.add(s)));
  if (r.enfantsCollateraux) for (const s of choisis) for (const e of l.enfants(s)) if (!directe.has(e)) choisis.add(e);
  return choisis;
}

/** Les personnes d'un côté qu'on ne veut pas voir. */
function cotesCaches(arbre, centre, r) {
  const refuses = [...(r.paternel ? [] : [PATERNEL]), ...(r.maternel ? [] : [MATERNEL])];
  if (!refuses.length) return [];
  const familles = [...arbre.familles.values()].map(f => {
    const pere = f.maris[0] ?? f.conjoints[0];
    return { pere, mere: f.conjoints.find(c => c !== pere), enfants: f.enfants };
  });
  return [...calculerCotes([...arbre.personnes.keys()], familles, centre)].filter(([, c]) => refuses.includes(c)).map(([id]) => id);
}

const complet = r => r.fratrie && r.enfantsCollateraux && r.conjoints && r.collateraux >= TOUTES
  && r.profondeurAscendante >= TOUTES && r.profondeurDescendante >= TOUTES;

/** Les personnes hors périmètre ; `r` : les réglages d'affichage. */
export function horsPortee(arbre, centre, r) {
  if (!arbre.personnes.has(centre)) return new Set();
  const caches = new Set(cotesCaches(arbre, centre, r));
  if (complet(r)) return caches;           // tout le monde, belles-familles comprises

  const l = liensDe(arbre);
  const ancetres = rangs(centre, l.parents, r.profondeurAscendante);
  const descendants = rangs(centre, l.enfants, r.profondeurDescendante).flat();
  const directe = new Set([centre, ...ancetres.flat(), ...descendants]);
  const cotes = collateraux(centre, ancetres, directe, l, r);
  const gardes = new Set([...directe, ...cotes]);
  // mon conjoint et l'autre parent des enfants montrés restent toujours
  for (const id of [centre, ...descendants]) l.conjoints(id).forEach(c => gardes.add(c));
  if (r.conjoints) for (const id of cotes) l.conjoints(id).forEach(c => gardes.add(c));
  for (const id of arbre.personnes.keys()) if (!gardes.has(id)) caches.add(id);
  return caches;
}
