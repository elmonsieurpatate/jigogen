/**
 * Tri et filtres de la page Personnes : autant de niveaux de tri et de
 * conditions qu'on veut. Aucune dépendance au DOM ni à l'arbre.
 *
 * Une ligne est { champ: valeur } ; une valeur absente vaut null. Les champs de
 * type « annee » portent une date AAAAMMJJ (pour trier au jour près) et se
 * filtrent sur l'année.
 */

export const NIVEAUX = ['Non fiable', 'Douteuse', 'Probable', 'Prouvée'];
const SURETES = [['-1', 'À documenter'], ...NIVEAUX.map((n, i) => [String(i), n])];

export const CHAMPS = {
  nom: { nom: 'Nom de famille', type: 'texte' },
  prenom: { nom: 'Prénom', type: 'texte' },
  naissance: { nom: 'Naissance', type: 'annee' },
  deces: { nom: 'Décès', type: 'annee' },
  age: { nom: 'Âge', type: 'nombre' },
  surete: { nom: 'Sûreté', type: 'liste', options: SURETES },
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
export const sansValeur = op => op === 'vide' || op === 'rempli';

export const plier = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

/** La ligne répond-elle à la condition ? Une condition non remplie ne compte pas. */
export function repond(ligne, { champ, op, v, v2 }) {
  const type = CHAMPS[champ].type;
  const brut = ligne[champ];
  const absent = brut === null || brut === undefined || brut === '';
  if (op === 'vide') return absent;
  if (op === 'rempli') return !absent;
  if (absent) return op === 'sans';
  if (type === 'texte') {
    const a = plier(brut), b = plier(v);
    return op === 'contient' ? a.includes(b) : op === 'sans' ? !a.includes(b) : op === 'est' ? a === b : a.startsWith(b);
  }
  const a = type === 'annee' ? Math.floor(brut / 10000) : Number(brut);
  if (type === 'liste') {
    if (op === 'est') return String(brut) === v;
    if (op === 'pas') return String(brut) !== v;
    return op === 'min' ? a >= Number(v) : a <= Number(v);
  }
  const b = Number(v), c = Number(v2);
  if (op === 'egal') return a === b;
  if (op === 'min') return a >= b;
  if (op === 'max') return a <= b;
  return a >= Math.min(b, c) && a <= Math.max(b, c);
}

/** La condition est-elle assez remplie pour filtrer ? */
export const complete = c => sansValeur(c.op)
  || (String(c.v ?? '') !== '' && (c.op !== 'entre' || String(c.v2 ?? '') !== ''));

export function filtrer(lignes, conditions, unSeul = false) {
  const actives = conditions.filter(complete);
  if (!actives.length) return [...lignes];
  return lignes.filter(l => unSeul ? actives.some(c => repond(l, c)) : actives.every(c => repond(l, c)));
}

/** Trie selon chaque niveau dans l'ordre ; les valeurs absentes restent à la fin. */
export function trier(lignes, niveaux) {
  const comparer = (x, y) => typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'fr', { sensitivity: 'base' });
  const absent = x => x === null || x === undefined || x === '';
  return [...lignes].sort((a, b) => {
    for (const { champ, desc } of niveaux) {
      const x = a[champ], y = b[champ];
      if (absent(x) || absent(y)) {
        if (absent(x) && absent(y)) continue;
        return absent(x) ? 1 : -1;
      }
      const c = comparer(x, y);
      if (c) return desc ? -c : c;
    }
    return 0;
  });
}
