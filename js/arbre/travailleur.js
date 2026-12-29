/** Le calcul de la disposition, à l'écart : l'écran reste fluide. */
import '../../../vendor/d3.v7.min.js';
import { croisementsDe } from './croisements.js';
import { disposition } from './disposition.js';
import { famille } from './famille.js';
import { force } from './force.js';

function calculer(arbre, moi, vue) {
  if (vue === 'force') return force(arbre, moi);
  return vue === 'epure' ? force(arbre, moi, { descend: true }) : disposition(arbre, moi, vue);
}

/** Le nombre de liens qui se croisent, pour comparer les vues entre elles. */
function compter(arbre, moi, dessin) {
  dessin.croisements = croisementsDe(famille(arbre, moi).unions, dessin.noeuds, dessin.losanges);
  return dessin;
}

self.onmessage = ({ data: { numero, arbre, moi, vue } }) => {
  try { self.postMessage({ numero, dessin: compter(arbre, moi, calculer(arbre, moi, vue)) }); }
  catch (e) { self.postMessage({ numero, erreur: e.message }); }
};
