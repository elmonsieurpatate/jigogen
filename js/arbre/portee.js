/** Qui est dans la portée choisie dans les paramètres, autour d'une personne. */
import { TOUTES } from '../affichage.js';
import { parente } from './masques.js';

/** Ceux qu'on atteint en `max` pas. */
function suivre(depart, voisins, max) {
  const vus = new Set();
  let rang = [depart];
  for (let n = 0; n < max && rang.length; n++) rang = rang.flatMap(voisins).filter(p => !vus.has(p) && vus.add(p));
  return vus;
}

/** Les personnes hors portée ; `r` : les réglages d'affichage. */
export function horsPortee(arbre, centre, r) {
  const sansLimite = r.collateraux === 'tous' && r.conjointsCollateraux === 'oui'
    && r.profondeurAscendante >= TOUTES && r.profondeurDescendante >= TOUTES;
  if (sansLimite || !arbre.personnes.has(centre)) return new Set();

  const { parents, enfants } = parente(arbre);
  const connus = id => arbre.personnes.has(id);
  const conjoints = id => arbre.personnes.get(id).enCouple.flatMap(ref => arbre.familles.get(ref)?.conjoints ?? []).filter(c => c !== id && connus(c));
  const lesParents = id => parents(id).filter(connus), lesEnfants = id => enfants(id).filter(connus);

  const descendants = suivre(centre, lesEnfants, r.profondeurDescendante);
  const directe = new Set([centre, ...suivre(centre, lesParents, r.profondeurAscendante), ...descendants]);
  const gardes = new Set(directe);
  // mon conjoint, et l'autre parent des enfants montrés
  for (const id of [centre, ...descendants]) conjoints(id).forEach(c => gardes.add(c));

  if (r.collateraux !== 'aucun') {
    const fratrie = [...directe].flatMap(id => lesParents(id).flatMap(lesEnfants)).filter(s => !directe.has(s));
    for (const s of fratrie) {
      gardes.add(s);
      if (r.collateraux === 'tous') lesEnfants(s).forEach(e => gardes.add(e));
      if (r.collateraux === 'tous' || r.conjointsCollateraux === 'oui') conjoints(s).forEach(c => gardes.add(c));
    }
  }
  return new Set([...arbre.personnes.keys()].filter(id => !gardes.has(id)));
}
