/**
 * « Arbre 3 » (expérimental) : une fiche par personne et un point par union,
 * rangés par branches autour de la personne centrale (`f.sujet`), puis des liens à angles droits dans des voies séparées.
 */
import { ordonnerFamilles } from './epure.js';
import { CARTE, PHOTO, RANG } from './mesures.js';
import { adaptAndRoute, validateLayout } from './routage.js';
import { ponter, traits, VOIE_COUPLE, voiesCouples } from './trace.js';

const RESERVE = 65;

/** La structure attendue par le routage. */
function preparer(arbre, f, x, etage) {
  const nodes = {}, unions = {};
  for (const id of f.ids) {
    const photo = arbre.personnes.get(id).photo ? PHOTO : 0;
    nodes[id] = { id, x: x.get(id) - CARTE.l / 2, y: f.rang.get(id) * RANG - CARTE.h / 2 - photo, width: CARTE.l, height: CARTE.h + photo, photo, generation: f.rang.get(id) };
  }
  for (const u of f.unions) {
    const generation = (etage.get(u.id) - 1) / 2;
    unions[u.id] = { id: u.id, x: x.get(u.id), y: generation * RANG, generation, divorce: u.divorce,
      partnerNodes: u.par.map(p => nodes[p]), childrenNodes: u.enf.map(e => nodes[e]) };
  }
  return { nodes, unions };
}

export function arbre3(arbre, f) {
  const { x, g, passages } = ordonnerFamilles(f, [], { zoner: true });
  const colonne = cle => x.get(passages.get(cle)?.at(-1));
  const depart = preparer(arbre, f, x, g.etage);
  const { voies, nombre } = voiesCouples(Object.values(depart.unions));
  const { layout } = adaptAndRoute(depart, (nodes, unions) => traits(nodes, unions, voies, colonne), { reservedSpace: RESERVE + nombre * VOIE_COUPLE });
  const ponts = ponter(layout.edges);
  const controle = validateLayout(layout);
  const unions = Object.values(layout.unions);
  return {
    noeuds: new Map(f.ids.map(id => { const n = layout.nodes[id]; return [id, { x: n.x + CARTE.l / 2, y: n.y + n.photo + CARTE.h / 2 }]; })),
    couples: layout.edges.filter(e => e.couple).map(e => e.pathD),
    filiations: layout.edges.filter(e => !e.couple).map(e => e.pathD),
    losanges: unions.map(u => ({ id: u.id, x: u.x, y: u.y, divorce: u.divorce })),
    bouts: {
      couples: layout.edges.filter(e => e.couple).map(e => [e.sourceId, e.targetId]),
      filiations: layout.edges.filter(e => !e.couple).map(e => [e.sourceId, e.targetId]),
    },
    temps: null,
    croisements: ponts,
    defauts: controle.overlaps + controle.cardHits + controle.possibleArcHits,
  };
}
