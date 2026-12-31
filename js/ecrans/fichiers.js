/** Lire un fichier choisi et en faire l'arbre du compte. */
import { deposerPhotos, ouvrir } from '../archive-arbre.js';
import { envoyer, lire } from '../serveur.js';
import { dire } from '../ui/message.js';

export const ACCEPTES = '.ged,.zip,.gdz,text/plain,application/zip';

/** Remplace l'arbre par ce GEDCOM, après une sauvegarde. */
export async function remplacer(gedcom, nom, question, mode='remplacer') {
  const courant = await lire('tree.php');
  if (courant.gedcom) {
    if (!confirm(question+' Les associations de notes et tâches à des identifiants anciens seront conservées dans une note de référence, puis détachées par prudence.')) return false;
    await envoyer('backups.php', { motif: 'avant-import' });
  }
  await envoyer('tree.php', { user: courant.user, filename: nom, gedcom, version: courant.version, mode });
  return true;
}

/** `ouvert` : le résultat de `ouvrir` ; l'arbre d'abord, ses photos ensuite. */
export async function importerOuvert({ texte, nom, medias, manquants=[] }) {
  let courant=await lire('tree.php');
  const avertissement=manquants.length?` ${manquants.length} fichier(s) référencé(s) sont absents de l’archive ; ils ne seront pas remplacés par des pièces anciennes.`:'';
  if(!confirm((courant.gedcom?'Remplacer tout l’arbre par ce fichier ? Une sauvegarde est faite avant. Les anciennes associations sont conservées dans une note puis détachées.':'Importer ce fichier ?')+avertissement))return false;
  if(courant.gedcom)await envoyer('backups.php',{motif:'avant-import'});
  else if(medias.length){
    // Créer un arbre vide uniquement lors du tout premier import pour recevoir les pièces.
    await envoyer('tree.php',{user:courant.user,filename:'arbre.ged',gedcom:'0 HEAD\n0 TRLR\n',version:courant.version});
    courant=await lire('tree.php');
  }
  const refus=await deposerPhotos(medias,dire);
  if(refus){dire(`Import interrompu : ${refus} pièce(s) non enregistrée(s). L’arbre précédent n’a pas été remplacé.`);return false;}
  const resultat=await envoyer('tree.php',{user:courant.user,filename:nom,gedcom:texte,version:courant.version,mode:'remplacer'});
  const n=manquants.length+(resultat.avertissements?.length||0);
  dire(n?`Arbre importé ; ${manquants.length} pièce(s) absente(s), ${resultat.avertissements?.length||0} liaison(s) à vérifier.`:'Arbre importé');
  return true;
}

export async function importer(fichier) {
  try { return await importerOuvert(await ouvrir(fichier)); } catch (e) { dire(e.message); return false; }
}
