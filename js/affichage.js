/**
 * Ce qu'on voit sur l'arbre : qui, de quelle couleur, qui ressort. Comme en
 * production, tout revient à zéro au rechargement ; rien n'est modifié.
 */
export const TOUTES = 99;                 // générations sans limite

const DEFAUTS = {
  profondeurAscendante: TOUTES,
  profondeurDescendante: TOUTES,
  collateraux: 'tous',                    // aucun | lignee | tous
  conjointsCollateraux: 'oui',
  colorerPar: 'fiabilite',                // fiabilite | generation | patronyme | aucun
  surligner: '',                          // « fiabilite:2 », « generation:1 » ou rien
};
const PORTEE = ['profondeurAscendante', 'profondeurDescendante', 'collateraux', 'conjointsCollateraux'];

export const affichage = { ...DEFAUTS };
export function regler(cle, valeur) {
  affichage[cle] = cle.startsWith('profondeur') ? Number(valeur) : valeur;
}
export function toutMontrer() {
  for (const cle of PORTEE) affichage[cle] = DEFAUTS[cle];
}
