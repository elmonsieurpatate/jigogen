/** Les dossiers des médias d'une fiche : des chemins « Actes/1919 ». */

/** Un dossier et tous ses parents. */
const lignee = chemin => chemin.split('/').map((_, i, noms) => noms.slice(0, i + 1).join('/'));
export const nomDe = chemin => chemin.split('/').pop();
export const parentDe = chemin => chemin.split('/').slice(0, -1).join('/');
export const sous = (parent, nom) => (parent ? `${parent}/${nom}` : nom);
const dedans = (chemin, dossier) => chemin === dossier || chemin.startsWith(`${dossier}/`);

/** Tous les dossiers d'une fiche : les siens (même vides) et ceux de ses fichiers. */
export const dossiersDe = p => [...new Set([...p.dossiers, ...p.pieces.map(x => x.dossier)].filter(Boolean).flatMap(lignee))]
  .sort((a, b) => a.localeCompare(b, 'fr'));

/** Ce qu'on voit dans un dossier : ses sous-dossiers et ses fichiers. */
export const contenu = (p, dossier) => ({
  dossiers: dossiersDe(p).filter(d => parentDe(d) === dossier),
  pieces: p.pieces.filter(x => x.dossier === dossier),
});

const operation = (p, dossiers, places = {}) => ({ op: 'dossiers.definir', personne: p.id, dossiers: [...new Set(dossiers.filter(Boolean))], places });

export const creerDossier = (p, chemin) => operation(p, [...dossiersDe(p), chemin]);
/** Un fichier qu'on sort d'un dossier ne le fait pas disparaître. */
export const ranger = (p, piece, dossier) => operation(p, dossiersDe(p), { [piece]: dossier });

/** Renommer ou déplacer un dossier avec son contenu ; `vers` vide le dissout. */
export function changerDossier(p, de, vers) {
  const nouveau = c => (dedans(c, de) ? (vers ? vers + c.slice(de.length) : '') : c);
  const places = Object.fromEntries(p.pieces.filter(x => x.dossier && dedans(x.dossier, de)).map(x => [x.id, nouveau(x.dossier)]));
  return operation(p, dossiersDe(p).map(nouveau), places);
}

export const piecesSous = (p, dossier) => p.pieces.filter(x => x.dossier && dedans(x.dossier, dossier));

export function genreDe({ fichier }) {
  if (fichier.startsWith('memo:')) return 'Mémo';
  if (/\.(jpe?g|png|webp|gif)(\?|$)/i.test(fichier)) return 'Image';
  if (/\.pdf(\?|$)/i.test(fichier)) return 'PDF';
  return 'Lien';
}
export const titreDe = piece => piece.titre || (genreDe(piece) === 'Lien' ? piece.fichier : piece.fichier.split('/').pop()) || 'Média';
