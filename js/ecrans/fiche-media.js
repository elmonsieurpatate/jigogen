/** Un média ouvert, dans l'onglet « Médias » d'une fiche. */
import { etat } from '../donnees.js';
import { genreDe, titreDe } from '../medias.js';
import { adresseFichier } from '../serveur.js';
import { bouton, champ, esc, zoneTexte } from '../ui/composants.js';
import { editeur, rendre } from '../ui/texte-riche.js';

/** Une note se lit d'abord : ses liens s'y suivent. On ne l'écrit qu'à la demande. */
const noteLue = piece => `<div class="outils">${bouton('‹ Retour', { genre: 'doux', attrs: 'data-retour' })}${
  etat.compte ? bouton('Modifier', { attrs: 'data-ecrire' }) + bouton('Retirer', { genre: 'doux danger', attrs: 'data-retirer' }) : ''}</div>
  <h3 class="titre">${esc(titreDe(piece))}</h3><div class="riche texte">${rendre(piece.note)}</div>`;

/** Un média ouvert : on le regarde, on le décrit, on le retire. */
export function lecture(piece, ecrire) {
  const genre = genreDe(piece), url = esc(adresseFichier(piece.fichier));
  const apercu = genre === 'Image' ? `<a href="${url}" target="_blank" rel="noopener"><img class="scan" src="${url}" alt=""></a>`
    : genre === 'Mémo' ? '' : `<p class="centre">${bouton(genre === 'PDF' ? 'Ouvrir le PDF' : 'Ouvrir le lien', { href: url, attrs: 'target="_blank" rel="noopener noreferrer"' })}</p>`;
  if (genre === 'Mémo' && piece.id && !ecrire) return noteLue(piece);
  return `${bouton('‹ Retour', { genre: 'doux', attrs: 'data-retour' })}${apercu}
    <form data-media>${champ('titre', 'Titre', piece.titre)}${genre === 'Mémo' ? editeur(piece.note, 'Texte de la note') : zoneTexte('note', 'Commentaire', piece.note)}
    <div class="actions">${piece.id ? bouton('Retirer', { genre: 'doux', attrs: 'data-retirer' }) : '<span></span>'}${bouton('Enregistrer', { attrs: 'type="submit"' })}</div></form>`;
}
