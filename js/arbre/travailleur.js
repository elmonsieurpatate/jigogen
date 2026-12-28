/** Le calcul de la disposition, à l'écart : l'écran reste fluide. */
import '../../../vendor/d3.v7.min.js';
import { disposition } from './disposition.js';
import { force } from './force.js';

self.onmessage = ({ data: { numero, arbre, moi, vue } }) => {
  try { self.postMessage({ numero, dessin: vue === 'force' ? force(arbre, moi) : disposition(arbre, moi, vue) }); }
  catch (e) { self.postMessage({ numero, erreur: e.message }); }
};
