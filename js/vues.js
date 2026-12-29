/**
 * Les vues de l'arbre, dans l'ordre des onglets. L'identifiant ne change jamais
 * (il désigne le calcul) ; le nom et la présence se règlent dans l'administration.
 */
export const VUES = [['epure', 'Arbre 1'], ['arbre', 'Arbre 2'], ['arbre3', 'Arbre 3'], ['temps', 'Temps'], ['force', 'Force'], ['3d', '3D'], ['parente', 'Parenté']];
const HABITUELLE = 'arbre';               // la plus légère à calculer

/** `reglages` : { id: { nom, actif } }. Toutes les vues, réglées. */
export const vuesReglees = (reglages = {}) => VUES.map(([id, origine]) => ({
  id, origine, nom: reglages[id]?.nom || origine, actif: reglages[id]?.actif !== false,
}));

/** La vue à montrer : celle demandée si elle est proposée, sinon l'habituelle. */
export function vueProposee(demandee, reglages) {
  const actives = vuesReglees(reglages).filter(v => v.actif).map(v => v.id);
  return [demandee, HABITUELLE].find(id => actives.includes(id)) ?? actives[0] ?? HABITUELLE;
}
