/**
 * Le .zip d'un arbre : le GEDCOM à la racine et les photos à leur chemin. C'est
 * ce qu'on exporte et réimporte depuis un iPhone, qui refuse souvent le .ged.
 */
import { decoder } from './decoder.js';
import { adresseFichier, deposer } from './serveur.js';
import { isZip, makeZip, readZip } from './zip.js';

const LIGNE_FICHIER = /^(\s*\d+ FILE )(.*?)(\r?)$/gm;
const nomDe = chemin => chemin.replaceAll('\\','/').split('/').pop();
const chemins = texte => [...texte.matchAll(LIGNE_FICHIER)].map(m => m[2].trim());
const web = chemin => /^[a-z]{2,}:/i.test(chemin);

/** Relie les lignes FILE aux fichiers de l'archive ; un chemin refusé est récrit. */
export function relier(texte, noms) {
  const normal = s => s.replace(/\\/g, '/').replace(/^(\.\/)+/, '').normalize('NFC');
  const liens = new Map(), neufs = new Map(), manquants=[]; // nouveaux chemins isolés pour chaque import
  const prefix=[...crypto.getRandomValues(new Uint8Array(12))].map(x=>x.toString(16).padStart(2,'0')).join('');
  for (const ligne of chemins(texte)) {
    if (web(ligne) || neufs.has(ligne)) continue;
    const voulu = normal(ligne);
    const exacts=noms.filter(x=>normal(x)===voulu);
    const possibles=exacts.length?exacts:noms.filter(x=>nomDe(normal(x)).toLowerCase()===nomDe(voulu).toLowerCase());
    if(possibles.length>1)throw new Error(`Plusieurs fichiers correspondent à « ${ligne} » : corrigez l’archive.`);
    const nom=possibles[0];
    const extension = (/\.([A-Za-z0-9]{1,8})$/.exec(voulu)?.[1] ?? 'bin').toLowerCase();
    const original=nomDe(voulu)||'fichier';
    const stem=original.replace(/\.[^.]+$/,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9._-]+/g,'-').replace(/^[.-]+|[.-]+$/g,'')||'fichier';
    const base=`import-${prefix}-${neufs.size+1}-`;
    const chemin=`media/${base}${stem.slice(0,100-base.length-extension.length-1)}.${extension}`;
    neufs.set(ligne, chemin);
    if(nom)liens.set(chemin,nom);else manquants.push(ligne);
  }
  // La référence reste visible et isolée, avec le nom exact conservé pour les pièces absentes.
  const absents=new Set(manquants);
  const sortie = texte.replace(LIGNE_FICHIER, (tout, avant, valeur, fin, offset, source) => {
    const ligne=valeur.trim();if(!neufs.has(ligne))return tout;
    const niveau=Number(avant.trim().split(/\s+/)[0])+1, suite=source.slice(offset+tout.length);
    const existe=new RegExp(`^\\n${niveau} _JIGO_FILE_ORIGINAL `).test(suite);
    const origine=absents.has(ligne)&&!existe?`${fin}\n${niveau} _JIGO_FILE_ORIGINAL ${nomDe(ligne)||'fichier'}`:'';
    return avant+neufs.get(ligne)+origine+fin;
  });
  return { texte: sortie, liens, manquants };
}

/** .ged ou .zip → { texte, nom, medias: [{ chemin, blob() }] }. */
export async function ouvrir(fichier) {
  const verifier = texte => {
    if (!/^\uFEFF?0 HEAD/.test(texte)) throw new Error('Ce n’est pas un fichier GEDCOM.');
    return texte;
  };
  if (!await isZip(fichier)) {
    if(fichier.size>10*1024*1024)throw new Error('GEDCOM trop volumineux (10 Mo maximum).');
    const {texte,manquants}=relier(verifier(decoder(await fichier.arrayBuffer())),[]);
    return {texte,nom:fichier.name,medias:[],manquants};
  }
  const entrees = (await readZip(fichier)).filter(e => !/(^|\/)(__MACOSX\/|\._)/.test(e.name));
  if(entrees.some(e=>e.name.replaceAll('\\','/').replace(/^(\.\/)+/,'').toLowerCase()==='manifeste.json'))throw new Error('Cette archive complète JigoGen doit être importée dans « Importer un arbre JigoGen complet » (ou restauration du site pour une sauvegarde globale).');
  const geds=entrees.filter(e=>/\.ged$/i.test(e.name));
  if(!geds.length)throw new Error('Ce .zip ne contient aucun fichier .ged');
  if(geds.length>1)throw new Error('Ce .zip contient plusieurs GEDCOM : ne conservez que le fichier à importer.');
  const [ged]=geds;
  const dossier = ged.name.slice(0, -nomDe(ged.name).length);
  const autres=new Map();
  for(const e of entrees.filter(entree=>entree!==ged)){
    const nom=e.name.startsWith(dossier)?e.name.slice(dossier.length):e.name;
    if(autres.has(nom))throw new Error(`Entrée ZIP dupliquée : ${nom}`);autres.set(nom,e);
  }
  const { texte, liens, manquants } = relier(verifier(decoder(await (await ged.blob()).arrayBuffer())), [...autres.keys()]);
  // Valider les fichiers effectivement utilisés avant la moindre écriture sur le serveur.
  const medias=[];for(const [chemin,nom] of liens){const e=autres.get(nom);await e.blob();medias.push({chemin,blob:()=>e.blob()});}
  return { texte, nom: nomDe(ged.name), manquants, medias };
}

/** Envoie les photos, une fois l'arbre enregistré ; rend le nombre de refus. */
export async function deposerPhotos(medias, avancement, reussi = () => {}) {
  let refus = 0;
  for (const [i, m] of medias.entries()) {
    avancement(`Photo ${i + 1}/${medias.length}…`);
    try {
      const envoi = new FormData();
      envoi.append('path', m.chemin);
      envoi.append('file', await m.blob(), nomDe(m.chemin));
      await deposer(envoi);
    } catch { refus++; continue; }
    reussi(m.chemin); // un conflit n’établit jamais que les octets sont identiques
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
