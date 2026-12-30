/**
 * Vos arbres, lus comme le fait l'application (même connexion), puis mis au
 * format des écrans de la maquette. Les écritures sont dans ecritures.js.
 */
import { bilan } from '../js/bilan.js';
import { incoherences } from '../js/controles.js';
import { centre, charger, etat } from '../js/donnees.js';
import { TYPES, typeDe } from '../js/documents.js';
import { enfant, enfants, lire as arbreGedcom, valeur } from '../js/gedcom.js';
import { dateEnClair, enVie, rang } from '../js/modele.js';
import { LOGO, TITRE } from '../js/marque.js';
import { adresseFichier, lire } from '../js/serveur.js';
import { ecritures } from './ecritures.js';

const APP = '../';
const MOIS = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };
/** Une date exacte en ISO, que la maquette sait écrire ; les autres en clair. */
const date = (d = '') => {
  const m = /^(?:(\d{1,2}) )?([A-Z]{3}) (\d{4})$/.exec(d);
  return m && MOIS[m[2]] ? [m[3], MOIS[m[2]], m[1]?.padStart(2, '0')].filter(Boolean).join('-') : dateEnClair(d);
};
const FIABILITE = ['À vérifier', 'Hypothèse', 'Probable', 'Prouvée'];
export const EVENEMENTS = { BIRT: 'Naissance', BAPM: 'Baptême', CHR: 'Baptême', MARR: 'Mariage', DIV: 'Divorce', DEAT: 'Décès', BURI: 'Sépulture', CREM: 'Sépulture', CENS: 'Recensement', RESI: 'Résidence', OCCU: 'Profession' };
const DE_FAMILLE = ['MARR', 'DIV'];
const adresseDocument = cle => `${APP}#biblio/${encodeURIComponent(`doc:${cle}`)}`;
/** Les images des notes sont écrites « api/… » depuis la racine du site. */
const depuisIci = html => String(html ?? '').replace(/(src|href)="api\/media\.php/g, '$1="../api/media.php');

const sous = (n, tag) => valeur(enfant(n, tag));
/** Tous les « SOUR » d'un enregistrement, avec leur citation. */
const citations = n => n.fils.flatMap(f => [...(f.tag === 'SOUR' && f.reste ? [f] : []), ...citations(f)]);

/** L'arbre relu ligne à ligne : ce que le modèle de l'application ne garde pas. */
function enregistrements() {
  const parRef = new Map();
  for (const f of arbreGedcom(etat.gedcom).fils) if (f.ref) parRef.set(f.ref, f);
  return parRef;
}

function evenements(record, cible, tags) {
  const rangs = {};
  return record.fils.flatMap(n => {
    const rg = rangs[n.tag] = (rangs[n.tag] ?? -1) + 1;
    const nom = sous(n, 'TYPE');
    if (!tags.includes(n.tag)) return [];
    const type = EVENEMENTS[n.tag] ?? (nom === 'Service militaire' ? nom : 'Autre');
    const source = enfants(n, 'SOUR').map(valeur).find(v => v.startsWith('@')) ?? '';
    const autres = [n.tag === 'OCCU' ? valeur(n) : '', type === 'Autre' ? nom : '', sous(n, 'NOTE')].filter(Boolean);
    return [{ id: `${cible}|${n.tag}|${rg}`, type, date: date(sous(n, 'DATE')), place: sous(n, 'PLAC'), certainty: sous(n, '_FIABILITE') || 'Référence indiquée', source, details: autres.join('\n'), note: sous(n, 'NOTE'), nom }];
  });
}

function sourcesDe(record, cible, parRef) {
  const vues = new Map();
  enfants(record, 'SOUR').forEach((n, i) => {
    if (!valeur(n).startsWith('@') && valeur(n) !== 'Appréciation personnelle') vues.set(`inline:${i}`, { id: `inline:${i}`, cible, title: valeur(n), type: 'Autre', date: '', repository: '', reference: sous(n, 'PAGE'), url: '', notes: '' });
  });
  for (const c of citations(record)) {
    const ref = valeur(c), s = parRef.get(ref);
    if (!s || (vues.has(ref) && vues.get(ref).reference)) continue;
    const depot = sous(s, 'REPO');
    vues.set(ref, { id: ref, cible, title: sous(s, 'TITL') || 'Source sans titre', type: sous(s, '_TYPE') || 'Autre', date: sous(s, '_DATE'), repository: depot.startsWith('@') ? sous(parRef.get(depot), 'NAME') : depot, reference: sous(c, 'PAGE'), url: sous(s, '_URL'), notes: sous(s, 'NOTE') });
  }
  return [...vues.values()];
}

function fiches(gens, parRef) {
  const { arbre } = etat;
  return gens.map(p => {
    const record = parRef.get(p.id);
    const unions = p.enCouple.flatMap(ref => {
      const f = parRef.get(ref), autre = arbre.personnes.get(arbre.familles.get(ref)?.conjoints.find(c => c !== p.id))?.nom;
      return f ? evenements(f, ref, DE_FAMILLE).map(e => ({ ...e, details: [autre && `Union avec ${autre}`, e.note].filter(Boolean).join('\n') })) : [];
    });
    const individuels = evenements(record, p.id, ['BIRT', 'BAPM', 'CHR', 'DEAT', 'BURI', 'CREM', 'CENS', 'RESI', 'OCCU', 'EDUC', 'EMIG', 'IMMI', 'NATU', 'RETI', 'EVEN']);
    const sources = [...sourcesDe(record, p.id, parRef), ...p.enCouple.flatMap(ref => (parRef.get(ref) ? sourcesDe(parRef.get(ref), ref, parRef) : []))];
    const jeune = p.nomNaissance ? `née ${p.nomNaissance}` : '';
    return {
      first: p.prenom, last: p.patronyme || (p.prenom ? '' : p.nom), alias: sous(record, '_ALIAS') || jeune,
      sex: { M: 'Homme', F: 'Femme' }[p.sexe] ?? 'Non renseigné', life: p.deces ? 'Décédé(e)' : p.vivant === 'oui' || (p.vivant !== 'non' && enVie(p)) ? 'Vivant(e)' : 'Non renseigné',
      occupation: p.metier, residence: sous(record, '_DOMICILE'), generation: sous(record, '_GENERATION'), sosa: sous(record, '_SOSA'),
      certainty: sous(record, '_FIABILITE') || (p.niveau === null ? (p.citations ? 'Référence indiquée' : 'À vérifier') : FIABILITE[p.niveau]),
      bio: p.notes.join('\n\n'), photo: p.photo ? adresseFichier(p.photo) : '', events: [...individuels, ...unions], sources: [...new Map(sources.map(s => [s.id, s])).values()],
    };
  });
}

function liensFamiliaux(parRef, index) {
  return [...etat.arbre.familles].flatMap(([ref, f]) => {
    const couple = index(f.conjoints), record = parRef.get(ref);
    return [
      ...(couple.length > 1 ? [{ type: 'partner', fam: ref, a: couple[0], b: couple[1], date: date(f.mariage?.date), place: f.mariage?.lieu ?? '', certainty: sous(record, '_FIABILITE') || 'Référence indiquée', notes: sous(record, 'NOTE') }] : []),
      ...index(f.enfants).flatMap((b, i) => {
        const famc = enfants(parRef.get(f.enfants[i]), 'FAMC').find(n => valeur(n) === ref);
        return couple.map(a => ({ type: 'parent', fam: ref, a, b, date: '', place: '', certainty: sous(famc, '_FIABILITE') || 'Référence indiquée', notes: sous(famc, 'NOTE') }));
      }),
    ];
  });
}

/** La médiathèque : les médias de l'arbre, et les dossiers, textes et fichiers du compte. */
function mediatheque(notes, classement, parRef, ids) {
  const place = new Map(ids.map((id, i) => [id, i]));
  const gens = liste => (liste ?? []).filter(id => place.has(id)).map(id => place.get(id));
  // « p:@I3@ » est le dossier d'une personne : la maquette le numérote
  const dossier = d => (d?.startsWith('p:') ? `person-${place.get(d.slice(2))}` : d);
  const genres = Object.entries(TYPES);
  const dossiers = [
    { id: 'branches', parent: 'root', name: 'Documents' }, ...genres.map(([t, nom]) => ({ id: `type-${t}`, parent: 'branches', name: nom })),
    { id: 'research', parent: 'root', name: 'Notes de recherche' }, { id: 'people', parent: 'root', name: 'Personnes' }, { id: 'unclassified', parent: 'root', name: 'Non classés' },
  ];
  const dossierNote = n => dossier(classement[`n${n.id}`]?.dossier) || (n.parent_id ? `note-${n.parent_id}` : 'research');
  for (const n of notes.filter(x => Number(x.dossier) === 1)) dossiers.push({ id: `note-${n.id}`, parent: classement[`n${n.id}`]?.corbeille ? 'trash' : dossierNote(n), name: n.titre, note: n.id, version: n.version, dans: n.parent_id });
  const liaisons = new Map(), cites = new Set();
  for (const [ref, r] of parRef) {
    if (r.tag === 'INDI') for (const o of enfants(r, 'OBJE')) liaisons.set(valeur(o), [...(liaisons.get(valeur(o)) ?? []), ref]);
    if (r.tag === 'SOUR') for (const o of enfants(r, 'OBJE')) cites.add(valeur(o));
  }
  const medias = [...parRef].filter(([, r]) => r.tag === 'OBJE').flatMap(([ref, r]) => {
    const file = enfant(r, 'FILE'), chemin = valeur(file), c = classement[`o${ref}`];
    const portrait = [sous(r, 'TYPE'), sous(enfant(file, 'FORM'), 'TYPE')].includes('portrait');
    if (portrait) return [];
    const titre = sous(file, 'TITL') || sous(r, 'TITL') || chemin.split('/').pop() || 'Sans titre';
    const web = /^https?:/i.test(chemin), memo = chemin.startsWith('memo:');
    const type = typeDe(titre, sous(r, '_DOSSIER'), [chemin]);
    const classe = liaisons.has(ref) || cites.has(ref) ? `type-${type}` : 'unclassified';
    return [{ id: `o${ref}`, obje: ref, folder: c?.corbeille ? 'trash' : dossier(c?.dossier) || classe, name: titre, kind: 'file',
      format: memo ? 'Texte' : web ? 'Lien' : chemin.split('.').pop().toUpperCase(), people: gens(liaisons.get(ref)),
      src: web || memo || !chemin ? '' : adresseFichier(chemin), lien: web ? chemin : '', texte: sous(r, 'NOTE'), app: adresseDocument(ref) }];
  });
  const textes = notes.filter(n => Number(n.dossier) !== 1).map(n => {
    const c = classement[`n${n.id}`];
    const commun = { id: `n${n.id}`, note: n.id, dans: n.parent_id, version: n.version, folder: c?.corbeille ? 'trash' : dossierNote(n), name: n.titre, people: gens(c?.personnes), updated: n.updated_at };
    return Number(n.dossier) === 2
      ? { ...commun, kind: 'file', chemin: n.contenu, format: n.contenu.split('.').pop().toUpperCase(), src: adresseFichier(n.contenu) }
      : { ...commun, kind: 'note', format: 'Texte', body: depuisIci(n.contenu) };
  });
  return { dossiers, fichiers: [...medias, ...textes] };
}

async function preparer() {
  const { arbre } = etat, gens = [...arbre.personnes.values()], familles = [...arbre.familles.values()];
  const ids = gens.map(p => p.id), place = new Map(ids.map((id, i) => [id, i]));
  const index = liste => liste.filter(id => place.has(id)).map(id => place.get(id));
  const nom = id => arbre.personnes.get(id)?.nom ?? '';
  const parRef = enregistrements();
  const [notes, classement, suivi] = etat.compte ? await Promise.all([lire('notes.php?tout=1').then(d => d.notes), lire('classement.php').then(d => d.classement), lire('suivi.php').then(d => d.suivi)]) : [[], {}, []];

  const b = bilan(arbre), alertes = incoherences(arbre).filter(a => a.ids.length);
  const citees = new Map();
  for (const p of gens) for (const t of p.sources) citees.set(t, (citees.get(t) ?? 0) + 1);
  const moi = arbre.personnes.get(centre());
  const famille = moi?.patronyme ? `Famille ${moi.patronyme}` : 'Mon arbre';
  const page = (nomPage, href) => [nomPage, '—', 'Application', famille, 'Ouvrir', href];

  return {
    personnes: fiches(gens, parRef), ids, liens: liensFamiliaux(parRef, index), ...mediatheque(notes, classement, parRef, ids), famille, initiale: famille.split(' ').pop()[0],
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
      .map(d => [d.titre, String(d.annee ?? '—'), TYPES[d.type], d.commune || '—', d.vues.length ? 'Image' : d.liens.length ? 'Lien' : 'Référence', adresseDocument(d.cle), d.vues.map(v => ({ src: adresseFichier(v), pdf: /\.pdf$/i.test(v) }))]),
    tables: {
      families: familles.filter(f => f.conjoints.length > 1).map(f => [f.conjoints.map(nom).join(' – '), dateEnClair(f.mariage?.date ?? '') || '—', 'Union', f.mariage?.lieu || '—', `${f.enfants.length} enfant(s)`, `fiche:${place.get(f.conjoints[0])}`]),
      sources: [...citees].sort((x, y) => x[0].localeCompare(y[0], 'fr')).map(([t, n]) => [t, '—', 'Source', `${n} personne(s)`, 'Référence', `${APP}#biblio`]),
      quality: alertes.sort((x, y) => rang(arbre.personnes.get(x.ids[0]).naissance?.date) - rang(arbre.personnes.get(y.ids[0]).naissance?.date))
        .map(a => [nom(a.ids[0]), '—', a.texte, '—', 'À vérifier', `fiche:${place.get(a.ids[0])}`])
        // puis les fiches comptées « à vérifier » sur l'accueil : le même nombre des deux côtés
        .concat([...arbre.personnes.values()].filter(p => (p.niveau ?? -1) < 2).map(p => [nom(p.id), '—', 'Fiche à prouver', '—', 'À vérifier', `fiche:${place.get(p.id)}`])),
      share: [page('Partage', `${APP}#partage`)], import: [page('Importer un GEDCOM', `${APP}#importer`), page('Exporter', `${APP}#exporter`), page('Rattacher un proche', `${APP}#rattacher`)],
      backup: [page('Sauvegardes', `${APP}#sauvegardes`)], admin: [page('Administration et compte', APP)],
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
/** Le logo et le titre du compte, dans l'en-tête du téléphone et l'onglet. */
function marquer() {
  const { logo, titre, nom } = window.V4.marque;
  const image = () => Object.assign(document.createElement('img'), { src: logo, alt: '' });
  const entete = document.querySelector('#jigo-mobile-header .jgm-brand');
  entete?.querySelector('.jgm-brandmark')?.replaceChildren(image());
  if (titre && entete) entete.lastElementChild.textContent = titre;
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
const dire = html => { document.getElementById('apercu-home').innerHTML = `<div class="v4-porte">${html}</div>`; };

try {
  await charger();
  if (!etat.arbre) dire(`<h1>Jigo Tree</h1><p>Connectez-vous dans l’application, puis rouvrez ce lien : il vous ramène au même endroit.</p><a class="jg-primary" href="${APP}">Ouvrir l’application</a>`);
  else {
    window.V4 = await preparer();
    window.V4api = ecritures(relire);
    window.V4relire = relire;
    marquer();
    document.documentElement.classList.toggle('v4-lecture', !window.V4.ecriture);
    for (const src of ['../vendor/leaflet/leaflet.js', 'v4.js', 'ui.js', 'vignettes.js', 'choix.js', 'nav.js', 'liens.js', 'suivi.js', 'galerie.js', 'media.js', 'person.js', 'app.js']) await charge(src);
  }
} catch (e) {
  console.error(e);
  dire('<p>L’arbre n’a pas pu être chargé. Rechargez la page.</p>');
}
