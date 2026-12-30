/** L'arbre et la carte de l'application, tels quels, dans le cadre de la maquette. */
import { charger } from '../js/donnees.js';
import { ecranArbre, localiser } from '../js/ecrans/arbre.js';
import { ecranCarte } from '../js/ecrans/carte.js';

const zone = document.getElementById('ecran'), carte = new URLSearchParams(location.search).get('vue') === 'carte';
const dire = message => parent.postMessage(message, location.origin);

/** La page dit clair ou sombre ; le thème enregistré de l'application n'est pas changé. */
let clarte = parent.document.documentElement.style.colorScheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const teinter = () => { if (clarte) { document.documentElement.dataset.theme = clarte; delete document.documentElement.dataset.palette; } };

const dessiner = async () => {
  zone.quitter?.();
  if (carte) await ecranCarte(zone);
  else await ecranArbre(zone, { ouvrir: id => dire({ fiche: id }) });
};
// « Ouvrir sa fiche » change l'adresse : la maquette prend le relais
addEventListener('hashchange', () => {
  const m = /fiche:(.+)$/.exec(decodeURIComponent(location.hash));
  if (m) { history.replaceState(null, '', location.pathname + location.search); dire({ fiche: m[1] }); }
});
zone.addEventListener('click', e => { const b = e.target.closest('[data-fiche]'); if (b) dire({ fiche: b.dataset.fiche }); });
addEventListener('message', e => {
  if (e.origin !== location.origin) return;
  if (e.data.theme) {
    const avant = clarte;
    clarte = e.data.theme;
    teinter();
    if (avant !== clarte && zone.querySelector('.arbre-3d')) dessiner();
  }
  if (e.data.localiser) { localiser(e.data.localiser); dessiner(); }
});
await charger();
teinter();               // theme.js a posé le thème de l'application : la page de la v4 l'emporte
await dessiner();
