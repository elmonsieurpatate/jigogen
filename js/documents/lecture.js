/** Ce qu'on devine d'un texte : type, date, cote, commune, adresses. */
import { plier } from '../ui/html.js';

export const estImage = f => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(f);
export const estPdf = f => /\.pdf(\?|$)/i.test(f);
export const estWeb = f => /^https?:/i.test(f);
export const estMemo = f => f.startsWith('memo:');
export const adresses = texte => (texte.match(/https?:\/\/[^\s<>"]+/g) ?? []).map(u => u.replace(/[).,;\]]+$/, ''));
/** Mots seuls, sans ponctuation ni accents : pour comparer. */
export const nettoyer = s => plier(String(s ?? '')).replace(/[^a-z0-9]+/g, ' ').trim();

const INDICES = [['table', /table decennale/], ['recensement', /recensement|liste nominative/], ['militaire', /militaire|matricule|conscription|poilu|livret/],
  ['mariage', /\bmariage/], ['deces', /\b(deces\b|sepulture|inhumation|obseques)/], ['naissance', /\b(naissance|bapteme)/],
  ['notarial', /\b(notaire|notarie|contrat de|inventaire apres|succession)/], ['correspondance', /\b(lettre|carte postale|correspondance)/]];

/** Le type d'après le titre et le classement ; sinon d'après le fichier. */
export function typeDe(titre, dossier, fichiers) {
  const t = nettoyer(`${titre} ${dossier}`);
  const dit = INDICES.find(([, motif]) => motif.test(t));
  if (dit) return dit[0];
  const f = fichiers[0] ?? '';
  if (estMemo(f)) return 'note';
  return estImage(f) ? 'photo' : 'autre';
}

const MOIS = [['janv', 'JAN'], ['fev', 'FEB'], ['mars', 'MAR'], ['avril', 'APR'], ['mai', 'MAY'], ['juin', 'JUN'], ['juil', 'JUL'], ['aout', 'AUG'], ['sept', 'SEP'], ['oct', 'OCT'], ['nov', 'NOV'], ['dec', 'DEC']];

/** « 19 aout 1866 », « 1er mai 1871 » ou « 1936 » dans un titre → date GEDCOM. */
export function dateDans(titre) {
  const t = nettoyer(titre);
  const pleine = /\b(\d{1,2}) ?(?:er )?(janv(?:ier)?|fev(?:rier)?|mars|avril|mai|juin|juil(?:let)?|aout|sept(?:embre)?|oct(?:obre)?|nov(?:embre)?|dec(?:embre)?) (1[5-9]\d\d|20\d\d)\b/.exec(t);
  if (pleine) return `${Number(pleine[1])} ${MOIS.find(([m]) => pleine[2].startsWith(m))[1]} ${pleine[3]}`;
  return /\b(1[5-9]\d\d|20[0-4]\d)\b/.exec(t)?.[1] ?? '';
}

const FORME_COTE = /^\d{1,2} ?[A-Z]{1,2} ?\d[\d/ .-]*$/;
/** La cote : écrite au dépôt, ou annoncée par « Cote … » dans la note. */
export function coteDe(depot, note) {
  if (FORME_COTE.test(depot.trim())) return depot.trim();
  return /\bcote\s+(\d{1,2} ?[A-Z]{1,2} ?[\d/-]+(?:\/\d+)*)/i.exec(note)?.[1] ?? '';
}
export const estCote = v => FORME_COTE.test(v.trim());
