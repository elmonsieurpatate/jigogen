/** Les personnes proposées sous un champ pendant la saisie. */
import { chercherPersonnes } from '../recherche.js';
import { aide, groupe, ligne } from '../components/ui/composants.js';

const MONTREES = 6;

/** attributs(p) : ce que fait le choix (ouvrir la fiche, filtrer…). */
export function propositions(gens, saisie, attributs) {
  const trouves = chercherPersonnes(gens, saisie);
  if (!trouves.length) return '';
  return groupe('', trouves.slice(0, MONTREES).map(p => ligne({ titre: p.nom, detail: p.detail, apres: '', attrs: attributs(p) })).join(''))
    + (trouves.length > MONTREES ? aide(`${trouves.length - MONTREES} autres : précisez.`) : '');
}
