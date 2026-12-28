/**
 * La parenté entre deux personnes : les ancêtres communs, les chemins qui y
 * montent, le nom du lien et la place de chacun. Fonctions pures.
 */
import { CARTE, COL } from './mesures.js';

const MAX_MONTEES = 1200;                 // au-delà, l'arbre boucle ou presque
const MAX_PAIRES = 100;
const HAUTEUR = 90;                       // d'une génération à la suivante

/** 2 prouvée, 1 probable, 0 incertaine : la note du lien, sinon celle de la fiche. */
function solidite(personne, famille) {
  const q = personne.filiations?.[famille] ?? personne.niveau;
  return q === 3 ? 2 : q === 2 ? 1 : 0;
}

const parentsDe = ({ personnes, familles }, id) => (personnes.get(id)?.chezParents ?? []).flatMap(f =>
  (familles.get(f)?.conjoints ?? []).filter(p => personnes.has(p)).map(p => ({ id: p, force: solidite(personnes.get(id), f) })));

/** Toutes les montées depuis `depart` : ancêtre → chemins { ids, force }. */
function monter(arbre, depart) {
  const vers = new Map();
  let total = 0;
  const suivre = (ids, force) => {
    const id = ids.at(-1);
    if (!vers.has(id)) vers.set(id, []);
    vers.get(id).push({ ids, force });
    for (const p of parentsDe(arbre, id)) {
      if (!ids.includes(p.id) && total++ < MAX_MONTEES) suivre([...ids, p.id], Math.min(force, p.force));
    }
  };
  suivre([depart], 2);
  return { vers, coupe: total >= MAX_MONTEES };
}

/** Deux montées qui ne se rejoignent qu'au sommet. */
function paires(deA, deB) {
  const trouvees = [];
  for (const x of deA) {
    const vus = new Set(x.ids);
    for (const y of deB) {
      if (trouvees.length < MAX_PAIRES && y.ids.slice(0, -1).every(n => !vus.has(n))) {
        trouvees.push({ a: x.ids, b: y.ids, force: Math.min(x.force, y.force), na: x.ids.length - 1, nb: y.ids.length - 1 });
      }
    }
  }
  return trouvees.sort((p, q) => (p.na + p.nb) - (q.na + q.nb) || q.force - p.force);
}

/** Les ancêtres par lesquels `a` et `b` sont parents, les personnes et les liens à montrer. */
export function parente(arbre, a, b) {
  const A = monter(arbre, a), B = monter(arbre, b);
  const ancetres = [], noeuds = new Map(), liens = new Map();
  const noeud = id => noeuds.get(id) ?? noeuds.set(id, { cotes: new Set(), ancetre: false }).get(id);
  for (const [id, deA] of A.vers) {
    const chemins = B.vers.has(id) ? paires(deA, B.vers.get(id)) : [];
    if (!chemins.length) continue;
    ancetres.push({ id, na: chemins[0].na, nb: chemins[0].nb, force: Math.max(...chemins.map(c => c.force)) });
    for (const paire of chemins) {
      for (const cote of ['a', 'b']) {
        paire[cote].forEach((p, i, chemin) => {
          if (p !== id) noeud(p).cotes.add(cote);
          if (!i) return;
          const enfant = chemin[i - 1], cle = `${enfant} ${p}`;
          const lien = liens.get(cle) ?? { enfant, parent: p, cotes: new Set(), force: parentsDe(arbre, enfant).find(x => x.id === p).force };
          lien.cotes.add(cote);
          liens.set(cle, lien);
        });
      }
    }
    noeud(id).ancetre = true;
  }
  ancetres.sort((p, q) => (p.na + p.nb) - (q.na + q.nb) || q.force - p.force);
  return { ancetres, noeuds, liens: [...liens.values()], coupe: A.coupe || B.coupe };
}

/** Les ancêtres communs rangés par couple : un couple ne se compte qu'une fois. */
export function parCouples({ familles }, ancetres) {
  const reste = [...ancetres], groupes = [];
  const unis = (x, y) => [...familles.values()].some(f => f.conjoints.includes(x) && f.conjoints.includes(y));
  while (reste.length) {
    const x = reste.shift();
    const i = reste.findIndex(y => y.na === x.na && y.nb === x.nb && unis(x.id, y.id));
    const membres = i < 0 ? [x] : [x, ...reste.splice(i, 1)];
    groupes.push({ ids: membres.map(m => m.id), na: x.na, nb: x.nb, force: Math.max(...membres.map(m => m.force)) });
  }
  return groupes;
}

/** Le nom du lien quand l'un est à `na` générations de l'ancêtre et l'autre à `nb`. */
export function degre(na, nb, demi = false) {
  const [p, g] = [Math.min(na, nb), Math.max(na, nb)], s = n => (n > 1 ? 's' : '');
  if (p === 0) return g === 0 ? 'Même personne' : `Ascendance directe, ${g} génération${s(g)}`;
  if (p === 1 && g === 1) return demi ? 'Demi-frères / demi-sœurs' : 'Frères / sœurs';
  const fin = ` · ${na + nb}ᵉ degré civil${demi ? ' (un seul ancêtre : demi-parenté)' : ''}`;
  if (p === 1) return `${g === 2 ? 'Oncle / tante et neveu / nièce' : `Grand-oncle / grand-tante (${g - 1} générations d’écart)`}${fin}`;
  const cousins = p === 2 ? 'Cousins germains' : p === 3 ? 'Cousins issus de germains' : `Cousins au ${p - 1}ᵉ degré`;
  return `${cousins}${g > p ? `, ${g - p} génération${s(g - p)} d’écart` : ''}${fin}`;
}

/** Une ligne par génération, les ancêtres en haut ; la branche de `a` à gauche. */
export function disposerParente({ noeuds, liens }) {
  const rang = new Map([...noeuds.keys()].map(id => [id, 0]));
  for (let passe = 0, bouge = true; bouge && passe <= noeuds.size; passe++) {
    bouge = false;
    for (const l of liens) if (rang.get(l.enfant) < rang.get(l.parent) + 1) { rang.set(l.enfant, rang.get(l.parent) + 1); bouge = true; }
  }
  const cote = id => { const c = noeuds.get(id).cotes; return c.size === 1 ? (c.has('a') ? -1 : 1) : 0; };
  const places = new Map(), pas = COL + 14;
  for (const r of [...new Set(rang.values())].sort((x, y) => x - y)) {
    // chacun sous ses parents, puis la rangée est écartée et recentrée
    const ligne = [...rang].filter(([, v]) => v === r).map(([id]) => {
      const haut = liens.filter(l => l.enfant === id).map(l => places.get(l.parent).x);
      return { id, voulu: haut.length ? haut.reduce((s, x) => s + x, 0) / haut.length : cote(id) * pas / 2 };
    }).sort((p, q) => cote(p.id) - cote(q.id) || p.voulu - q.voulu);
    let avant = -Infinity;
    for (const n of ligne) n.x = avant = Math.max(n.voulu, avant + pas);
    const ecart = ligne.reduce((s, n) => s + n.voulu - n.x, 0) / ligne.length;
    for (const n of ligne) places.set(n.id, { x: n.x + ecart, y: r * HAUTEUR });
  }
  const traits = liens.map(l => {
    const e = places.get(l.enfant), p = places.get(l.parent);
    const y1 = p.y + CARTE.h / 2, y2 = e.y - CARTE.h / 2, m = (y1 + y2) / 2;
    return { ...l, d: `M${p.x} ${y1}C${p.x} ${m + 8} ${e.x} ${m - 8} ${e.x} ${y2}` };
  });
  return { places, traits };
}
