/**
 * Le côté de chacun vu d'une personne : paternel, maternel, commun, ou à part.
 * Calculé sur toute la famille : masquer des gens ne fait changer personne de côté.
 */
import { atteints } from './parcours.js';

export const PATERNEL = -1, COMMUN = 0, MATERNEL = 1, A_PART = 2;

const parentsDe = f => [f.pere, f.mere].filter(Boolean);

/** Pour chacun : la famille dont il vient, et celles qu'il a fondées. */
function index(familles) {
  const origine = new Map(), unions = new Map();
  for (const f of familles) {
    for (const c of f.enfants) if (!origine.has(c)) origine.set(c, f);
    for (const p of parentsDe(f)) unions.set(p, [...(unions.get(p) ?? []), f]);
  }
  return { origine, unionsDe: id => unions.get(id) ?? [] };
}

/** Un parent, ses ancêtres, et toute leur descendance hors de la fratrie du sujet. */
function lignee(parent, sienne, { origine, unionsDe }) {
  const ancetres = atteints([parent], x => (origine.has(x) ? parentsDe(origine.get(x)) : []));
  return atteints(ancetres, x => unionsDe(x).filter(f => f !== sienne).flatMap(f => f.enfants));
}

/** familles : [{ pere, mere, enfants }]. Rend Map id → côté. */
export function calculerCotes(ids, familles, sujet) {
  const liens = index(familles), { origine, unionsDe } = liens;
  const sienne = origine.get(sujet);
  // le sujet, sa fratrie et leurs descendants
  const centre = atteints([sujet, ...(sienne?.enfants ?? [])], x => unionsDe(x).flatMap(f => f.enfants));
  const cote = new Map([...centre].map(id => [id, COMMUN]));

  const pere = sienne?.pere ? lignee(sienne.pere, sienne, liens) : new Set();
  const mere = sienne?.mere ? lignee(sienne.mere, sienne, liens) : new Set();
  for (const id of new Set([...pere, ...mere])) {
    if (!cote.has(id)) cote.set(id, pere.has(id) && mere.has(id) ? COMMUN : pere.has(id) ? PATERNEL : MATERNEL);
  }
  // les conjoints du sang suivent leur conjoint
  for (const [id, c] of [...cote]) {
    for (const autre of unionsDe(id).flatMap(parentsDe)) if (autre !== id && !cote.has(autre)) cote.set(autre, c);
  }
  // le reste (la famille d'un conjoint) : le côté du plus proche, de famille en famille
  const file = [...cote.keys()];
  for (const id of file) {                 // la file s'allonge pendant qu'on la lit
    for (const f of [...unionsDe(id), ...(origine.has(id) ? [origine.get(id)] : [])]) {
      for (const autre of [...parentsDe(f), ...f.enfants]) {
        if (!cote.has(autre)) { cote.set(autre, cote.get(id)); file.push(autre); }
      }
    }
  }
  return new Map(ids.map(id => [id, cote.get(id) ?? A_PART]));
}
