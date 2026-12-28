/** Chercher une personne : une seule façon de comparer les textes. */
import { plier } from './ui/html.js';

export const motsDe = texte => plier(texte).split(/\s+/).filter(Boolean);

/** Tous les mots saisis sont-ils dans le texte, dans n'importe quel ordre ? */
export const contient = (texte, mots) => { const t = plier(texte); return mots.every(m => t.includes(m)); };

/**
 * gens : [{ id, nom, detail, autres }]. D'abord ceux dont un mot du nom
 * commence par le premier mot saisi.
 */
export function chercherPersonnes(gens, saisie) {
  const mots = motsDe(saisie);
  if (!mots.length) return [];
  const loin = p => (motsDe(p.nom).some(m => m.startsWith(mots[0])) ? 0 : 1);
  return gens.filter(p => contient(`${p.nom} ${p.detail} ${p.autres ?? ''}`, mots))
    .sort((a, b) => loin(a) - loin(b) || a.nom.localeCompare(b.nom, 'fr'));
}
