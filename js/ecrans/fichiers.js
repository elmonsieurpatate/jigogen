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

/**
 * Un import GEDCOM ne doit pas abandonner les pièces déjà déposées si le GEDCOM
 * est refusé. Ne jamais effacer les anciens chemins ; le serveur refuse aussi
 * explicitement la suppression d'une pièce encore référencée.
 */
export async function enregistrerAvecMedias(medias, requete, {
  lireApi = lire, envoyerApi = envoyer, depot = deposerPhotos, progression = dire,
} = {}) {
  const references = new Set([...requete.gedcom.matchAll(/^\d+ FILE (.*)$/gm)].map(m=>m[1].trim()));
  const candidats=medias.filter(m=>references.has(m.chemin));
  const inventaire = async()=> {
    const r=await lireApi('media.php?liste');
    if(!Array.isArray(r.chemins))throw new Error('Inventaire des pièces indisponible.');
    return new Set(r.chemins);
  };
  const anciens=candidats.length?await inventaire():new Set();
  const recus=new Set();
  let arbreEnvoye=false, incertain=false;
  try {
    const refus=await depot(candidats,progression,chemin=>{if(!anciens.has(chemin))recus.add(chemin);});
    if(refus)throw new Error(`${refus} pièce(s) non enregistrée(s). L’arbre précédent n’a pas été remplacé.`);
    arbreEnvoye=true;
    return await envoyerApi('tree.php',requete);
  } catch(e) {
    // Réponse perdue : identifier l'enregistrement exact avant de nettoyer.
    if(arbreEnvoye&&e instanceof TypeError){
      try{
        const t=await lireApi('tree.php');
        if(t.user===requete.user&&t.gedcom===requete.gedcom&&t.version>requete.version)
          return {version:t.version,avertissements:[]};
      }catch{incertain=true;}
    }
    let restants=0, inventaireIncomplet=false;
    if(candidats.length){
      try{
        const apres=await inventaire();
        for(const m of candidats)if(!anciens.has(m.chemin)&&apres.has(m.chemin))recus.add(m.chemin);
      }catch{inventaireIncomplet=true;}
      for(const chemin of recus){
        try{await envoyerApi('media.php',{supprimer:chemin});}
        catch{restants++;}
      }
    }
    const detail=incertain?' Résultat incertain : vérifiez l’arbre avant de réessayer.':
      restants||inventaireIncomplet?' Certaines pièces nouvelles n’ont pas pu être vérifiées ou nettoyées.':
      recus.size?' Les nouvelles pièces non utilisées ont été nettoyées.':'';
    throw new Error((e?.message||'Import interrompu.')+detail);
  }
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
  const resultat=await enregistrerAvecMedias(medias,{user:courant.user,filename:nom,gedcom:texte,version:courant.version,mode:'remplacer'});
  const n=manquants.length+(resultat.avertissements?.length||0);
  dire(n?`Arbre importé ; ${manquants.length} pièce(s) absente(s), ${resultat.avertissements?.length||0} liaison(s) à vérifier.`:'Arbre importé');
  return true;
}

export async function importer(fichier) {
  try { return await importerOuvert(await ouvrir(fichier)); } catch (e) { dire(e.message); return false; }
}
