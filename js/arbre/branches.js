/**
 * « Arbre » : échanger deux branches voisines entières, rangée par rangée (la
 * descendance de deux frères, ou l'ascendance de deux conjoints).
 */
import { cout } from './cout.js';
import { placer } from './placement.js';

function paires({ unions, menageDe, enCouple, origines }) {
  const descendance = depart => {
    const vus = new Set(menageDe.get(depart));
    for (const m of vus) for (const u of enCouple.get(m)) for (const e of u.enf) for (const x of menageDe.get(e)) vus.add(x);
    return vus;
  };
  const ascendance = depart => {
    const vus = new Set([depart]);
    for (const m of vus) for (const u of origines.get(m)) for (const x of [...u.par, ...u.enf.filter(e => e !== depart)]) vus.add(x);
    vus.delete(depart);
    return vus;
  };
  const toutes = [];
  for (const u of unions) {
    const lots = u.enf.map(descendance);
    for (let i = 0; i < lots.length; i++) for (let j = i + 1; j < lots.length; j++) toutes.push([lots[i], lots[j]]);
    if (u.par.length === 2) toutes.push(u.par.map(ascendance));
  }
  return toutes.filter(([a, b]) => a.size && b.size && ![...a].some(x => b.has(x)));
}

export function echangerBranches(dessin, contexte, marques, depart) {
  const { secteur, ids } = contexte, { calques, rangs } = dessin;
  const permis = l => l.every((id, i) => !i || secteur(l[i - 1]) <= secteur(id));
  const pairs = rangs.filter(n => !(n % 2)), liste = paires(contexte);
  let meilleur = depart, essais = Math.floor(120000 / ids.length);
  for (let tour = 0; tour < 4; tour++) {
    let gagne = false;
    for (const [a, b] of liste) {
      for (const [devant, derriere] of [[a, b], [b, a]]) {
        if (essais <= 0) return;
        const avant = pairs.map(n => calques.get(n));
        let change = false;
        pairs.forEach((n, k) => {
          const l = avant[k], lot = [...l.filter(x => devant.has(x)), ...l.filter(x => derriere.has(x))];
          let i = 0;
          const ordre = l.map(x => (devant.has(x) || derriere.has(x) ? lot[i++] : x));
          if (ordre.some((x, j) => x !== l[j]) && permis(ordre)) { calques.set(n, ordre); change = true; }
        });
        if (!change) continue;
        essais--;
        const c = cout(placer(dessin, contexte, marques), contexte);
        if (c < meilleur - 1) { meilleur = c; gagne = true; } else pairs.forEach((n, k) => calques.set(n, avant[k]));
      }
    }
    if (!gagne) return;
  }
}
