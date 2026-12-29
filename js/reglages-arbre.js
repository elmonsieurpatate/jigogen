/** Les options d'affichage de l'arbre : les mêmes sur le graphe et dans Paramètres. */
import { affichage, TOUTES } from './affichage.js';
import { NIVEAUX } from './filtres.js';
import { liste } from './ui/composants.js';

const NOMBRES = [...[0, 1, 2, 3, 4, 5, 6].map(n => [n, n]), [TOUTES, 'Toutes']];
const SURLIGNAGES = [['', 'Rien'], ...NIVEAUX.map((n, i) => [`fiabilite:${i}`, n]), ...[0, 1, 2, 3, 4].map(i => [`generation:${i}`, `Génération ${i}`])];
const REGLAGES = [
  ['collateraux', 'Fratries', 'Frères, sœurs, oncles…', [['aucun', 'Aucune'], ['lignee', 'Lignée'], ['tous', 'Toutes']]],
  ['conjointsCollateraux', 'Leurs conjoints', '', [['oui', 'Oui'], ['non', 'Non']]],
  ['profondeurAscendante', 'Générations au-dessus', 'Parents, grands-parents…', NOMBRES],
  ['profondeurDescendante', 'Générations en dessous', 'Enfants, petits-enfants…', NOMBRES],
  ['colorerPar', 'Colorer par', 'La couleur des fiches.', [['fiabilite', 'Fiabilité'], ['generation', 'Génération'], ['patronyme', 'Nom'], ['aucun', 'Aucun']]],
  ['surligner', 'Surligner', 'Fait ressortir une partie.', SURLIGNAGES],
];

export const reglage = (titre, detail, controle) => `<div class="reglage-rang"><div><strong>${titre}</strong>${detail ? `<small>${detail}</small>` : ''}</div>${controle}</div>`;
export const selecteur = (cle, titre, options, actif) => liste(cle, '', options, actif, `data-reglage="${cle}" aria-label="${titre}"`);

export const reglagesArbre = () => REGLAGES.map(([cle, titre, detail, options]) => reglage(titre, detail, selecteur(cle, titre, options, affichage[cle]))).join('');
