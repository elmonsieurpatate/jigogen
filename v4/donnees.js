/**
 * Vos arbres, lus comme le fait l'application (même connexion), puis mis au
 * format des écrans de la maquette. Lecture seule : on modifie dans l'application.
 */
import { bilan } from '../js/bilan.js';
import { incoherences } from '../js/controles.js';
import { centre, charger, etat } from '../js/donnees.js';
import { TYPES } from '../js/documents.js';
import { dateEnClair, enVie, rang } from '../js/modele.js';
import { adresseFichier, lire } from '../js/serveur.js';

const APP = '../';
const MOIS = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };
/** Une date exacte en ISO, que la maquette sait écrire ; les autres en clair. */
const date = (d = '') => {
  const m = /^(?:(\d{1,2}) )?([A-Z]{3}) (\d{4})$/.exec(d);
  return m && MOIS[m[2]] ? [m[3], MOIS[m[2]], m[1]?.padStart(2, '0')].filter(Boolean).join('-') : dateEnClair(d);
};
const FIABILITE = ['À vérifier', 'Hypothèse', 'Probable', 'Prouvée'];
const adresseFiche = id => `${APP}#personnes/${encodeURIComponent(`fiche:${id}`)}`;
const adresseDocument = cle => `${APP}#biblio/${encodeURIComponent(`doc:${cle}`)}`;

