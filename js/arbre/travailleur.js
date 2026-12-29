/** Le calcul de la disposition, à l'écart : l'écran reste fluide. */
import '../../../vendor/d3.v7.min.js';
import { arbre3 } from './arbre3.js';
import { croisementsDe } from './croisements.js';
import { disposition } from './disposition.js';
import { epurer } from './epure.js';
import { famille, plusReliee } from './famille.js';
import { force } from './force.js';

/** « Arbre 2 » et « 3 » essaient aussi de partir de l'ordre de « Force » et d'« Arbre ». */
function ordonne(dessiner, arbre, moi) {
  const graines = [force(arbre, moi), disposition(arbre, moi, 'arbre')].map(d => id => d.noeuds.get(id)?.x);
  return dessiner(arbre, famille(arbre, plusReliee(arbre)), graines);
}

function calculer(arbre, moi, vue) {
  if (vue === 'force') return force(arbre, moi);
  return vue === 'epure' ? ordonne(epurer, arbre, moi) : vue === 'arbre3' ? ordonne(arbre3, arbre, moi) : disposition(arbre, moi, vue);
}

/** Le nombre de liens qui se croisent, pour comparer les vues entre elles. */
function compter(arbre, moi, dessin) {
  dessin.croisements ??= croisementsDe(famille(arbre, moi).unions, dessin.noeuds, dessin.losanges);
  return dessin;
}

self.onmessage = ({ data: { numero, arbre, moi, vue } }) => {
  try { self.postMessage({ numero, dessin: compter(arbre, moi, calculer(arbre, moi, vue)) }); }
  catch (e) { self.postMessage({ numero, erreur: e.message }); }
};
