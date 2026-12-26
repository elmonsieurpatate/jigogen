/* Le .zip d'un arbre : le GEDCOM à la racine, les photos à leur chemin (media/…).
   C'est ce qu'on exporte et réimporte depuis un iPhone, qui refuse souvent le .ged. */
import { isZip, makeZip, readZip } from './zip.js';

const CHEMIN_SERVEUR = /^media\/[A-Za-z0-9._-]{1,100}$/;      // voir api/media.php
const LIGNE_FICHIER = /^(\s*\d+ FILE )(.*?)(\r?)$/gm;

const nomDe = chemin => chemin.split('/').pop();
const chemins = texte => [...texte.matchAll(LIGNE_FICHIER)].map(m => m[2].trim());

/**
 * Relie les lignes FILE du GEDCOM aux fichiers de l'archive. Un chemin que le
 * serveur refuserait est récrit dans le texte.
 */
export function relier(texte, noms) {
  const normal = s => s.replace(/\\/g, '/').replace(/^(\.\/)+/, '').normalize('NFC');
  const liens = new Map();                       // chemin serveur → nom dans l'archive
  const neufs = new Map();                       // ligne d'origine → chemin serveur
  let n = 0;
  for (const ligne of chemins(texte)) {
    if (/^[a-z]{2,}:/i.test(ligne) || neufs.has(ligne)) continue;      // lien web
    const voulu = normal(ligne);
    const nom = noms.find(x => normal(x) === voulu)
      || noms.find(x => nomDe(normal(x)).toLowerCase() === nomDe(voulu).toLowerCase());
    if (!nom) continue;
    let chemin = voulu;
    if (!CHEMIN_SERVEUR.test(chemin)) {
      const ext = (nomDe(voulu).match(/\.([A-Za-z0-9]{1,5})$/)?.[1] || 'bin').toLowerCase();
      chemin = `media/import-${Date.now().toString(36)}-${++n}.${ext}`;
    }
    neufs.set(ligne, chemin);
    liens.set(chemin, nom);
  }
  const sortie = texte.replace(LIGNE_FICHIER, (tout, debut, valeur, fin) =>
    neufs.has(valeur.trim()) ? debut + neufs.get(valeur.trim()) + fin : tout);
  return { texte: sortie, liens };
}

/** .ged ou .zip → { texte, nom, medias: [{ chemin, blob() }] }. */
export async function ouvrirFichier(fichier, decoder) {
  if (!await isZip(fichier)) {
    return { texte: decoder(await fichier.arrayBuffer()), nom: fichier.name, medias: [] };
  }
  const entrees = (await readZip(fichier)).filter(e => !/(^|\/)(__MACOSX\/|\._)/.test(e.name));
  const ged = entrees.filter(e => /\.ged$/i.test(e.name))
    .sort((a, b) => a.name.split('/').length - b.name.split('/').length)[0];
  if (!ged) throw new Error('Ce .zip ne contient aucun fichier .ged');
  const dossier = ged.name.slice(0, ged.name.length - nomDe(ged.name).length);
  const autres = new Map(entrees.filter(e => e !== ged)
    .map(e => [e.name.startsWith(dossier) ? e.name.slice(dossier.length) : e.name, e]));
  const { texte, liens } = relier(decoder(await (await ged.blob()).arrayBuffer()), [...autres.keys()]);
  return { texte, nom: nomDe(ged.name), medias: [...liens].map(([chemin, nom]) => ({ chemin, blob: () => autres.get(nom).blob() })) };
}

/** Le GEDCOM et les photos du serveur en un seul .zip. */
export async function fabriquerZip(texte, nomGed, urlDe) {
  const entrees = [{ name: nomGed, data: '\ufeff' + texte, compress: true }];
  let manquants = 0;
  for (const chemin of new Set(chemins(texte))) {
    if (/^[a-z]{2,}:/i.test(chemin) || !chemin) continue;
    const res = await fetch(urlDe(chemin)).catch(() => null);
    if (res?.ok) entrees.push({ name: chemin, data: await res.blob(), compress: false });
    else manquants++;
  }
  return { blob: await makeZip(entrees), photos: entrees.length - 1, manquants };
}
