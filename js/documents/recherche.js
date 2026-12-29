/** Chercher des documents, et dire pourquoi chacun répond. */
import { entourage } from '../entourage.js';
import { dateEnClair } from '../modele.js';
import { nettoyer } from './lecture.js';
import { roleDe, unionsDe } from './roles.js';
import { TYPES } from './types.js';

export const VIERGE = { q: '', personne: '', type: '', contenu: '', etat: '', niveau: '', commune: '', dossier: '', de: '', a: '' };

export const contexte = arbre => ({ arbre, unions: unionsDe(arbre) });

/** Le filtre hors texte et personne. */
const passe = (d, f) => (!f.type || d.type === f.type)
  && (!f.contenu || d.contenus.includes(f.contenu))
  && (!f.etat || d.etats.includes(f.etat))
  && (!f.niveau || String(d.niveau ?? -1) === f.niveau)
  && (!f.commune || d.lieu === f.commune)
  && (!f.dossier || d.dossier === f.dossier)
  && (!f.de || (d.annee !== null && d.annee >= Number(f.de)))
  && (!f.a || (d.annee !== null && d.annee <= Number(f.a)));

/** Les endroits où chercher un mot : [nom affiché, texte]. */
const champs = (d, arbre) => [
  ['titre', d.titre], ['personne', d.personnes.map(id => { const p = arbre.personnes.get(id); return p ? `${p.nom} ${p.variantes}` : ''; }).join(' ')],
  ['commune', d.lieu], ['date', `${d.date} ${dateEnClair(d.date)} ${d.annee ?? ''}`], ['type', TYPES[d.type]], ['cote', `${d.cote} ${d.auteur} ${d.depot} ${d.pages.join(' ')}`],
  ['transcription', d.transcription], ['commentaire', `${d.commentaire} ${d.medias.map(m => `${m.titre} ${m.note}`).join(' ')}`],
];

function parTexte(d, arbre, mots) {
  const ou = champs(d, arbre).map(([nom, t]) => [nom, nettoyer(t)]);
  const raisons = [];
  for (const mot of mots) {
    const trouve = ou.find(([, t]) => t.includes(mot));
    if (!trouve) return null;
    raisons.push(`« ${mot} » : ${trouve[0]}`);
  }
  return raisons;
}

/** Les graphies d'un nom complet, pour le repérer dans un texte. */
const graphies = p => [...new Set([p.nom, ...p.variantes.split(' · ')].map(nettoyer).filter(n => n.includes(' ')))];

function parPersonne(d, ctx, id, proches) {
  const { arbre, unions } = ctx;
  const p = arbre.personnes.get(id);
  if (d.personnes.includes(id)) return { rang: 0, raison: `${p.nom} · ${roleDe(d, id, arbre, unions).toLowerCase()}` };
  const autre = d.personnes.find(i => proches.has(i));
  if (autre) return { rang: 1, raison: `${proches.get(autre)} : ${arbre.personnes.get(autre).nom}` };
  const textes = champs(d, arbre).filter(([nom]) => ['titre', 'transcription', 'commentaire'].includes(nom));
  for (const nom of graphies(p)) {
    const ou = textes.find(([, t]) => ` ${nettoyer(t)} `.includes(` ${nom} `));
    if (ou) return { rang: 2, raison: `nom cité (${ou[0]}), non rattaché` };
  }
  return null;
}

/**
 * [{ doc, raison, rang }] : les rattachés d'abord, puis les proches, puis les
 * simples mentions du nom ; à égalité, par date. `autour` : parents, conjoints…
 */
export function chercher(documents, ctx, filtre, autour = {}) {
  const mots = nettoyer(filtre.q).split(' ').filter(Boolean);
  const proches = filtre.personne && ctx.arbre.personnes.has(filtre.personne)
    ? entourage(filtre.personne, ctx.unions, autour, i => ctx.arbre.personnes.get(i)?.sexe) : null;
  const resultats = [];
  for (const d of documents) {
    if (!passe(d, filtre)) continue;
    const texte = mots.length ? parTexte(d, ctx.arbre, mots) : [];
    if (!texte) continue;
    const qui = proches ? parPersonne(d, ctx, filtre.personne, proches) : { rang: 0, raison: '' };
    if (qui) resultats.push({ doc: d, rang: qui.rang, raison: [qui.raison, ...texte].filter(Boolean).join(' · ') });
  }
  return resultats.sort((a, b) => a.rang - b.rang || (a.doc.annee ?? 9999) - (b.doc.annee ?? 9999) || a.doc.titre.localeCompare(b.doc.titre, 'fr'));
}
