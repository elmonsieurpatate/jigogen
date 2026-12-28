/**
 * Le .zip d'un arbre : le GEDCOM à la racine et les photos à leur chemin. C'est
 * ce qu'on exporte et réimporte depuis un iPhone, qui refuse souvent le .ged.
 */
import { decoder } from './decoder.js';
import { adresseFichier, deposer } from './serveur.js';
import { isZip, makeZip, readZip } from './zip.js';

const CHEMIN_SERVEUR = /^media\/[A-Za-z0-9._-]{1,100}$/;      // voir api/media.php
const LIGNE_FICHIER = /^(\s*\d+ FILE )(.*?)(\r?)$/gm;
const nomDe = chemin => chemin.split('/').pop();
const chemins = texte => [...texte.matchAll(LIGNE_FICHIER)].map(m => m[2].trim());
const web = chemin => /^[a-z]{2,}:/i.test(chemin);

/** Relie les lignes FILE aux fichiers de l'archive ; un chemin refusé est récrit. */
export function relier(texte, noms) {
  const normal = s => s.replace(/\\/g, '/').replace(/^(\.\/)+/, '').normalize('NFC');
  const liens = new Map(), neufs = new Map();          // chemin → nom ; ligne d'origine → chemin
  for (const ligne of chemins(texte)) {
    if (web(ligne) || neufs.has(ligne)) continue;
    const voulu = normal(ligne);
    const nom = noms.find(x => normal(x) === voulu) ?? noms.find(x => nomDe(normal(x)).toLowerCase() === nomDe(voulu).toLowerCase());
    if (!nom) continue;
    const extension = (/\.([A-Za-z0-9]{1,5})$/.exec(voulu)?.[1] ?? 'bin').toLowerCase();
    const chemin = CHEMIN_SERVEUR.test(voulu) ? voulu : `media/import-${Date.now().toString(36)}-${neufs.size + 1}.${extension}`;
    neufs.set(ligne, chemin);
    liens.set(chemin, nom);
  }
  const sortie = texte.replace(LIGNE_FICHIER, (tout, avant, valeur, fin) => (neufs.has(valeur.trim()) ? avant + neufs.get(valeur.trim()) + fin : tout));
  return { texte: sortie, liens };
}

/** .ged ou .zip → { texte, nom, medias: [{ chemin, blob() }] }. */
export async function ouvrir(fichier) {
  const verifier = texte => {
    if (!/^\uFEFF?0 HEAD/.test(texte)) throw new Error('Ce n’est pas un fichier GEDCOM.');
    return texte;
  };
  if (!await isZip(fichier)) return { texte: verifier(decoder(await fichier.arrayBuffer())), nom: fichier.name, medias: [] };
  const entrees = (await readZip(fichier)).filter(e => !/(^|\/)(__MACOSX\/|\._)/.test(e.name));
  const ged = entrees.filter(e => /\.ged$/i.test(e.name)).sort((a, b) => a.name.split('/').length - b.name.split('/').length)[0];
  if (!ged) throw new Error('Ce .zip ne contient aucun fichier .ged');
  const dossier = ged.name.slice(0, -nomDe(ged.name).length);
  const autres = new Map(entrees.filter(e => e !== ged).map(e => [e.name.startsWith(dossier) ? e.name.slice(dossier.length) : e.name, e]));
  const { texte, liens } = relier(verifier(decoder(await (await ged.blob()).arrayBuffer())), [...autres.keys()]);
  return { texte, nom: nomDe(ged.name), medias: [...liens].map(([chemin, nom]) => ({ chemin, blob: () => autres.get(nom).blob() })) };
}

/** Envoie les photos, une fois l'arbre enregistré ; rend le nombre de refus. */
export async function deposerPhotos(medias, avancement) {
  let refus = 0;
  for (const [i, m] of medias.entries()) {
    avancement(`Photo ${i + 1}/${medias.length}…`);
    try {
      const envoi = new FormData();
      envoi.append('path', m.chemin);
      envoi.append('file', await m.blob(), nomDe(m.chemin));
      await deposer(envoi);
    } catch (e) { if (e.statut !== 409) refus++; }          // 409 : déjà là
  }
  return refus;
}

/** Le GEDCOM et les photos du serveur en un seul .zip. */
export async function fabriquer(texte, nomGed) {
  const entrees = [{ name: nomGed, data: `\uFEFF${texte}`, compress: true }];
  let manquants = 0;
  for (const chemin of new Set(chemins(texte))) {
    if (!chemin || web(chemin)) continue;
    const r = await fetch(adresseFichier(chemin)).catch(() => null);
    if (r?.ok) entrees.push({ name: chemin, data: await r.blob(), compress: false });
    else manquants++;
  }
  return { blob: await makeZip(entrees), manquants };
}
