/** L'arbre et la carte de l'application, tels quels, dans le cadre de la maquette. */
import { charger, etat } from '../js/donnees.js';
import { ecranArbre, localiser } from '../js/ecrans/arbre.js';
import { monterParente } from '../js/ecrans/arbre-parente.js';
import { ecranCarte } from '../js/ecrans/carte.js';

const zone = document.getElementById('ecran'), vue = new URLSearchParams(location.search).get('vue');
const dire = message => parent.postMessage(message, location.origin);

/** La page dit clair ou sombre ; le thème enregistré de l'application n'est pas changé. */
let clarte = parent.document.documentElement.style.colorScheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const teinter = () => { if (clarte) { document.documentElement.dataset.theme = clarte; delete document.documentElement.dataset.palette; } };

async function parente() {
  zone.classList.add('plein');
  zone.innerHTML = '<div class="arbre-toile"><svg class="arbre-dessin" width="100%" height="100%"><g class="arbre-plan"></g></svg><p class="arbre-attente">Préparation…</p></div>';
  await monterParente(zone, zone.firstElementChild, etat.arbre, { changerDeVue: () => {}, redessiner: parente, ouvrir: id => dire({ fiche: id }) });
}
const dessiner = async () => {
  zone.quitter?.();
  if (vue === 'carte') await ecranCarte(zone);
  else if (vue === 'parente') await parente();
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
