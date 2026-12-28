/**
 * La famille telle que le dessin la lit : les unions, la rangée de chacun et les
 * ménages (des conjoints reliés, dans l'ordre où ils se suivent).
 */
import { calculerRangees } from './rangees.js';

/** Une union relie au moins deux personnes. */
function unionsDe({ personnes, familles }) {
  const unions = new Map();
  for (const [id, f] of familles) {
    const mari = f.maris.find(p => personnes.has(p)) ?? null;
    const femme = f.conjoints.find(p => !f.maris.includes(p) && personnes.has(p)) ?? null;
    const par = [mari, femme].filter(Boolean), enf = f.enfants.filter(e => personnes.has(e));
    if (par.length + enf.length >= 2) unions.set(id, { id, mari, femme, par, enf, divorce: f.divorce });
  }
  return unions;
}

/** Les conjoints reliés, en chaîne depuis un bout, le mari à gauche. */
function menagesDe(ids, conjoints, unionsDeChacun) {
  const menageDe = new Map(), menages = [];
  for (const id of ids) {
    if (menageDe.has(id)) continue;
    const groupe = new Set([id]);
    for (const m of groupe) for (const c of conjoints.get(m)) if (!menageDe.has(c)) groupe.add(c);
    const bout = [...groupe].find(m => conjoints.get(m).filter(c => groupe.has(c)).length <= 1) ?? id;
    const chaine = [];
    const suivre = m => {
      if (chaine.includes(m)) return;
      chaine.push(m);
      for (const c of conjoints.get(m)) if (groupe.has(c)) suivre(c);
    };
    suivre(bout);
    const premiere = chaine.length > 1 && unionsDeChacun.get(chaine[0]).find(u => u.par.includes(chaine[1]));
    if (premiere && premiere.femme === chaine[0]) chaine.reverse();
    for (const m of chaine) menageDe.set(m, chaine);
    menages.push(chaine);
  }
  return { menages, menageDe };
}

export function famille(arbre, sujet) {
  const ids = [...arbre.personnes.keys()];
  const unions = unionsDe(arbre);
  const enCouple = new Map(), origines = new Map();
  for (const [id, p] of arbre.personnes) {
    enCouple.set(id, p.enCouple.map(u => unions.get(u)).filter(Boolean));
    origines.set(id, p.chezParents.map(u => unions.get(u)).filter(Boolean));
  }
  const conjoints = new Map(ids.map(id => [id, enCouple.get(id)
    .map(u => (u.mari === id ? u.femme : u.mari)).filter(c => c && c !== id)]));
  const liste = [...unions.values()];
  const rangs = calculerRangees(ids, liste.map(u => ({ parents: u.par, enfants: u.enf })));
  const rang = new Map(ids.map(id => [id, rangs.get(id) - rangs.get(sujet)]));
  return { ids, sujet, unions: liste, enCouple, origines, conjoints, rang, ...menagesDe(ids, conjoints, enCouple) };
}

/** La personne la plus reliée : « Arbre » se construit autour d'elle. */
export function plusReliee({ personnes }) {
  let choix = null, max = -1;
  for (const [id, p] of personnes) {
    const n = p.chezParents.length + p.enCouple.length;
    if (n > max) { max = n; choix = id; }
  }
  return choix;
}
