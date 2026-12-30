/** L'arbre et la carte de l'application, tels quels, dans le cadre de la maquette. */
import { charger, etat } from '../js/donnees.js';
import { ecranArbre, localiser } from '../js/ecrans/arbre.js';
import { monterParente } from '../js/ecrans/arbre-parente.js';
import { ecranCarte } from '../js/ecrans/carte.js';

const zone = document.getElementById('ecran'), vue = new URLSearchParams(location.search).get('vue');
const dire = message => parent.postMessage(message, location.origin);
const params = new URLSearchParams(location.search);

/** La page dit clair ou sombre ; le thème enregistré de l'application n'est pas changé. */
let clarte = parent.document.documentElement.style.colorScheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const teinter = () => { if (clarte) { document.documentElement.dataset.theme = clarte; delete document.documentElement.dataset.palette; } };

async function parente() {
  zone.classList.add('plein');
  zone.innerHTML = '<div class="arbre-toile"><svg class="arbre-dessin" width="100%" height="100%"><g class="arbre-plan"></g></svg><p class="arbre-attente">Préparation…</p></div>';
  await monterParente(zone, zone.firstElementChild, etat.arbre, { changerDeVue: () => {}, redessiner: parente, ouvrir: id => dire({ fiche: id }) });
}
/** Les écrans de gestion et d'administration de l'application, en onglets. */
const GESTION = {
  share: [['partage', 'Partage']],
  import: [['importer', 'Importer'], ['exporter', 'Exporter'], ['rattacher', 'Rattacher un proche']],
  backup: [['sauvegardes', 'Sauvegardes'], ['sauvegarde', 'Sauvegarde complète', true]],
  admin: [['reglages', 'Logo et paramètres'], ['compte', 'Mon compte'], ['membres', 'Membres', true], ['arbres', 'Arbres', true], ['acces', 'Accès', true], ['vues', 'Vues de l’arbre', true], ['dot', 'Assistant Dot', true]],
};
let onglet = '';
async function gestion() {
  const { section } = await import('../js/menu.js');
  zone.classList.add('v4-gestion');
  const onglets = GESTION[params.get('page')].filter(([, , admin]) => !admin || etat.compte?.admin);
  onglet ||= onglets[0][0];
  zone.innerHTML = `<nav class="v4-onglets">${onglets.map(([id, nom]) => `<button type="button" data-onglet="${id}" aria-selected="${id === onglet}">${nom}</button>`).join('')}</nav><div></div>`;
  const corps = zone.lastElementChild;
  zone.querySelector('nav').onclick = e => { const b = e.target.closest('[data-onglet]'); if (b) { onglet = b.dataset.onglet; dessiner(); } };
  corps.rafraichir = null;
  await section(onglet).ecran(corps, {
    quoi: '',
    ouvrir: () => {},
    async recharger() { await charger(); dire({ relu: true }); await dessiner(); },
  });
}
const dessiner = async () => {
  zone.querySelector(':scope>div')?.quitter?.();
  zone.quitter?.();
  if (vue === 'gestion') return gestion();
  if (vue === 'carte') await ecranCarte(zone);
  else if (vue === 'parente') await parente();
  else await ecranArbre(zone, { ouvrir: id => dire({ fiche: id }) });
};
// « Ouvrir sa fiche » change l'adresse : la maquette prend le relais
addEventListener('hashchange', () => {
  // « voir l’arbre » depuis les paramètres
  if (vue === 'gestion' && location.hash === '#arbre') { history.replaceState(null, '', location.pathname + location.search); dire({ page: 'tree' }); return; }
  const m = /fiche:(.+)$/.exec(decodeURIComponent(location.hash));
  if (m) { history.replaceState(null, '', location.pathname + location.search); dire({ fiche: m[1] }); }
});
zone.addEventListener('click', e => { const b = e.target.closest('[data-fiche]'); if (b) { e.preventDefault(); dire({ fiche: b.dataset.fiche }); } });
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
if (params.get('localiser')) localiser(params.get('localiser'));
teinter();               // theme.js a posé le thème de l'application : la page de la v4 l'emporte
await dessiner();
