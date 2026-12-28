/** Les lieux de l'arbre : qui y est né, s'y est marié, y est mort. */
import { rang } from './modele.js';

export function lieuxDe({ personnes, familles }) {
  const lieux = new Map();
  const noter = (evenement, quoi, gens) => {
    const lieu = evenement?.lieu?.trim();
    if (!lieu) return;
    const l = lieux.get(lieu) ?? lieux.set(lieu, { lieu, naissances: 0, unions: 0, deces: 0, gens: [] }).get(lieu);
    l[quoi]++;
    for (const p of gens) l.gens.push({ id: p.id, nom: p.nom, quoi, an: Math.floor(rang(evenement.date) / 10000) || 0 });
  };
  for (const p of personnes.values()) {
    noter(p.naissance, 'naissances', [p]);
    noter(p.deces, 'deces', [p]);
  }
  for (const f of familles.values()) noter(f.mariage, 'unions', f.conjoints.map(id => personnes.get(id)).filter(Boolean));
  const total = l => l.naissances + l.unions + l.deces;
  return [...lieux.values()].map(l => ({ ...l, total: total(l), gens: l.gens.sort((a, b) => (a.an || 9999) - (b.an || 9999)) }))
    .sort((a, b) => b.total - a.total || a.lieu.localeCompare(b.lieu, 'fr'));
}
