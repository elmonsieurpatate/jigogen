/** Le rôle de chacun dans un document : celui qu'on a noté, sinon ce que disent les liens de famille. */
import { entourage } from '../entourage.js';
import { nettoyer } from './lecture.js';

export const ROLES = ['Enfant', 'Père', 'Mère', 'Époux', 'Épouse', 'Défunt·e', 'Déclarant', 'Témoin', 'Parrain', 'Marraine', 'Recensé·e', 'Mentionné·e'];
const commeUnion = f => ({ pere: f.conjoints[0] ?? null, mere: f.conjoints[1] ?? null, enfants: f.enfants });
const anneeDe = e => Number(/\b\d{3,4}\b/.exec(e?.date ?? '')?.[0]) || null;

export const unionsDe = arbre => [...arbre.familles.values()].map(commeUnion);

/** L'union que l'acte raconte : la même année quand les deux sont datés, sinon celle qui le cite. */
const unionDe = (doc, p, arbre) => p.enCouple.map(r => [r, arbre.familles.get(r)]).find(([r, f]) => f
  && (doc.annee && anneeDe(f.mariage) ? anneeDe(f.mariage) === doc.annee : doc.familles.includes(r)));

/** La personne dont l'acte parle : née, morte ou mariée l'année du document. */
function sujets(doc, arbre) {
  const gens = doc.personnes.map(id => arbre.personnes.get(id)).filter(Boolean);
  if (doc.type === 'mariage') return gens.filter(p => unionDe(doc, p, arbre)).map(p => p.id);
  const cite = gens.filter(p => doc.roles[p.id]?.evenement === { naissance: 'BIRT', deces: 'DEAT' }[doc.type]);
  const champ = { naissance: 'naissance', deces: 'deces' }[doc.type];
  if (!champ) return [];
  const annee = gens.filter(p => doc.annee && anneeDe(p[champ]) === doc.annee);
  return (annee.length ? annee : cite).map(p => p.id);
}

const SUJET = { naissance: 'Enfant', deces: 'Défunt·e' };

export function roleDe(doc, id, arbre, unions = unionsDe(arbre)) {
  const note = doc.roles[id];
  if (note?.role) return note.role;
  const p = arbre.personnes.get(id);
  if (!p) return 'Mentionné·e';
  if (doc.type === 'militaire' && nettoyer(doc.titre).includes(nettoyer(p.nom))) return 'Titulaire';
  const qui = sujets(doc, arbre);
  if (qui.includes(id)) return SUJET[doc.type] ?? (p.sexe === 'F' ? 'Épouse' : 'Époux');
  for (const s of qui) {
    const lien = entourage(s, unions, { parents: true, conjoints: true, enfants: true, fratrie: true }, x => arbre.personnes.get(x)?.sexe).get(id);
    if (lien) return lien[0].toUpperCase() + lien.slice(1);
  }
  if (doc.type === 'recensement') return 'Recensé·e';
  return 'Mentionné·e';
}
