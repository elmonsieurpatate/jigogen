/** Ce que les écrans d'administration ont en commun. */
import { aide, bouton, champ, esc, formulaireUI } from '../components/ui/composants.js';

export const taille = octets => (octets < 1e6 ? `${Math.ceil(octets / 1000)} Ko` : `${(octets / 1e6).toFixed(1).replace('.', ',')} Mo`);

export const contenu = a => (a
  ? `${a.personnes} personnes · ${a.familles} familles · ${a.fichiers} fichiers (${taille(a.octets)}) · ${a.sauvegardes} sauvegardes${a.partage ? ' · partagé par lien' : ''}`
  : 'Aucun arbre');

export const telechargement = c => bouton('Télécharger le GEDCOM', { genre: 'doux', href: `api/arbres-admin.php?ged=${c.id}`, attrs: 'download' });

/** Un effacement ne part qu'après avoir retapé l'adresse. */
export const effacement = (c, titre, explication) => `<details><summary class="lien">${titre}</summary>${formulaireUI(`${
  aide(explication)}${champ('confirmation', `Retapez ${esc(c.email)}`, '', 'type="email" required autocomplete="off" autocapitalize="off"')}${
  bouton('Effacer définitivement', { genre: 'doux danger', attrs: 'type="submit"' })}`, `data-effacer="${c.id}"`)}</details>`;
