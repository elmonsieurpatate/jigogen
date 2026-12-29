/** Le calcul de la disposition, à l'écart : l'écran reste fluide. */
import '../../../vendor/d3.v7.min.js';
import { arbre3 } from './arbre3.js';
import { croisementsDe } from './croisements.js';
import { disposition } from './disposition.js';
import { epurer } from './epure.js';
import { famille, plusReliee } from './famille.js';
import { force } from './force.js';

/** « Arbre 1 » et « Temps » essaient aussi de partir de l'ordre d'« Arbre 2 ». « Force » n'apportait rien et coûtait cher. */
function ordonne(arbre, moi, options) {
  const deux = disposition(arbre, moi), graines = [id => deux.noeuds.get(id)?.x];
  return epurer(arbre, famille(arbre, plusReliee(arbre)), graines, options);
}

function calculer(arbre, moi, vue) {
  if (vue === 'force') return force(arbre, moi);
  if (vue === 'epure' || vue === 'temps') return ordonne(arbre, moi, { temps: vue === 'temps' });
  return vue === 'arbre3' ? arbre3(arbre, famille(arbre, moi)) : disposition(arbre, moi);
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
