/** Administration › Sauvegarde : tout emporter, tout remettre. */
import { adresseSiteComplet } from '../serveur.js';
import { aide, bouton, carte, tete } from '../components/ui/composants.js';
import { monterRestauration } from './restauration.js';

export function ecranSauvegarde(zone) {
  zone.innerHTML = `${tete('Sauvegarde complète', 'Pour changer d’hébergeur ou revenir en arrière.')}
    ${carte(`<div class="carte-corps">${aide('Tous les comptes, arbres, photos, documents, notes et réglages, en un seul fichier. <strong>Il contient des données personnelles : gardez-le chez vous.</strong>')}
    ${bouton('Télécharger la sauvegarde', { href: adresseSiteComplet, attrs: 'download' })}</div>`, { titre: 'Sauvegarder' })}<div class="suite"></div>`;
  monterRestauration(zone.lastElementChild);
}
