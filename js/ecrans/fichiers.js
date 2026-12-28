/** Lire un fichier choisi et en faire l'arbre du compte. */
import { deposerPhotos, ouvrir } from '../archive-arbre.js';
import { envoyer, lire } from '../serveur.js';
import { dire } from '../ui/message.js';

export const ACCEPTES = '.ged,.zip,.gdz,text/plain,application/zip';

/** Remplace l'arbre par ce GEDCOM, après une sauvegarde. */
export async function remplacer(gedcom, nom, question) {
  const courant = await lire('tree.php');
  if (courant.gedcom) {
    if (!confirm(question)) return false;
    await envoyer('backups.php', { motif: 'avant-import' });
  }
  await envoyer('tree.php', { user: courant.user, filename: nom, gedcom, version: courant.version });
  return true;
}

/** `ouvert` : le résultat de `ouvrir` ; l'arbre d'abord, ses photos ensuite. */
export async function importerOuvert({ texte, nom, medias }) {
  if (!await remplacer(texte, nom, 'Remplacer tout l’arbre par ce fichier ? Une sauvegarde est faite avant.')) return false;
  const refus = await deposerPhotos(medias, dire);
  dire(refus ? `Arbre importé ; ${refus} photo(s) refusée(s) (format, plus de 10 Mo, ou réseau).` : 'Arbre importé');
  return true;
}

export async function importer(fichier) {
  try { return await importerOuvert(await ouvrir(fichier)); } catch (e) { dire(e.message); return false; }
}
