/**
 * L'écran d'arbre de l'application, tel quel, nourri de la famille inventée.
 * Aucun moteur n'est recopié ni modifié : seule la page autour est la maquette.
 */
import { ecranArbre, localiser } from '../../js/ecrans/arbre.js';
import { etat } from '../../js/donnees.js';
import { modele } from '../../js/modele.js';
import { gedcom } from './donnees.js';

const zone = document.getElementById('ecran');
const dire = message => parent.postMessage(message, location.origin);
const idMaquette = ref => ref.replace(/@/g, '').toLowerCase();

etat.gedcom = gedcom();
etat.arbre = modele(etat.gedcom);
etat.moi = '@LOUIS@';

const dessiner = async () => {
  zone.quitter?.();
  await ecranArbre(zone, { ouvrir: id => dire({ fiche: idMaquette(id) }) });
  dire({ pret: true });
};
// « Ouvrir sa fiche » du menu d'une carte change l'adresse : la maquette prend le relais
addEventListener('hashchange', () => {
  const m = /fiche:(.+)$/.exec(decodeURIComponent(location.hash));
  if (m) { history.replaceState(null, '', location.pathname); dire({ fiche: idMaquette(m[1]) }); }
});
addEventListener('message', e => {
  if (e.origin !== location.origin) return;
  // les couleurs suivent d'elles-mêmes ; seule la 3D doit être redessinée, sans déplacer les autres vues
  if (e.data.theme) { window.theme.choisir(e.data.theme); if (zone.querySelector('.arbre-3d')) dessiner(); }
  if (e.data.localiser) { localiser(`@${e.data.localiser.toUpperCase()}@`); dessiner(); }
});
dessiner();
