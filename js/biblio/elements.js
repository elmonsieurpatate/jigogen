/** Les documents et leurs dossiers, sous la forme que l'explorateur attend. Sans écran ni serveur. */
import { enfant, enfants, lire, valeur } from '../gedcom.js';

export const DEFAUT = {
  naissance: 'Naissances', mariage: 'Mariages', deces: 'Décès', recensement: 'Recensements', militaire: 'Militaire',
  photo: 'Photos', lien: 'Liens', memo: 'Notes', autre: 'Divers',
};
export const nomDe = chemin => chemin.split('/').pop();
export const parentDe = chemin => chemin.split('/').slice(0, -1).join('/');
export const sous = (parent, nom) => (parent ? `${parent}/${nom}` : nom);
export const dedans = (chemin, dossier) => chemin === dossier || chemin.startsWith(`${dossier}/`);
const lignee = chemin => chemin.split('/').map((_, i, noms) => noms.slice(0, i + 1).join('/'));

const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const JOUR = new RegExp(`\\b(\\d{1,2})(?:er)? (${MOIS.join('|')}) (1[5-9]\\d\\d|20\\d\\d)\\b`);
/** La date écrite en toutes lettres dans un titre ; jamais un jour inventé à partir d'une année. */
export function dateDe(titre) {
  const m = JOUR.exec(titre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase());
  return m ? new Date(Number(m[3]), MOIS.indexOf(m[2]), Number(m[1])) : undefined;
}

/** Ce que le GEDCOM dit de chaque SOUR et OBJE, et les dossiers créés à la main. */
export function rangement(gedcom) {
  const fiches = lire(gedcom ?? '').fils, notices = new Map();
  const de = (n, tag) => valeur(enfant(n, tag));
  for (const f of fiches) {
    if (!f.ref || (f.tag !== 'SOUR' && f.tag !== 'OBJE')) continue;
    notices.set(f.ref, {
      genre: f.tag, titre: de(f, 'TITL') || de(enfant(f, 'FILE'), 'TITL'), note: de(f, 'NOTE'), transcription: de(f, 'TEXT'),
      place: de(f, '_BIBLIO'), objets: enfants(f, 'OBJE').map(valeur), fichier: de(f, 'FILE'),
    });
  }
  const classement = fiches.find(f => f.tag === '_CLASSEMENT');
  return { notices, dossiers: enfants(classement, '_DOSSIER').map(valeur) };
}

/** Le dossier d'un document : celui qu'on lui a donné, sinon celui de son type. */
export function dossierDe(d, { notices }) {
  const n = notices.get(d.cle);
  return n?.place || n?.objets.map(o => notices.get(o)?.place).find(Boolean) || DEFAUT[d.type] || 'Divers';
}

/** L'explorateur prend ce qui suit un point pour une extension : ceux des titres sont écrits autrement. */
export const masquer = titre => titre.replace(/\//g, '∕').replace(/\./g, '․').trim() || 'Sans titre';
export const devoiler = nom => nom.replace(/․/g, '.').trim();

/** Ce qu'il y a dans un document, pour choisir son icône. */
export const extension = d => (d.vues[0]?.split('.').pop() ?? (d.transcription ? 'txt' : d.liens.length ? 'url' : 'ref')).toLowerCase();

/** { elements, documents: id → document }. Les noms n'ont pas d'extension ; un même titre reçoit un numéro. */
export function elements(documents, range) {
  const places = documents.map(d => [d, dossierDe(d, range)]);
  const dossiers = [...new Set([...range.dossiers, ...places.map(p => p[1])].flatMap(lignee))].sort((a, b) => a.localeCompare(b, 'fr'));
  const liste = dossiers.map(c => ({ id: `/${c}`, type: 'folder' }));
  const parId = new Map();
  for (const [d, chemin] of places) {
    const titre = masquer(d.titre);
    let id = `/${chemin}/${titre}`;
    for (let n = 2; parId.has(id); n++) id = `/${chemin}/${titre} (${n})`;
    parId.set(id, d);
    liste.push({ id, type: 'file', date: dateDe(d.titre) });
  }
  return { elements: liste, documents: parId };
}
