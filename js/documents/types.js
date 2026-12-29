/**
 * Trois choses distinctes : le type d'acte (ce que c'est), les contenus (ce
 * qu'on en a) et le niveau de preuve (ce qu'il vaut).
 */
export const TYPES = {
  naissance: 'Naissance', mariage: 'Mariage', deces: 'Décès', recensement: 'Recensement', militaire: 'Militaire',
  table: 'Table décennale', notarial: 'Acte notarié', correspondance: 'Correspondance', photo: 'Photo', note: 'Note', autre: 'Autre',
};
/** Les types qui sont des actes : on attend leur image. */
const ACTES = ['naissance', 'mariage', 'deces', 'recensement', 'militaire', 'table', 'notarial'];
export const NIVEAUX = { 3: 'Prouvé', 2: 'Probable', 1: 'Douteux', 0: 'Non fiable' };
export const CONTENUS = { scan: 'Scan ou photo', lien: 'Lien externe', texte: 'Transcription', reference: 'Référence seule' };
export const ETATS = { scan: 'Scan manquant', source: 'Source manquante', verifier: 'À vérifier' };

/** Ce qui manque à un document, en clés de ETATS. */
export function etatsDe(d) {
  return [
    (d.manquants.length || (ACTES.includes(d.type) && !d.vues.length)) && 'scan',
    !['note', 'photo'].includes(d.type) && !d.auteur && !d.depot && !d.cote && !d.liens.length && 'source',
    (d.verifier || (d.niveau !== null && d.niveau <= 1)) && 'verifier',
  ].filter(Boolean);
}
