/**
 * Vos arbres, lus comme le fait l'application (même connexion), puis mis au
 * format des écrans de la maquette. Les écritures sont dans ecritures.js.
 */
import { bilan } from '../js/bilan.js';
import { incoherences } from '../js/controles.js';
import { centre, charger, etat } from '../js/donnees.js';
import { TYPES } from '../js/documents.js';
import { dateEnClair, rang } from '../js/modele.js';
import { LOGO, TITRE } from '../js/marque.js';
import { adresseFichier, envoyer, lire } from '../js/serveur.js';
import { ouvrirPorte } from './porte.js';
import { ecritures } from './ecritures.js';

import { APP, adresseDocument, sous, enregistrements, fiches, liensFamiliaux, mediatheque } from './modele-v4.js';

async function preparer() {
  const { arbre } = etat, gens = [...arbre.personnes.values()], familles = [...arbre.familles.values()];
  const ids = gens.map(p => p.id), place = new Map(ids.map((id, i) => [id, i]));
  const index = liste => liste.filter(id => place.has(id)).map(id => place.get(id));
  const nom = id => arbre.personnes.get(id)?.nom ?? '';
  const parRef = enregistrements(etat.gedcom);
  const [notes, classement, suivi] = etat.compte ? await Promise.all([lire('notes.php?tout=1').then(d => d.notes), lire('classement.php').then(d => d.classement), lire('suivi.php').then(d => d.suivi)]) : [[], {}, []];

  const b = bilan(arbre), alertes = incoherences(arbre).filter(a => a.ids.length);
  const citees = new Map();
  const fichesIndividuelles=fiches(etat,gens,parRef);
  fichesIndividuelles.forEach((p,i)=>p.sources.forEach(s=>{
    const k=s.ref.startsWith('@')?s.ref:s.id;
    const c=citees.get(k)??{source:s,personnes:new Set(),citations:new Set(),premier:i};
    c.personnes.add(i);c.citations.add(s.id);citees.set(k,c);
  }));
  for (const [ref,record] of parRef) if(record.tag==='SOUR'&&!citees.has(ref))citees.set(ref,{source:{title:sous(record,'TITL')||'Source sans titre',type:sous(record,'_TYPE')||'Autre',date:sous(record,'_DATE'),reference:'',url:sous(record,'_URL')},personnes:new Set(),citations:new Set(),premier:null});
  const moi = arbre.personnes.get(centre());
  const famille = moi?.patronyme ? `Famille ${moi.patronyme}` : 'Mon arbre';

  return {
    personnes: fichesIndividuelles, ids, liens: liensFamiliaux(etat,parRef, index), ...mediatheque(etat,notes, classement, parRef, ids), famille, initiale: famille.split(' ').pop()[0],
    compte: etat.compte?.email ?? 'Visiteur', ecriture: Boolean(etat.compte), admin: Boolean(etat.compte?.admin), app: APP,
    marque: { logo: etat.marque.logo || LOGO, titre: etat.marque.titre || '', nom: etat.marque.titre || TITRE },
    stats: { personnes: b.personnes, generations: b.generations, sources: b.citations, verifier: b.aVerifier, debut: b.premiere ?? '?', fin: b.derniere ?? '?' },
    barres: b.periodes.map(x => x[1]), debut: b.periodes[0]?.[0] ?? 0,
    recents: b.recents.map(p => ({ i: place.get(p.id), nom: p.nom, initiales: (p.prenom[0] ?? '') + (p.patronyme[0] ?? ''), teinte: p.sexe === 'F' ? 'rose' : 'blue' })),
    suivi,
    propositions: b.aFaire.map(x => ({ titre: x.titre, qui: x.detail, personne: x.id })),
    // l'accueil montre d'abord vos tâches, puis ce que l'arbre suggère
    afaire: [...suivi.filter(x => x.genre === 'tache' && (x.statut === 'a_faire' || x.statut === 'en_cours')).map(x => ({ titre: x.titre, qui: nom(x.personne) || 'Tâche' })),
      ...b.aFaire.filter(x => !suivi.some(s => s.titre === x.titre && s.personne === x.id)).map(x => ({ titre: x.titre, qui: x.detail }))].slice(0, 5),
    actes: etat.documents.filter(d => ['naissance', 'mariage', 'deces', 'recensement', 'militaire'].includes(d.type))
      .map(d => [d.titre, String(d.annee ?? '—'), TYPES[d.type], d.commune || '—', d.vues.length ? 'Image' : d.liens.length ? 'Lien' : 'Référence', adresseDocument(d.cle), d.vues.map(v => ({ src: adresseFichier(v), pdf: /\.pdf$/i.test(v) })),
        {liens:d.liens,pages:d.pages,transcription:d.transcription,manquants:d.manquants,depot:d.depot,personnes:d.personnes.filter(id=>place.has(id)).map(id=>({i:place.get(id),nom:nom(id)}))}]),
    tables: {
      families: familles.filter(f => f.conjoints.length > 1).map(f => [f.conjoints.map(nom).join(' – '), dateEnClair(f.mariage?.date ?? '') || '—', 'Union', f.mariage?.lieu || '—', `${f.enfants.length} enfant(s)`, `fiche:${place.get(f.conjoints[0])}`]),
      sources: [...citees.values()].sort((a,b)=>a.source.title.localeCompare(b.source.title,'fr')).map(c=>[c.source.title,c.source.date||'—',c.source.type,`${c.personnes.size} personne(s)`,`${c.citations.size} citation(s)`,c.premier!==null?`fiche-source:${c.premier}:${encodeURIComponent(c.source.id)}`: /^https?:\/\//i.test(c.source.url??'')?c.source.url:'']),
      quality: alertes.sort((x, y) => rang(arbre.personnes.get(x.ids[0]).naissance?.date) - rang(arbre.personnes.get(y.ids[0]).naissance?.date))
        .map(a => [nom(a.ids[0]), '—', a.texte, '—', 'À vérifier', `fiche:${place.get(a.ids[0])}`])
        // puis les fiches comptées « à vérifier » sur l'accueil : le même nombre des deux côtés
        .concat([...arbre.personnes.values()].filter(p => (p.niveau ?? -1) < 2).map(p => [nom(p.id), '—', 'Fiche à prouver', '—', 'À vérifier', `fiche:${place.get(p.id)}`])),
    },
  };
}

/** Met V4 à jour sans changer ses tableaux : les écrans les gardent en main. */
function reporter(cible, neuf) {
  if (Array.isArray(cible)) return void cible.splice(0, cible.length, ...neuf);
  for (const [k, v] of Object.entries(neuf)) {
    if (v && typeof v === 'object' && cible[k] && typeof cible[k] === 'object') reporter(cible[k], v);
    else cible[k] = v;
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
  await charger();
  reporter(window.V4, await preparer());
  marquer();
  dispatchEvent(new Event('v4-relu'));
}

const charge = src => new Promise((ok, ko) => document.body.append(Object.assign(document.createElement('script'), { src, async: false, onload: ok, onerror: ko })));
const dire = html => { document.getElementById('page').innerHTML = `<div class="v4-porte">${html}</div>`; };

try {
  await charger();
  if (!etat.arbre) ouvrirPorte(document.getElementById('page'));
  else {
    window.V4 = await preparer();
    window.V4api = ecritures(relire);
    window.V4relire = relire;
    window.V4sortir = async () => { await envoyer('logout.php'); location.href=location.pathname; };
    marquer();
    document.documentElement.classList.toggle('v4-lecture', !window.V4.ecriture);
    for (const src of ['../vendor/leaflet/leaflet.js', 'ui.js', 'icones.js', 'coque.js', 'historique.js', 'cadres.js', 'vignettes.js', 'choix.js', 'nav.js', 'liens.js', 'galerie.js', 'accueil.js', 'listes.js', 'suivi.js', 'media-util.js', 'media.js', 'person.js', 'app.js']) await charge(src);
  }
} catch (e) {
  console.error(e);
  dire('<p>L’arbre n’a pas pu être chargé. Rechargez la page.</p>');
}
