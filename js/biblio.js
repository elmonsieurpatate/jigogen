/**
 * La bibliothèque : qui est proposé, ce qui passe les filtres, et pourquoi
 * chaque document apparaît.
 */
import { calculerCotes } from './arbre/cotes.js';
import { nettoyer, TYPES } from './documents.js';
import { entourage } from './entourage.js';
import { vie } from './ui/personne.js';

const commeUnion = f => ({ pere: f.conjoints[0] ?? null, mere: f.conjoints[1] ?? null, enfants: f.enfants });

/** Ce dont les filtres ont besoin, déduit de l'arbre. */
export function contexte(arbre, moi) {
  const unions = [...arbre.familles.values()].map(commeUnion);
  const ids = [...arbre.personnes.keys()];
  const cotes = calculerCotes(ids, unions, arbre.personnes.has(moi) ? moi : ids[0]);
  const gens = new Map([...arbre.personnes.values()].map(p => [p.id, { nom: p.nom, patronyme: p.patronyme, variantes: p.variantes, sexe: p.sexe, cote: cotes.get(p.id) }]));
  return { arbre, unions, gens, proposes: personnesProposees(arbre) };
}

/** Ce que les propositions de recherche montrent de chacun. */
export const personnesProposees = arbre => [...arbre.personnes.values()].map(p =>
  ({ id: p.id, nom: p.nom, autres: p.variantes, detail: [vie(p), p.naissance?.lieu].filter(Boolean).join(' · ') }));

/** Les documents qui passent tous les filtres. `gens` : id → { nom, patronyme, variantes, cote }. */
export function filtrer(documents, f, gens, proches = null) {
  const mots = nettoyer(f.q ?? '').split(' ').filter(Boolean);
  return documents.filter(d => {
    const qui = d.personnes.map(id => gens.get(id)).filter(Boolean);
    const texte = mots.length ? nettoyer([d.titre, d.commune, d.annee, d.description, d.transcription, d.auteur, d.depot, TYPES[d.type], ...qui.flatMap(p => [p.nom, p.variantes])].join(' ')) : '';
    return mots.every(m => texte.includes(m))
      && (!f.type || d.type === f.type)
      && (!f.personne || d.personnes.some(id => (proches ? proches.has(id) : id === f.personne)))
      && (!f.nom || qui.some(p => p.patronyme === f.nom))
      && (!f.branche || qui.some(p => String(p.cote) === f.branche))
      && (!f.commune || d.commune === f.commune)
      && (!f.de || (d.annee !== null && d.annee >= Number(f.de)))
      && (!f.a || (d.annee !== null && d.annee <= Number(f.a)))
      && (!f.niveau || String(d.niveau ?? -1) === f.niveau)
      && (!f.contenu || d.contenus.includes(f.contenu));
  });
}

/** filtre.personne : un identifiant GEDCOM ; autour : les proches ajoutés. */
export function chercher(documents, ctx, filtre, autour) {
  const proches = filtre.personne ? entourage(filtre.personne, ctx.unions, autour, id => ctx.gens.get(id)?.sexe) : null;
  return { proches, liste: filtrer(documents, filtre, ctx.gens, proches) };
}

const EVENEMENTS = { naissance: 'Acte de naissance', deces: 'Acte de décès', mariage: 'Mariage' };
const SON = { père: 'son', mère: 'sa', conjoint: 'son', conjointe: 'sa', fils: 'son', fille: 'sa', enfant: 'son', frère: 'son', sœur: 'sa' };
const de = lien => `${SON[lien] ?? (/fille|mère/.test(lien) ? 'sa' : 'son')} ${lien}`;
const nommer = (arbre, ids) => ids.map(i => arbre.personnes.get(i)?.nom).filter(Boolean).join(' et ');

/** À qui ce document est rattaché, et pourquoi il répond à la recherche. */
export function rattachement(d, ctx, id, proches) {
  const { arbre } = ctx;
  const familles = d.familles.map(ref => arbre.familles.get(ref)).filter(Boolean);
  if (!id) {
    const noms = d.personnes.map(i => arbre.personnes.get(i)?.nom).filter(Boolean);
    return noms.length > 2 ? `${noms[0]} et ${noms.length - 1} autres` : noms.join(', ');
  }
  const nom = arbre.personnes.get(id).nom;
  if (d.personnes.includes(id)) {
    const union = familles.find(f => f.conjoints.includes(id));
    if (union) return `${nom} · ${d.type === 'mariage' ? 'son mariage' : 'son union'}`;
    if (d.type === 'mariage') return `${nom} · acte de mariage`;
    if (d.personnes.length > 1) return `${nom} · personne mentionnée`;
    return `${nom} · ${EVENEMENTS[d.type] ? 'acte personnel' : 'rattaché à sa fiche'}`;
  }
  // l'acte peut être cité par l'union, ou seulement par les fiches des deux époux
  const parents = familles.find(f => f.enfants.includes(id)) ?? (d.type === 'mariage'
    ? arbre.personnes.get(id).chezParents.map(r => arbre.familles.get(r)).find(f => f?.conjoints.every(i => d.personnes.includes(i))) : null);
  if (parents) return `${nommer(arbre, parents.conjoints)} · ${d.type === 'mariage' ? 'mariage' : 'document'} de ses parents`;
  const qui = d.personnes.filter(i => proches?.has(i));
  const union = familles.find(f => f.conjoints.some(i => qui.includes(i)));
  if (union && d.type === 'mariage') {
    const proche = union.conjoints.find(i => qui.includes(i));
    return `${nommer(arbre, union.conjoints)} · mariage de ${de(proches.get(proche))}`;
  }
  if (!qui.length) return '';
  return `${arbre.personnes.get(qui[0]).nom}${qui.length > 1 ? ` +${qui.length - 1}` : ''} · document de ${de(proches.get(qui[0]))}`;
}
