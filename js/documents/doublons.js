/** Proposer des regroupements : rien ne se fait sans accord. */
import { nettoyer } from './lecture.js';

/** La même page d'archive s'écrit de plusieurs façons : registre (ark) + numéro de vue. */
export function pageDe(url) {
  const ark = /ark:(?:\/|%2F)(\d+)(?:\/|%2F)([\d.]+)/i.exec(url);
  if (!ark) return url.replace(/\/+$/, '');
  const vue = /canvas(?:\/|%2F)\d+(?:\/|%2F)(\d+)/i.exec(url) ?? /img:FRAD\w+_0*(\d+)(?:$|[?#])/i.exec(url);
  return vue ? `ark:${ark[1]}/${ark[2]}:${Number(vue[1])}` : url;
}

const mots = t => new Set(nettoyer(t).split(' ').filter(m => m.length > 3));
const ressemblance = (a, b) => {
  const x = mots(a), y = mots(b);
  const communs = [...x].filter(m => y.has(m)).length;
  return communs / (x.size + y.size - communs || 1);
};

/** Pourquoi ces deux-là se répètent ; '' sinon. */
function raison(a, b) {
  // deux documents fournis partagent souvent une page de registre : il faut aussi que les titres se répondent
  const maigre = d => d.ref === 'media' || (!d.vues.length && !d.transcription);
  if (!maigre(a) && !maigre(b) && ressemblance(a.titre, b.titre) < 0.5) return '';
  const pages = new Set(a.liens.map(pageDe));
  if (b.liens.some(u => pages.has(pageDe(u))) && a.type === b.type) return 'même page d’archive';
  if (a.vues.some(f => b.vues.includes(f))) return 'même fichier';
  const communs = a.personnes.some(p => b.personnes.includes(p));
  if (a.type !== b.type || a.annee !== b.annee || !a.annee || !communs) return '';
  if (ressemblance(a.titre, b.titre) >= 0.6) return 'même type, même année, titres proches';
  // un média isolé à côté de la source du même acte
  return (a.ref === 'media') !== (b.ref === 'media') && ['naissance', 'mariage', 'deces'].includes(a.type) ? 'média isolé du même acte' : '';
}

/** [{ cle, raison, documents }] ; la source la plus fournie en tête. */
export function doublons(documents, ignores = new Set()) {
  const liste = documents.filter(d => d.ref !== 'texte');
  const parent = new Map(liste.map(d => [d, d])), raisons = new Map();
  const racine = d => (parent.get(d) === d ? d : racine(parent.get(d)));
  for (let i = 0; i < liste.length; i++) {
    for (let j = i + 1; j < liste.length; j++) {
      const r = raison(liste[i], liste[j]);
      if (!r) continue;
      const [x, y] = [racine(liste[i]), racine(liste[j])];
      if (x !== y) parent.set(y, x);
      raisons.set(liste[i], r);
    }
  }
  const groupes = new Map();
  for (const d of liste) groupes.set(racine(d), [...(groupes.get(racine(d)) ?? []), d]);
  const poids = d => (d.ref === 'source' ? 100 : 0) + d.medias.length * 10 + d.personnes.length;
  return [...groupes.values()].filter(g => g.length > 1).map(g => ({
    cle: g.map(d => d.cle).sort().join('+'), raison: g.map(d => raisons.get(d)).find(Boolean), documents: g.sort((a, b) => poids(b) - poids(a)),
  })).filter(g => !ignores.has(g.cle));
}
