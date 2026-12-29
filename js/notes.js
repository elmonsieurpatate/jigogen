/** Les notes de recherche : accès au serveur et rangement. Sans affichage. */
import { envoyer, lire } from './serveur.js';
import { estImage } from './televersement.js';

export const NOTE = 0, DOSSIER = 1, FICHIER = 2;

export const liste = () => lire('notes.php').then(d => d.notes);
export const une = id => lire(`notes.php?id=${id}`).then(d => d.note);
export const chercher = q => lire(`notes.php?q=${encodeURIComponent(q)}`).then(d => d.ids);
export const agir = (action, corps) => envoyer('notes.php', { action, ...corps });

export const enfants = (notes, id) => notes.filter(n => (n.parent_id || null) === id);
/** Les dossiers traversés, jusqu'à l'élément compris. */
export function chemin(notes, id) {
  const trajet = [];
  for (let n = notes.find(x => x.id === id); n && trajet.length < 40; n = notes.find(x => x.id === n.parent_id)) trajet.unshift(n);
  return trajet;
}
export const genre = n => (n.dossier === DOSSIER ? 'Dossier' : n.dossier === NOTE ? 'Note' : estImage(n.chemin ?? n.contenu) ? 'Image' : 'PDF');
/** Les dossiers où l'on peut ranger l'élément : jamais lui-même ni son contenu. */
export function destinations(notes, id) {
  return notes.filter(n => n.dossier === DOSSIER && !chemin(notes, n.id).some(x => x.id === id));
}

/** L'adresse d'une pièce jointe telle que l'éditeur l'affiche. */
export const adresseJointe = piece => `api/media.php?p=${encodeURIComponent(piece)}`;

