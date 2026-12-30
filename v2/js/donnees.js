/**
 * Les données de la v2 : celles de l'application, lues par ses propres modules et
 * les mêmes adresses. La v2 n'écrit jamais rien.
 */
import { contexte } from '../../js/biblio.js';
import { charger, etat } from '../../js/donnees.js';
import { liste as listeNotes, une } from '../../js/notes.js';

export { etat };
export let ctx = null;

export async function lireTout() {
  await charger();
  ctx = etat.arbre ? contexte(etat.arbre, etat.moi) : null;
}

let notes = null;
export const lesNotes = async () => (notes ??= await listeNotes());
export const uneNote = id => une(id);
export const personne = id => etat.arbre.personnes.get(id);
export const documentsDe = id => etat.documents.filter(d => d.personnes.includes(id));
