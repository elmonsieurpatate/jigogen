/** Ce que la liste, le tri et les filtres savent de chaque personne. */
import { nombreDeRangees } from './bilan.js';
import { proches, rang } from './modele.js';
import { vie } from './ui/personne.js';

const VIVANT_JUSQUA = 100;

/** Décès noté, ou naissance d'il y a un siècle. */
const decedee = (p, aujourdhui) => Boolean(p.deces) || (rang(p.naissance?.date) > 0 && aujourdhui.getFullYear() - Math.floor(rang(p.naissance.date) / 10000) >= VIVANT_JUSQUA);

/** L'âge au décès, ou aujourd'hui ; null quand les dates manquent. */
export function age(p, aujourdhui = new Date()) {
  const debut = rang(p.naissance?.date);
  const fin = decedee(p, aujourdhui) ? rang(p.deces?.date)
    : aujourdhui.getFullYear() * 10000 + (aujourdhui.getMonth() + 1) * 100 + aujourdhui.getDate();
  if (!debut || !fin) return null;
  // sans mois ni jour d'un côté, on ne compare que les années
  const ans = debut % 10000 && fin % 10000 ? Math.floor((fin - debut) / 10000) : Math.floor(fin / 10000) - Math.floor(debut / 10000);
  return ans >= 0 && ans < 125 ? ans : null;
}

/** La génération vue de `moi` : positive vers les ancêtres. */
export function generationsDe(arbre, moi) {
  const rangees = nombreDeRangees(arbre), zero = rangees.get(moi) ?? 0;
  return new Map([...rangees].map(([id, r]) => [id, zero - r]));
}

export function annuaire(arbre, moi, aujourdhui = new Date()) {
  const generations = generationsDe(arbre, moi);
  return [...arbre.personnes.values()].map(p => {
    const [parents, , , enfants] = proches(arbre, p).map(([, l]) => l);
    const vivante = !decedee(p, aujourdhui);
    return {
      p, nom: p.patronyme || null, prenom: p.prenom || null,
      naissance: rang(p.naissance?.date) || null, deces: rang(p.deces?.date) || null, age: age(p, aujourdhui),
      surete: p.niveau ?? -1, generation: generations.get(p.id) ?? null, sexe: p.sexe || 'U', vie: vivante ? '1' : '0', vivante,
      lieuNaissance: p.naissance?.lieu || null, lieuDeces: p.deces?.lieu || null, metier: p.metier || null, notes: p.notes.join(' ') || null,
      enfants: enfants.length, parents: parents.length, sources: p.citations, photos: p.medias,
      texte: [p.nom, p.variantes, p.naissance?.date, p.naissance?.lieu, p.deces?.date, p.deces?.lieu, p.metier, ...p.notes].join(' '),
    };
  });
}

/** Ce que les propositions de recherche montrent de chacun. */
export const personnesProposees = arbre => [...arbre.personnes.values()].map(p =>
  ({ id: p.id, nom: p.nom, autres: p.variantes, detail: [vie(p), p.naissance?.lieu].filter(Boolean).join(' · ') }));
