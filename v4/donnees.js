/**
 * Vos arbres, lus comme le fait l'application (même connexion), puis mis au
 * format des écrans de la maquette. Les écritures sont dans ecritures.js.
 */
import { centre, charger, etat, verifierContexte, purgerContexte } from '../js/donnees.js';
import { envoyer, lire } from '../js/serveur.js';
import { ouvrirPorte } from './porte.js';
import { ecritures } from './ecritures.js?v=20270101-ficheunique1';
import { projeterV4 } from './projection.js?v=20270101-ficheunique1';
import { migrerAdresse } from './adresse-ancienne.js';


async function preparer() {
  const contexte=etat.compteId;
  const [notes,classement,suivi,entourage]=etat.compte?await Promise.all([
    lire('notes.php?tout=1').then(d=>d.notes),
    lire('classement.php').then(d=>d.classement),
    lire('suivi.php').then(d=>d.suivi),
    lire('entourage.php').then(d=>d.entourage??[]),
  ]):[[],{},[],[]];
  await verifierContexte(contexte);
  if(etat.compteId!==contexte||!etat.arbre)throw Object.assign(new Error('Le compte a changé.'),{statut:401});
  return {...projeterV4(etat,notes,classement,suivi,centre()),entourage,versionArbre:etat.version};
}

/** Met V4 à jour sans changer ses tableaux : les écrans les gardent en main. */
function reporter(cible, neuf) {
  if (Array.isArray(cible)) {
    cible.length = 0;
    for (const item of neuf) cible.push(item);
    return;
  }
  for(const key of Object.keys(cible)) if(!Object.hasOwn(neuf,key)) delete cible[key];
  for (const [k,v] of Object.entries(neuf)) {
    const ancien=cible[k];
    if (v && ancien && typeof v === 'object' && typeof ancien === 'object' && Array.isArray(v)===Array.isArray(ancien)) reporter(ancien,v);
    else cible[k]=v;
  }
}
/** Le nom et l'icône de l'onglet du navigateur. */
function marquer() {
  const { logo, nom } = window.V4.marque;
  document.title = nom;
  let icone = document.querySelector('link[rel="icon"]');
  if (!icone) document.head.append(icone = Object.assign(document.createElement('link'), { rel: 'icon' }));
  icone.href = logo;
}
async function relire() {
  try {
    await charger();
    if(!etat.arbre) throw Object.assign(new Error('Arbre indisponible.'),{statut:401});
    const neuf = await preparer();
    const detail={anciensIds:[...window.V4.ids]};
    dispatchEvent(new CustomEvent('v4-avant-relecture',{detail}));
    reporter(window.V4, neuf);
    marquer();
    dispatchEvent(new CustomEvent('v4-relu',{detail}));
  } catch(e) {
    if(e.statut===401||e.statut===403) {
      purgerContexte();
      dispatchEvent(new Event('v4-session-invalide'));
      if(!window.V4sessionTerminee){window.V4=null;document.getElementById('jigo').replaceChildren();location.replace(location.pathname+location.search);}
    }
    throw e;
  }
}

// Les modules classiques chargés par l’entrée partagent sa révision.
const revision = new URL(import.meta.url).searchParams.get('v');
const modules = ['ui.js', 'icones.js', 'espaces.js', 'coque.js', 'recherche-globale.js', 'historique.js', 'cadres.js', 'vignettes.js', 'choix.js', 'nav.js', 'liens.js', 'galerie.js', 'accueil.js', 'listes.js', 'entourage.js', 'suivi.js', 'media-util.js', 'media-classement.js', 'media.js', 'person.js', 'app.js'].map(src => {
  const url = new URL(src, import.meta.url);
  if (revision) url.searchParams.set('v', revision);
  return url.href;
});
// Les téléchargements se chevauchent ; l'exécution conserve l'ordre des modules
// classiques et s'arrête au premier échec, comme avant.
function prechargerModules() {
  for (const href of modules) {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'script', href }));
  }
}
const charge = src => new Promise((ok, ko) => {
  document.body.append(Object.assign(document.createElement('script'), { src, async: false, onload: ok, onerror: ko }));
});
const dire = html => { document.getElementById('page').innerHTML = `<div class="v4-porte">${html}</div>`; };

const migration = migrerAdresse(location.href, new URL('../', import.meta.url));
if (migration?.legacy) location.replace(migration.url.href);
else try {
  if (migration) history.replaceState(null, '', migration.url.href);
  await charger();
  if (!etat.arbre || (!etat.compte && new URLSearchParams(location.search).has('connexion'))) ouvrirPorte(document.getElementById('page'));
  else {
    prechargerModules();
    window.V4 = await preparer();
    if(etat.compte && new URLSearchParams(location.search).has('connexion')) history.replaceState(null,'',location.pathname+(new URLSearchParams(location.search).has('arbre')?'?arbre='+encodeURIComponent(new URLSearchParams(location.search).get('arbre')):'')+location.hash);
    window.V4api = ecritures(relire);
    window.V4arbres = async (action, data={}) => action==='membres'?lire('espaces.php?membres=1'):envoyer('espaces.php',{action,...data});
    window.V4relire = relire;
    window.V4sortir = async () => { await envoyer('logout.php'); purgerContexte(); if(window.V4sessionTerminee)window.V4sessionTerminee();else location.replace(location.pathname); };
    marquer();
    document.documentElement.classList.toggle('v4-lecture', !window.V4.ecriture);
    for (const src of modules) await charge(src);
  }
} catch (e) {
  console.error(e);
  dire('<p>L’arbre n’a pas pu être chargé.</p><a href="'+location.pathname+'">Revenir à mon arbre principal</a>');
}
