/** Exporter une sélection : les fichiers et un tableau récapitulatif, dans un .zip. */
import { dateEnClair } from '../modele.js';
import { adresseFichier } from '../serveur.js';
import { telecharger } from '../telecharger.js';
import { makeZip } from '../zip.js';
import { nettoyer } from './lecture.js';
import { NIVEAUX, TYPES } from './types.js';

const nom = s => nettoyer(s).replace(/ /g, '-').slice(0, 60) || 'document';
/** Une case de tableur ; un « = » de tête ne doit pas devenir une formule. */
const case_ = v => `"${String(v ?? '').replace(/^([=+\-@])/, '\'$1').replace(/"/g, '""')}"`;

export function tableau(documents, arbre) {
  const tete = ['Titre', 'Type', 'Date', 'Commune', 'Cote', 'Auteur', 'Certitude', 'Personnes', 'Liens', 'Transcription'];
  const lignes = documents.map(d => [d.titre, TYPES[d.type], dateEnClair(d.date), d.lieu, d.cote, d.auteur, NIVEAUX[d.niveau] ?? '',
    d.personnes.map(id => arbre.personnes.get(id)?.nom).filter(Boolean).join(', '), d.liens.join(' '), d.transcription]);
  return `\uFEFF${[tete, ...lignes].map(l => l.map(case_).join(';')).join('\r\n')}`;
}

export async function exporter(documents, arbre) {
  const entrees = [{ name: 'documents.csv', data: new Blob([tableau(documents, arbre)]), compress: true }];
  let absents = 0;
  for (const [i, d] of documents.entries()) {
    for (const [j, chemin] of d.vues.entries()) {
      const r = await fetch(adresseFichier(chemin)).catch(() => null);
      if (!r?.ok) { absents++; continue; }
      const extension = chemin.match(/\.[A-Za-z0-9]+$/)?.[0] ?? '';
      entrees.push({ name: `${String(i + 1).padStart(3, '0')}-${nom(d.titre)}${d.vues.length > 1 ? `-p${j + 1}` : ''}${extension}`, data: await r.blob(), compress: false });
    }
  }
  telecharger(await makeZip(entrees), 'documents.zip');
  return absents;
}
