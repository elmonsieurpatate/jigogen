/** Archive JigoGen native : les octets sont envoyés en morceaux, jamais tous en RAM. */
import { envoyer, envoyerMorceau } from './serveur.js';

const ENDPOINT = 'archive-arbre-complete.php';
const MORCEAU = 1.5 * 1024 * 1024;
const LIMITE = 1024 * 1024 * 1024;

export async function importerArchiveComplete(fichier, nom = '', progression = () => {}) {
  if (!fichier || fichier.size < 1) throw new Error('Choisissez une archive JigoGen complète.');
  if (fichier.size > LIMITE) throw new Error('L’archive dépasse 1 Gio.');
  const upload = Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');
  for (let i = 0; i * MORCEAU < fichier.size; i++) {
    progression(Math.floor(100 * i * MORCEAU / fichier.size));
    const morceau=fichier.slice(i * MORCEAU, (i + 1) * MORCEAU);
    let accuse;
    try{accuse=await envoyerMorceau(i,morceau,upload,fichier.size,ENDPOINT);}
    catch(e){if(!(e instanceof TypeError))throw e;accuse=await envoyerMorceau(i,morceau,upload,fichier.size,ENDPOINT);}
    if(accuse.suivant!==i+1)throw new Error('Transfert incomplet. Recommencez l’envoi de l’archive.');
  }
  progression(100);
  const demande = { upload, total: fichier.size, name: nom.trim() };
  let resultat;
  try { resultat = await envoyer(ENDPOINT, demande); }
  catch (e) {
    if (!(e instanceof TypeError)) throw e;
    // Le même jeton récupère le reçu serveur s’il a déjà créé l’arbre.
    try { resultat = await envoyer(ENDPOINT, demande); }
    catch (err) { if(err instanceof TypeError)throw new Error('Résultat de l’import incertain. Vérifiez la liste de vos arbres avant de réessayer.');throw err; }
  }
  if (!Number.isSafeInteger(resultat.espace?.id) || resultat.espace.id <= 0 || !resultat.espace.nom)
    throw new Error('Accusé de réception illisible. Vérifiez la liste de vos arbres avant de réessayer.');
  return resultat;
}
