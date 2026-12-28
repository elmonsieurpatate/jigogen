/** Les chiffres de la vue d'ensemble. */
import { calculerRangees } from './arbre/rangees.js';
import { incoherences } from './controles.js';
import { rang } from './modele.js';

const PERIODE = 20;

/** Les rangées de l'arbre, comme il les dessine. */
export const nombreDeRangees = ({ personnes, familles }) => calculerRangees([...personnes.keys()], [...familles.values()].map(f => ({
  parents: f.conjoints.filter(id => personnes.has(id)), enfants: f.enfants.filter(id => personnes.has(id)),
})));
export const nombreDeGenerations = arbre => new Set(nombreDeRangees(arbre).values()).size;

export function bilan(arbre) {
  const gens = [...arbre.personnes.values()];
  const annees = gens.map(p => Math.floor(rang(p.naissance?.date) / 10000)).filter(Boolean);
  const premiere = Math.min(...annees), derniere = Math.max(...annees);
  const debut = Math.floor(premiere / PERIODE) * PERIODE;
  const periodes = annees.length ? Array.from({ length: Math.floor((derniere - debut) / PERIODE) + 1 }, (_, i) => {
    const de = debut + i * PERIODE;
    return [de, annees.filter(a => a >= de && a < de + PERIODE).length];
  }) : [];
  const sansSource = gens.filter(p => !p.citations);
  const sansLieu = gens.filter(p => !p.naissance?.lieu);
  return {
    personnes: gens.length,
    generations: gens.length ? nombreDeGenerations(arbre) : 0,
    premiere: annees.length ? premiere : null,
    derniere: annees.length ? derniere : null,
    periodes,
    citations: gens.reduce((n, p) => n + p.citations, 0),
    aVerifier: gens.filter(p => (p.niveau ?? -1) < 2).length,
    aFaire: [
      ...incoherences(arbre).filter(a => a.ids.length).slice(0, 2).map(a => ({ id: a.ids[0], marque: 'LIEN', titre: arbre.personnes.get(a.ids[0]).nom, detail: `Incohérence à vérifier : ${a.texte}` })),
      ...sansSource.slice(0, 2).map(p => ({ id: p.id, marque: 'DOC', titre: `Ajouter une source à ${p.nom}`, detail: p.naissance?.lieu || 'Aucune source' })),
      ...sansLieu.slice(0, 2).map(p => ({ id: p.id, marque: 'LIEU', titre: 'Préciser le lieu de naissance', detail: p.nom })),
    ].slice(0, 3),
    recents: gens.slice(-4).reverse(),
  };
}
