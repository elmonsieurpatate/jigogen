/** La page « Partage ». */
import { tete } from '../components/ui/composants.js';
import { monterPartage } from './partage.js';

export function ecranPartage(zone) {
  zone.innerHTML = `${tete('Partage', 'Montrer votre arbre à quelqu’un.')}<div></div>`;
  monterPartage(zone.lastElementChild);
}
