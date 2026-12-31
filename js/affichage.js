/**
 * L'état unique de l'affichage : qui l'on voit (périmètre familial) et comment
 * (apparence). Comme en production, tout revient à zéro au rechargement.
 */
export const TOUTES = 99;                 // sans limite

const PERIMETRE = {
  profondeurAscendante: TOUTES,
  profondeurDescendante: TOUTES,
  fratrie: true,                          // les frères et sœurs de la personne centrale
  collateraux: TOUTES,                    // ceux de ses ancêtres : oncles (1), grands-oncles (2)…
  enfantsCollateraux: true,               // neveux, cousins et leur descendance
  conjoints: true,                        // les conjoints de tous ceux-là
  paternel: true,
  maternel: true,
};
const APPARENCE = {
  colorerPar: 'fiabilite',                // fiabilite | generation | patronyme | aucun
  surligner: '',                          // « fiabilite:2 », « generation:1 » ou rien
};

export const PREREGLAGES = [
  ['tout', 'Toute la famille', {}],
  ['proche', 'Famille proche', { profondeurAscendante: 2, profondeurDescendante: 2, collateraux: 1 }],
  ['lignee', 'Lignée directe', { fratrie: false, collateraux: 0 }],
  ['ascendance', 'Ascendance', { profondeurDescendante: 0, fratrie: false, collateraux: 0 }],
  ['descendance', 'Descendance', { profondeurAscendante: 0, fratrie: false, collateraux: 0 }],
];

export const affichage = { ...PERIMETRE, ...APPARENCE };

export function regler(cle, valeur) { affichage[cle] = valeur; }
export function prereglage(nom) {
  const [, , choix] = PREREGLAGES.find(([n]) => n === nom);
  Object.assign(affichage, PERIMETRE, choix);
}
export const prereglageActif = () => PREREGLAGES.find(([, , choix]) => Object.entries({ ...PERIMETRE, ...choix }).every(([c, v]) => affichage[c] === v))?.[0] ?? '';
export function toutMontrer() { Object.assign(affichage, PERIMETRE); }
export function reinitialiser() { Object.assign(affichage, PERIMETRE, APPARENCE); }
