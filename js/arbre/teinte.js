/** La couleur et la mise en valeur d'une carte, selon les paramètres. */
import { affichage } from '../affichage.js';
import { generationsDe } from '../annuaire.js';

const GENERATIONS = ['#e8c547', '#4fb6a8', '#5a8de0', '#9a6fd0', '#d0679a', '#d98545', '#7fa650'];
const GRIS = '#7b8494';

/** Une couleur stable pour un nom de famille. */
function duNom(nom) {
  if (!nom) return GRIS;
  let h = 0;
  for (const c of nom.toLowerCase().trim()) h = (h * 31 + c.codePointAt(0)) | 0;
  return `hsl(${Math.abs(h) % 360} 50% 52%)`;
}

/** Rend p => { teinte, classe } ; `teinte` vide : la couleur de la fiabilité. */
export function habilleur(arbre, centre) {
  const { colorerPar, surligner } = affichage;
  const [axe, valeur] = surligner.split(':');
  const generations = colorerPar === 'generation' || axe === 'generation' ? generationsDe(arbre, centre) : null;
  const rang = p => Math.abs(generations.get(p.id) ?? 0);
  const TEINTES = {
    fiabilite: () => '',
    generation: p => GENERATIONS[Math.min(rang(p), GENERATIONS.length - 1)],
    patronyme: p => duNom(p.patronyme),
    aucun: () => GRIS,
  };
  const ressort = p => (axe === 'fiabilite' ? p.niveau : rang(p)) === Number(valeur);
  return p => ({ teinte: TEINTES[colorerPar](p), classe: !surligner ? '' : ressort(p) ? 'surligne' : 'estompe' });
}
