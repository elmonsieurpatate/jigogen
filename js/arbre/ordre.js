/**
 * L'ordre de gauche à droite qui croise le moins, rangée par rangée. Un bloc (un
 * ménage, ou un point de passage) se déplace d'un seul tenant : chacun est
 * promené sur sa rangée et reste là où il gêne le moins. `g.zone`, s'il existe,
 * donne à chacun une branche dont il ne sort pas.
 */
import { moyenne } from './mesures.js';

const TOURS = 8;
const SECOUSSES = 400;
const DUREE = 1500;                       // ms : au-delà, on garde le meilleur

const zoneDe = (bloc, g) => g.zone?.get(bloc[0]) ?? '';
const parZone = (a, b, g) => (zoneDe(a, g) < zoneDe(b, g) ? -1 : zoneDe(a, g) > zoneDe(b, g) ? 1 : 0);

/** Les rangs où un bloc peut aller parmi `autres` : ceux de sa zone. */
function permis(bloc, autres, g) {
  const avant = autres.filter(b => parZone(b, bloc, g) < 0).length;
  return [avant, avant + autres.filter(b => !parZone(b, bloc, g)).length];
}

/** Les places des voisins d'un bloc, au-dessus puis au-dessous, rangées : on les compare sans tout recompter. */
function bouts(bloc, g, place) {
  return [g.haut, g.bas].map(voisins => {
    const l = [];
    for (const id of bloc) for (const v of voisins.get(id) ?? []) l.push(place.get(v));
    return l.sort((x, y) => x - y);
  });
}

/** Croisements entre les liens de deux blocs, le premier étant à gauche : les couples (p, q) où p > q. */
function gene(a, b) {
  let n = 0;
  for (let k = 0; k < 2; k++) {
    const gauche = a[k], droite = b[k];
    let j = 0;
    for (const p of gauche) {
      while (j < droite.length && droite[j] < p) j++;
      n += j;
    }
  }
  return n;
}

function noter(rangee, place) {
  let i = 0;
  for (const bloc of rangee) for (const id of bloc) place.set(id, i++);
}

/** Promène chaque bloc sur sa rangée, et le retourne s'il y gagne. */
function tamiser(rangee, g, place) {
  let gagne = false;
  // les voisins sont sur d'autres rangées : leurs places ne bougent pas pendant qu'on trie celle-ci
  const vus = new Map(rangee.map(bloc => [bloc, bouts(bloc, g, place)]));
  for (const bloc of [...rangee]) {
    const depuis = rangee.indexOf(bloc);
    const autres = rangee.filter(b => b !== bloc);
    const [de, a] = permis(bloc, autres, g);
    let cout = 0, meilleur = de ? Infinity : 0, ou = 0, ici = 0;
    autres.forEach((autre, i) => {
      cout += gene(vus.get(autre), vus.get(bloc)) - gene(vus.get(bloc), vus.get(autre));
      if (i + 1 === depuis) ici = cout;
      if (i + 1 >= de && i + 1 <= a && cout < meilleur) { meilleur = cout; ou = i + 1; }
    });
    if (meilleur < ici) { autres.splice(ou, 0, bloc); rangee.splice(0, rangee.length, ...autres); noter(rangee, place); gagne = true; }
    if (bloc.length > 1) {
      const un = new Map(bloc.map(id => [id, bouts([id], g, place)]));
      const paires = (envers) => bloc.reduce((s, id, i) => s + bloc.slice(i + 1).reduce((t, x) => t + (envers ? gene(un.get(x), un.get(id)) : gene(un.get(id), un.get(x))), 0), 0);
      if (paires(true) < paires(false)) { bloc.reverse(); vus.set(bloc, bouts(bloc, g, place)); noter(rangee, place); gagne = true; }
    }
  }
  return gagne;
}

/** Trie une rangée par la place moyenne des voisins de la précédente. */
function barycentre(rangee, voisins, g, place) {
  const vise = new Map(rangee.map((bloc, i) => {
    const vus = bloc.flatMap(id => (voisins.get(id) ?? []).map(v => place.get(v)));
    return [bloc, vus.length ? moyenne(vus) : i];
  }));
  rangee.sort((a, b) => parZone(a, b, g) || vise.get(a) - vise.get(b));
  noter(rangee, place);
}

export function total(rangees, g) {
  const place = new Map();
  rangees.forEach(r => noter(r, place));
  let n = 0;
  for (const r of rangees) {
    const liens = r.flat().flatMap(id => (g.bas.get(id) ?? []).map(v => [place.get(id), place.get(v)]));
    for (let i = 0; i < liens.length; i++) for (let j = i + 1; j < liens.length; j++) if ((liens[i][0] - liens[j][0]) * (liens[i][1] - liens[j][1]) < 0) n++;
  }
  return n;
}

/** Un hasard reproductible : le même arbre donne le même dessin. */
function hasard(graine) {
  let n = graine;
  return max => { n = (n * 48271) % 2147483647; return n % max; };
}

/**
 * Secoue l'ordre trouvé (quelques blocs voisins sautent ailleurs), retamise, et
 * garde le résultat s'il croise moins : c'est ce qui défait les nœuds restants.
 */
export function secouer(depart, g, duree = DUREE) {
  const tirer = hasard(20261), fin = Date.now() + duree;
  let meilleur = depart;
  for (let i = 0; i < SECOUSSES && meilleur.croisements && Date.now() < fin; i++) {
    const rangees = meilleur.rangees.map(r => r.map(bloc => [...bloc])), place = new Map();
    const r = rangees[tirer(rangees.length)];
    const lot = r.splice(tirer(r.length), 1 + tirer(4));
    r.splice(tirer(r.length + 1), 0, ...lot);
    r.sort((a, b) => parZone(a, b, g));
    rangees.forEach(x => noter(x, place));
    const voisinage = i % 2 ? [...rangees].reverse() : rangees;
    voisinage.slice(1).forEach(x => { if (x !== r) barycentre(x, i % 2 ? g.bas : g.haut, g, place); });
    for (let passe = 0; passe < 3 && rangees.map(x => tamiser(x, g, place)).some(Boolean); passe++);
    const croisements = total(rangees, g);
    if (croisements < meilleur.croisements) meilleur = { rangees, croisements };
  }
  return meilleur;
}

/** `rangees` : de haut en bas, des listes de blocs. Rend la meilleure trouvée. */
export function ordonner(rangees, g) {
  const copie = r => r.map(rangee => rangee.map(bloc => [...bloc]));
  const travail = copie(rangees), place = new Map();
  travail.forEach(r => { r.sort((a, b) => parZone(a, b, g)); noter(r, place); });   // chacun dans sa branche dès le départ
  let meilleur = copie(travail), score = total(travail, g);
  const retenir = () => {
    const n = total(travail, g);
    if (n < score) { score = n; meilleur = copie(travail); }
  };
  for (let tour = 0; tour < TOURS && score; tour++) {
    const bas = tour % 2 === 0, ordre = bas ? travail : [...travail].reverse();
    ordre.slice(1).forEach(r => barycentre(r, bas ? g.haut : g.bas, g, place));
    retenir();
    for (let passe = 0; passe < 4 && travail.map(r => tamiser(r, g, place)).some(Boolean); passe++);
    retenir();
  }
  return { rangees: meilleur, croisements: score };
}
