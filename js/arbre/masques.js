/**
 * Masquer et isoler des branches : une préférence d'affichage, oubliée à la
 * fermeture de l'onglet. L'arbre n'est jamais modifié. Masquer coupe des liens
 * parent → enfant ; disparaît ce qui n'est plus relié à la personne.
 */
const CLE = 'branches' + ':' + (new URLSearchParams(globalThis.location?.search??'').get('arbre')??'principal');
export const ACTIONS = {
  asc: 'Masquer ses parents et ancêtres',
  desc: 'Masquer ses enfants et descendants',
  fratrie: 'Masquer ses frères, sœurs et leurs descendants',
  seulAsc: 'N’afficher que cette personne et ses ancêtres',
  seulDesc: 'N’afficher que cette personne et ses descendants',
};

export function lire() {
  try {
    const l = JSON.parse(sessionStorage.getItem(CLE));
    return Array.isArray(l) ? l.filter(f => ACTIONS[f?.type] && f.id) : [];
  } catch { return []; }
}
const ecrire = l => sessionStorage.setItem(CLE, JSON.stringify(l));
export const ajouter = (type, id) => ecrire([...lire().filter(f => f.type !== type || f.id !== id), { type, id }]);
export const retirer = (id, type) => ecrire(lire().filter(f => f.id !== id || (type && f.type !== type)));
export const toutAfficher = () => ecrire([]);

/** Parents, enfants et fratrie d'une personne. */
export function parente({ personnes, familles }) {
  const unions = refs => refs.map(r => familles.get(r)).filter(Boolean);
  const parents = id => unions(personnes.get(id)?.chezParents ?? []).flatMap(f => f.conjoints);
  const enfants = id => unions(personnes.get(id)?.enCouple ?? []).flatMap(f => f.enfants);
  const freres = id => [...new Set([...parents(id).flatMap(enfants),
    ...unions(personnes.get(id)?.chezParents ?? []).flatMap(f => f.enfants)])].filter(x => x !== id);
  return { parents, enfants, freres };
}

/** Qui reste relié à `depart` sans passer par un lien coupé (« famille|enfant »). */
function composante({ personnes, familles }, vus, coupes, depart) {
  const atteints = new Set([depart]);
  for (const id of atteints) {                  // l'ensemble grandit pendant le parcours
    const p = personnes.get(id);
    for (const ref of [...p.chezParents.filter(r => !coupes.has(`${r}|${id}`)), ...p.enCouple]) {
      const f = familles.get(ref);
      for (const x of f ? [...f.conjoints, ...f.enfants] : []) {
        if (vus.has(x) && !(f.enfants.includes(x) && coupes.has(`${ref}|${x}`))) atteints.add(x);
      }
    }
  }
  return atteints;
}

/** Les personnes cachées par ces filtres, appliqués l'un après l'autre. */
export function cachees(arbre, filtres = lire()) {
  const { personnes, familles } = arbre;
  const { parents, enfants, freres } = parente(arbre);
  const vus = new Set(personnes.keys()), coupes = new Set();
  const suivre = (depart, voisins) => {
    const s = new Set([depart]);
    for (const id of s) for (const x of voisins(id)) if (vus.has(x)) s.add(x);
    return s;
  };
  const couper = enfant => { for (const ref of personnes.get(enfant)?.chezParents ?? []) coupes.add(`${ref}|${enfant}`); };

  for (const { type, id } of filtres) {
    if (!vus.has(id)) continue;
    let garder, parmi = vus;
    if (type === 'seulAsc') garder = suivre(id, parents);
    else if (type === 'seulDesc') {
      garder = suivre(id, enfants);
      // avec les descendants, leur autre parent : sinon les couples disparaissent
      for (const d of [...garder]) for (const ref of personnes.get(d).enCouple) for (const c of familles.get(ref)?.conjoints ?? []) garder.add(c);
    } else {
      parmi = composante(arbre, vus, coupes, id);
      if (type === 'desc') enfants(id).forEach(couper);
      else if (type === 'asc') couper(id);
      else freres(id).forEach(couper);
      garder = composante(arbre, vus, coupes, id);
    }
    for (const x of [...parmi]) if (!garder.has(x)) vus.delete(x);
  }
  return new Set([...personnes.keys()].filter(x => !vus.has(x)));
}

/** Par personne, ce que chaque filtre a replié à côté d'elle : [{ type, n }]. */
export function replis(arbre, filtres = lire()) {
  const parPersonne = new Map();
  let avant = 0;
  filtres.forEach(({ type, id }, i) => {
    const apres = cachees(arbre, filtres.slice(0, i + 1)).size;
    if (apres > avant) parPersonne.set(id, [...(parPersonne.get(id) ?? []), { type, n: apres - avant }]);
    avant = apres;
  });
  return parPersonne;
}

/** L'arbre sans les personnes masquées (ni `enPlus`), et de quoi le dire. */
export function visible(arbre, enPlus = new Set()) {
  const masques = new Set([...cachees(arbre), ...enPlus]);
  if (!masques.size) return { arbre, masques: 0, cle: '' };
  const personnes = new Map([...arbre.personnes].filter(([id]) => !masques.has(id)));
  return { arbre: { ...arbre, personnes }, masques: masques.size, cle: [...masques].join() };
}
