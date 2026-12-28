/**
 * Tri et filtres des personnes : autant de niveaux de tri et de conditions qu'on
 * veut. Fonctions pures. Une ligne est { champ: valeur }, null quand on ne sait
 * pas. Un champ « annee » porte une date AAAAMMJJ, filtrée sur l'année.
 */
import { plier } from './ui/html.js';

export const NIVEAUX = ['Non fiable', 'Douteuse', 'Probable', 'Prouvée'];

export const CHAMPS = {
  nom: { nom: 'Nom de famille', type: 'texte' },
  prenom: { nom: 'Prénom', type: 'texte' },
  naissance: { nom: 'Naissance', type: 'annee' },
  deces: { nom: 'Décès', type: 'annee' },
  age: { nom: 'Âge', type: 'nombre' },
  surete: { nom: 'Sûreté', type: 'liste', options: [['-1', 'À documenter'], ...NIVEAUX.map((n, i) => [String(i), n])] },
  generation: { nom: 'Génération', type: 'nombre' },
  sexe: { nom: 'Genre', type: 'liste', options: [['F', 'Femme'], ['M', 'Homme'], ['U', 'Non précisé']] },
  vie: { nom: 'En vie', type: 'liste', options: [['1', 'En vie'], ['0', 'Décédé']] },
  lieuNaissance: { nom: 'Lieu de naissance', type: 'texte' },
  lieuDeces: { nom: 'Lieu de décès', type: 'texte' },
  metier: { nom: 'Profession', type: 'texte' },
  notes: { nom: 'Notes', type: 'texte' },
  enfants: { nom: 'Nombre d’enfants', type: 'nombre' },
  parents: { nom: 'Parents connus', type: 'nombre' },
  sources: { nom: 'Nombre de sources', type: 'nombre' },
  photos: { nom: 'Nombre de photos', type: 'nombre' },
};

const PRESENCE = { rempli: 'est renseigné', vide: 'est vide' };
const BORNES = { egal: 'égal à', min: 'à partir de', max: 'jusqu’à', entre: 'entre', ...PRESENCE };
export const OPERATEURS = {
  texte: { contient: 'contient', sans: 'ne contient pas', est: 'est exactement', debut: 'commence par', ...PRESENCE },
  nombre: BORNES,
  annee: BORNES,
  liste: { est: 'est', pas: 'n’est pas', min: 'au moins', max: 'au plus' },
};
export const operateurs = champ => Object.entries(OPERATEURS[CHAMPS[champ].type]);
export const sansValeur = op => op === 'vide' || op === 'rempli';
const absente = v => v === null || v === undefined || v === '';

/** La condition est-elle assez remplie pour filtrer ? */
export const complete = c => sansValeur(c.op) || (!absente(c.v) && (c.op !== 'entre' || !absente(c.v2)));

const TESTS = {
  texte: {
    contient: (a, b) => a.includes(b), sans: (a, b) => !a.includes(b), est: (a, b) => a === b, debut: (a, b) => a.startsWith(b),
  },
  nombre: {
    egal: (a, b) => a === b, min: (a, b) => a >= b, max: (a, b) => a <= b, est: (a, b) => a === b, pas: (a, b) => a !== b,
    entre: (a, b, c) => a >= Math.min(b, c) && a <= Math.max(b, c),
  },
};

export function repond(ligne, { champ, op, v, v2 }) {
  const { type } = CHAMPS[champ], brut = ligne[champ];
  if (op === 'vide') return absente(brut);
  if (op === 'rempli') return !absente(brut);
  if (absente(brut)) return op === 'sans';
  if (type === 'texte') return TESTS.texte[op](plier(brut), plier(v));
  if (type === 'liste' && (op === 'est' || op === 'pas')) return (String(brut) === v) === (op === 'est');
  return TESTS.nombre[op](type === 'annee' ? Math.floor(brut / 10000) : Number(brut), Number(v), Number(v2));
}

/** `unSeul` : répondre à une condition suffit. */
export function filtrer(lignes, conditions, unSeul = false) {
  const actives = conditions.filter(complete);
  if (!actives.length) return [...lignes];
  return lignes.filter(l => actives[unSeul ? 'some' : 'every'](c => repond(l, c)));
}

const comparer = (x, y) => (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'fr', { sensitivity: 'base' }));

/** Trie selon chaque niveau dans l'ordre ; les valeurs absentes restent à la fin. */
export function trier(lignes, niveaux) {
  const selon = (a, b, { champ, desc }) => {
    const x = a[champ], y = b[champ];
    if (absente(x) || absente(y)) return absente(x) - absente(y);
    return comparer(x, y) * (desc ? -1 : 1);
  };
  return [...lignes].sort((a, b) => niveaux.reduce((r, niveau) => r || selon(a, b, niveau), 0));
}
