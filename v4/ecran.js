import { UI } from '../components/ui/index.js';
import { arbreFamilial } from '../js/modele.js';
/** L'arbre et la carte de l'application, tels quels, dans le cadre de la maquette. */
import { charger, etat } from '../js/donnees.js';
import { ecranArbre, localiser } from '../js/ecrans/arbre.js';
import { monterParente } from '../js/ecrans/arbre-parente.js';
import { ecranCarte } from '../js/ecrans/carte.js';

const zone = document.getElementById('ecran'), vue = new URLSearchParams(location.search).get('vue');
const dire = message => {
  if(message.fiche){
    try{if(parent.V4ouvrirDepuisCadre?.(window.frameElement,message.fiche,message.tab))return;}catch{/* Parent isolé : message normal. */}
  }
  parent.postMessage(message,location.origin);
};
const params = new URLSearchParams(location.search);
let quitte=false;
window.addEventListener('pagehide',()=>{quitte=true;});
window.addEventListener('pageshow',()=>{quitte=false;});
function erreurCadre(erreur){
  if(quitte||!zone.isConnected)return;
  // Une navigation peut annuler le chargement du cadre précédent. Si la vue
  // est toujours ouverte, afficher une récupération explicite plutôt qu'un écran figé.
  const message=document.createElement('p');message.setAttribute('role','alert');
  message.textContent='Impossible de charger cet écran. '+(erreur?.message||'Réessayez.');
  const bouton=UI.buttonNode('Réessayer', 'bouton');
  bouton.addEventListener('click',()=>location.reload());
  zone.replaceChildren(message,bouton);
}

const fenetres=()=>[...document.querySelectorAll('dialog[open]')];
let derniereProfondeur=0;
new MutationObserver(()=>{const n=fenetres().length;if(n!==derniereProfondeur){derniereProfondeur=n;dire({fenetres:n});}}).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
function fermerFenetre(){const d=fenetres().at(-1);if(d&&d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();dire({fenetres:fenetres().length});}
// Le compte et les calculs Sosa de la coque suivent la référence enregistrée.
addEventListener('genea-reference', () => { if (etat.compte && vue !== 'gestion') dire({ relu: true }); });

async function parente() {
  zone.classList.add('plein');
  zone.innerHTML = '<div class="arbre-toile"><svg class="arbre-dessin" width="100%" height="100%"><g class="arbre-plan"></g></svg><p class="arbre-attente">Préparation…</p></div>';
  await monterParente(zone, zone.firstElementChild, arbreFamilial(etat.arbre), { changerDeVue: () => {}, redessiner: parente, ouvrir: (id,tab='profile') => dire({ fiche:id,tab }) });
}
/** Les écrans de gestion et d'administration de l'application, en onglets. */
const GESTION = {
  share: [['partage', 'Partage']],
  import: [['importer', 'Importer']],
  backup: [['sauvegardes', 'Sauvegardes'], ['sauvegarde', 'Sauvegarde complète', true]],
  account: [['compte','Mon compte'],['reglages','Logo et paramètres']],
  admin: [['membres', 'Membres', true], ['arbres', 'Arbres', true], ['acces', 'Accès', true], ['vues', 'Vues de l’arbre', true], ['dot', 'Assistant Dot', true]],
};
let onglet = '';
async function gestion() {
  const { section } = await import('../js/menu.js');
  zone.classList.add('v4-gestion');
  const onglets = (GESTION[params.get('page')] ?? []).filter(([, , admin]) => !admin || etat.compte?.admin);
  if (!onglets.length) { zone.textContent='Écran indisponible.'; return; }
  onglet ||= onglets[0][0];
  zone.innerHTML = `<nav class="v4-onglets"${onglets.length > 1 ? '' : ' hidden'}>${onglets.map(([id, nom]) => UI.button(`type="button" data-onglet="${id}" aria-selected="${id === onglet}"`, String(nom))).join('')}</nav><div></div>`;
  const corps = zone.lastElementChild;
  zone.querySelector('nav').onclick = e => { const b = e.target.closest('[data-onglet]'); if (b) { onglet = b.dataset.onglet; dessiner().catch(erreurCadre); } };
  corps.rafraichir = null;
  await section(onglet).ecran(corps, {
    quoi: '',
    seulement: { importer: 'echange', sauvegardes: 'sauvegardes' }[onglet],
    ouvrir: () => {},
    archiveImportee() { dire({ relu: true }); },
    async recharger() { await charger(); dire({ relu: true }); await dessiner(); },
  });
}
const dessiner = async () => {
  zone.querySelector(':scope>div')?.quitter?.();
  zone.quitter?.();
  if (vue === 'gestion') return gestion();
  if (vue === 'carte') await ecranCarte(zone);
  else if (vue === 'parente') await parente();
  else await ecranArbre(zone, { ouvrir: (id,tab='profile') => dire({ fiche:id,tab }) });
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
  if (e.origin !== location.origin || e.source !== parent || !e.data || typeof e.data !== 'object') return;
  if(e.data.fermerFenetre){fermerFenetre();return;}
  if(e.data.masquer){for(const d of fenetres().reverse())if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return;}
  if (e.data.theme) {
    const avant = document.documentElement.dataset.theme + (document.documentElement.dataset.palette ?? '');
    window.theme.choisir(e.data.theme);
    if (avant !== document.documentElement.dataset.theme + (document.documentElement.dataset.palette ?? '') && zone.querySelector('.arbre-3d')) dessiner().catch(erreurCadre);
  }
  if (e.data.localiser) { localiser(e.data.localiser); dessiner().catch(erreurCadre); }
});
async function initialiser(){
  await charger();
  if(quitte)return;
  if(!etat.arbre){zone.textContent='Arbre indisponible. Rechargez la page.';return;}
  // Le même sélecteur de personnes est utilisé dans les cadres, sans dépendre de leur parent.
  const personnes=[...((vue === 'gestion' ? etat.arbre : arbreFamilial(etat.arbre))?.personnes.values()??[])];
  window.V4={
    ids:personnes.map(p=>p.id),
    personnes:personnes.map(p=>({first:p.prenom,last:p.patronyme,alias:p.nomNaissance||'',events:[{type:'Naissance',date:p.naissance?.date,place:p.naissance?.lieu},{type:'Décès',date:p.deces?.date,place:p.deces?.lieu}]})),
  };
  if(params.get('localiser'))localiser(params.get('localiser'));
  await dessiner();
}
await initialiser().catch(erreurCadre);