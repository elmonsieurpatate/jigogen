/** La famille inventée des maquettes, mise au format de la maquette v4. Exécuté avant elle. */
import { actes, couples, lieux, notes, personnes, pistes, preuves, sources, taches, unions } from '../v3/js/donnees.js';

const rang = id => personnes.findIndex(p => p.id === id);
const generation = p => { const pere = personnes[rang(p.pere)]; return pere ? 1 + generation(pere) : 1; };
const TYPES = { naissance: 'Naissance', mariage: 'Mariage', deces: 'Décès', recensement: 'Recensement', militaire: 'Service militaire', photo: 'Autre' };
const source = id => { const s = sources.find(x => x.id === id); return { id, title: s.titre, type: 'Registre paroissial', date: '', repository: s.depot, reference: s.cote, url: '', notes: 'Source inventée pour la maquette.' }; };

const fiche = p => {
  const ev = (type, date, place, sourceId = '') => ({ id: `ev-${p.id}-${type}-${date}`, type, date: String(date || ''), place: place || '', certainty: sourceId ? 'Référence indiquée' : 'À vérifier', source: sourceId, details: '' });
  const piece = type => actes.find(a => a.type === type && a.qui[0] === p.id)?.source;
  const events = [ev('Naissance', p.n, p.nl, piece('naissance')), ...couples(p).map(c => ev('Mariage', c.an, c.lieu, actes.find(a => a.type === 'mariage' && a.qui.includes(p.id))?.source)), ...(p.d ? [ev('Décès', p.d, p.dl, piece('deces'))] : [])];
  const manque = preuves(p).some(f => f.etat !== 'prouve');
  return { first: p.prenom, last: p.nom, sex: p.sexe === 'F' ? 'Femme' : 'Homme', life: p.d ? 'Décédé(e)' : 'Vivant(e)', occupation: p.metier, generation: String(generation(p)), certainty: manque ? 'À vérifier' : 'Prouvée', events, sources: [...new Set(events.map(e => e.source).filter(Boolean))].map(source) };
};
const liens = [
  ...unions.map(([a, b, an, lieu]) => ({ type: 'partner', a: rang(a), b: rang(b), date: String(an), place: lieu, certainty: 'Référence indiquée' })),
  ...personnes.flatMap(p => [p.pere, p.mere].filter(Boolean).map(x => ({ type: 'parent', a: rang(x), b: rang(p.id), certainty: 'Référence indiquée' }))),
];

const DOSSIER = { naissance: 'births', mariage: 'marriages', deces: 'deaths', photo: 'photos' };
const fichiers = [
  ...actes.map(a => ({ id: a.id, folder: DOSSIER[a.type] ?? 'kerlann', name: a.titre, kind: 'file', format: 'JPG', people: a.qui.map(rang).filter(i => i >= 0), reference: true })),
  ...notes.map(n => ({ id: n.id, folder: 'research', name: n.titre, kind: 'note', format: 'Texte', people: n.qui.map(rang).filter(i => i >= 0), body: `<p>${n.texte}</p>` })),
];

const nom = id => personnes[rang(id)]?.complet ?? '';
const annees = personnes.map(p => p.n), debut = Math.floor(Math.min(...annees) / 20) * 20;
const barres = [];
for (let a = debut; a <= Math.max(...annees); a += 20) barres.push(annees.filter(n => n >= a && n < a + 20).length);
const usages = l => personnes.filter(p => p.nl === l || p.dl === l);
const aVerifier = personnes.filter(p => preuves(p).some(f => f.etat !== 'prouve'));

window.V4 = {
  personnes: personnes.map(fiche), ids: personnes.map(p => p.id), liens, fichiers, lieux,
  usages: Object.fromEntries(Object.keys(lieux).map(l => [l, usages(l).map(p => ({ i: rang(p.id), nom: p.complet }))])),
  stats: { personnes: personnes.length, generations: Math.max(...personnes.map(generation)), sources: sources.length, verifier: aVerifier.length, debut: Math.min(...annees), fin: Math.max(...annees) },
  barres, debut,
  recents: personnes.slice(-5).reverse().map(p => ({ i: rang(p.id), nom: p.complet, initiales: p.prenom[0] + p.nom[0], teinte: p.sexe === 'F' ? 'rose' : 'blue' })),
  afaire: taches.filter(t => !t.faite).slice(0, 3).map(t => ({ titre: t.titre, qui: nom(t.qui) })),
  actes: actes.filter(a => a.type !== 'photo').map(a => [a.titre, String(a.an), TYPES[a.type], a.lieu, a.scan ? 'Image' : 'Référence']),
  tables: {
    families: unions.map(([a, b, an, lieu]) => [`${nom(a)} – ${nom(b)}`, String(an), 'Union', lieu, 'Documenté']),
    sources: sources.map(s => [s.titre, '—', s.cote, s.depot, 'Référence']),
    research: pistes.map(p => [p.titre, '—', 'Piste', nom(p.qui), p.etat]),
    tasks: taches.filter(t => !t.faite).map(t => [t.titre, t.echeance || '—', 'Tâche', nom(t.qui), 'À faire']),
    quality: aVerifier.map(p => [p.complet, String(p.n), 'Faits sans preuve', p.nl, 'À vérifier']),
    places: Object.keys(lieux).map(l => [l, '—', 'Commune', `${usages(l).length} personne(s)`, 'Voir']),
  },
};