function preparer(notes) {
  const { arbre } = etat, gens = [...arbre.personnes.values()], familles = [...arbre.familles.values()];
  const ids = gens.map(p => p.id), place = new Map(ids.map((id, i) => [id, i]));
  const index = liste => liste.filter(id => place.has(id)).map(id => place.get(id));
  const nom = id => arbre.personnes.get(id)?.nom ?? '';

  const fiche = p => {
    const ev = (type, e, suffixe = '', details = '') => ({ id: `${p.id}-${type}${suffixe}`, type, date: date(e.date), place: e.lieu ?? '', certainty: 'Référence indiquée', source: '', details });
    const unions = p.enCouple.flatMap(ref => {
      const f = arbre.familles.get(ref), autre = nom(f?.conjoints.find(c => c !== p.id));
      return f ? [f.mariage && ev('Mariage', f.mariage, ref, autre && `Union avec ${autre}`), f.divorce && ev('Divorce', { date: f.divorceDate }, ref, autre)] : [];
    });
    const sources = p.citees.map((c, i) => ({ id: `s${i}`, title: c.titre, type: 'Autre', date: '', repository: '', reference: '', url: '', notes: '' }));
    return {
      first: p.prenom, last: p.patronyme || (p.prenom ? '' : p.nom), alias: p.nomNaissance ? `née ${p.nomNaissance}` : '',
      sex: { M: 'Homme', F: 'Femme' }[p.sexe] ?? 'Non renseigné', life: p.deces ? 'Décédé(e)' : enVie(p) ? 'Vivant(e)' : 'Non renseigné',
      occupation: p.metier, certainty: p.niveau === null ? (p.citations ? 'Référence indiquée' : 'À vérifier') : FIABILITE[p.niveau],
      bio: p.notes.join('\n\n'), photo: p.photo ? adresseFichier(p.photo) : '', app: adresseFiche(p.id), sources,
      events: [p.naissance && ev('Naissance', p.naissance), ...unions, p.deces && ev('Décès', p.deces)].filter(Boolean),
    };
  };
  const liens = familles.flatMap(f => {
    const couple = index(f.conjoints);
    return [
      ...(couple.length > 1 ? [{ type: 'partner', a: couple[0], b: couple[1], date: date(f.mariage?.date), place: f.mariage?.lieu ?? '', certainty: 'Référence indiquée' }] : []),
      ...index(f.enfants).flatMap(b => couple.map(a => ({ type: 'parent', a, b, certainty: 'Référence indiquée' }))),
    ];
  });

  // la médiathèque : les documents de l'arbre par genre, et les notes avec leurs dossiers
  const genres = [...new Set(etat.documents.map(d => d.type))];
  const dossierNote = n => (n.parent_id ? `note-${n.parent_id}` : 'research');
  const dossiers = [
    { id: 'branches', parent: 'root', name: 'Documents' }, ...genres.map(t => ({ id: `type-${t}`, parent: 'branches', name: TYPES[t] })),
    { id: 'research', parent: 'root', name: 'Notes de recherche' }, ...notes.filter(n => Number(n.dossier) === 1).map(n => ({ id: `note-${n.id}`, parent: dossierNote(n), name: n.titre })),
    { id: 'people', parent: 'root', name: 'Personnes' }, { id: 'unclassified', parent: 'root', name: 'Non classés' },
  ];
  const format = d => (d.vues[0] ? d.vues[0].split('.').pop().toUpperCase() : d.liens.length ? 'Lien' : 'Référence');
  const fichiers = [
    ...etat.documents.map(d => ({ id: d.cle, folder: `type-${d.type}`, name: d.titre, kind: 'file', format: format(d), people: index(d.personnes),
      src: d.vues[0] ? adresseFichier(d.vues[0]) : '', lien: d.liens[0] ?? '', texte: d.transcription, app: adresseDocument(d.cle) })),
    ...notes.filter(n => Number(n.dossier) !== 1).map(n => (Number(n.dossier) === 2
      ? { id: `n${n.id}`, folder: dossierNote(n), name: n.titre, kind: 'file', format: n.contenu.split('.').pop().toUpperCase(), people: [], src: adresseFichier(n.contenu), app: `${APP}#notes/${n.id}` }
      : { id: `n${n.id}`, folder: dossierNote(n), name: n.titre, kind: 'note', format: 'Texte', people: [], body: n.contenu, app: `${APP}#notes/${n.id}` })),
  ];

  const b = bilan(arbre), alertes = incoherences(arbre).filter(a => a.ids.length);
  const citations = new Map();
  for (const p of gens) for (const t of p.sources) citations.set(t, (citations.get(t) ?? 0) + 1);
  const moi = arbre.personnes.get(centre());
  const famille = moi?.patronyme ? `Famille ${moi.patronyme}` : 'Mon arbre';
  const page = (nomPage, href) => [nomPage, '—', 'Application', famille, 'Ouvrir', href];

  return {
    personnes: gens.map(fiche), ids, liens, dossiers, fichiers, famille, initiale: famille.split(' ').pop()[0],
    compte: etat.compte?.email ?? 'Visiteur', app: APP,
    stats: { personnes: b.personnes, generations: b.generations, sources: b.citations, verifier: b.aVerifier, debut: b.premiere ?? '?', fin: b.derniere ?? '?' },
    barres: b.periodes.map(x => x[1]), debut: b.periodes[0]?.[0] ?? 0,
    recents: b.recents.map(p => ({ i: place.get(p.id), nom: p.nom, initiales: (p.prenom[0] ?? '') + (p.patronyme[0] ?? ''), teinte: p.sexe === 'F' ? 'rose' : 'blue' })),
    afaire: b.aFaire.map(x => ({ titre: x.titre, qui: x.detail })),
    actes: etat.documents.filter(d => ['naissance', 'mariage', 'deces', 'recensement', 'militaire'].includes(d.type))
      .map(d => [d.titre, String(d.annee ?? '—'), TYPES[d.type], d.commune || '—', d.vues.length ? 'Image' : d.liens.length ? 'Lien' : 'Référence', adresseDocument(d.cle)]),
    tables: {
      families: familles.filter(f => f.conjoints.length > 1).map(f => [f.conjoints.map(nom).join(' – '), dateEnClair(f.mariage?.date ?? '') || '—', 'Union', f.mariage?.lieu || '—', `${f.enfants.length} enfant(s)`, adresseFiche(f.conjoints[0])]),
      sources: [...citations].sort((x, y) => x[0].localeCompare(y[0], 'fr')).map(([t, n]) => [t, '—', 'Source', `${n} personne(s)`, 'Référence', `${APP}#biblio`]),
      research: [], tasks: b.aFaire.map(x => [x.titre, '—', 'À faire', x.detail, 'À faire', adresseFiche(x.id)]),
      quality: alertes.sort((x, y) => rang(arbre.personnes.get(x.ids[0]).naissance?.date) - rang(arbre.personnes.get(y.ids[0]).naissance?.date))
        .map(a => [nom(a.ids[0]), '—', a.texte, '—', 'À vérifier', adresseFiche(a.ids[0])]),
      share: [page('Partage', `${APP}#partage`)], import: [page('Importer un GEDCOM', `${APP}#importer`), page('Exporter', `${APP}#exporter`), page('Rattacher un proche', `${APP}#rattacher`)],
      backup: [page('Sauvegardes', `${APP}#sauvegardes`)], admin: [page('Administration et compte', APP)],
    },
  };
}

const charge = src => new Promise((ok, ko) => document.body.append(Object.assign(document.createElement('script'), { src, async: false, onload: ok, onerror: ko })));
const dire = html => { document.getElementById('apercu-home').innerHTML = `<div class="v4-porte">${html}</div>`; };

try {
  await charger();
  if (!etat.arbre) dire(`<h1>Jigo Tree</h1><p>Connectez-vous dans l’application, puis revenez sur cette page.</p><a class="jg-primary" href="${APP}">Ouvrir l’application</a>`);
  else {
    const notes = etat.compte ? await lire('notes.php?tout=1').then(d => d.notes).catch(() => []) : [];
    window.V4 = preparer(notes);
    for (const src of ['../vendor/leaflet/leaflet.js', 'v4.js', 'media.js', 'person.js', 'app.js']) await charge(src);
  }
} catch (e) {
  console.error(e);
  dire('<p>L’arbre n’a pas pu être chargé. Rechargez la page.</p>');
}
