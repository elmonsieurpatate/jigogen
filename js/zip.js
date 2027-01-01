/**
 * Les archives .zip, sans bibliothèque : écrire un GEDCOM avec ses photos, et
 * relire la sienne ou celle d'un autre logiciel. La compression est celle du
 * navigateur. Les fichiers déjà compressés (photos, PDF) sont rangés tels quels,
 * et la lecture ne charge que ce qu'on demande.
 */
const LOCAL = 0x04034b50, CENTRAL = 0x02014b50, FIN = 0x06054b50, FIN64 = 0x06064b50, REPERE64 = 0x07064b50;
const UTF8 = 0x0800, DEBORDE = 0xFFFFFFFF;

const TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
export function crc32(octets) {
  let c = DEBORDE;
  for (const o of octets) c = TABLE[(c ^ o) & 0xFF] ^ (c >>> 8);
  return (c ^ DEBORDE) >>> 0;
}

// Le nom d'une entrée sans drapeau UTF-8 est codé en CP437 (spécification ZIP).
const CP437 = "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ";
const decoderNom=(octets,utf8)=>utf8?new TextDecoder('utf-8',{fatal:true}).decode(octets):Array.from(octets,o=>o<128?String.fromCharCode(o):CP437[o-128]).join('');

const passer = (blob, flux) => new Response(blob.stream().pipeThrough(flux)).blob();

/** Un bloc binaire : `champs` est une suite de [taille en octets, valeur]. */
function bloc(champs) {
  const vue = new DataView(new ArrayBuffer(champs.reduce((n, [t]) => n + t, 0)));
  let p = 0;
  for (const [taille, valeur] of champs) {
    if (taille === 2) vue.setUint16(p, valeur, true); else vue.setUint32(p, valeur, true);
    p += taille;
  }
  return vue.buffer;
}

function horodatage(d) {
  return { heure: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    jour: (Math.max(0, d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}

/** `entrees` : [{ name, data (Blob ou texte), compress }]. Rend un Blob. */
export async function makeZip(entrees) {
  const { heure, jour } = horodatage(new Date());
  const corps = [], index = [];
  let position = 0, tailleIndex = 0;
  for (const e of entrees) {
    const brut = new Blob([e.data]);
    const crc = crc32(new Uint8Array(await brut.arrayBuffer()));
    let range = brut, methode = 0;
    if (e.compress) {
      const serre = await passer(brut, new CompressionStream('deflate-raw'));
      if (serre.size < brut.size) { range = serre; methode = 8; }
    }
    const nom = new TextEncoder().encode(e.name);
    const commun = [[2, 20], [2, UTF8], [2, methode], [2, heure], [2, jour], [4, crc], [4, range.size], [4, brut.size], [2, nom.length], [2, 0]];
    corps.push(bloc([[4, LOCAL], ...commun]), nom, range);
    index.push(bloc([[4, CENTRAL], [2, 20], ...commun, [2, 0], [2, 0], [2, 0], [4, 0], [4, position]]), nom);
    position += 30 + nom.length + range.size;
    tailleIndex += 46 + nom.length;
  }
  if (position >= DEBORDE || entrees.length >= 0xFFFF) throw new Error('Archive trop grosse.');
  const fin = bloc([[4, FIN], [2, 0], [2, 0], [2, entrees.length], [2, entrees.length], [4, tailleIndex], [4, position], [2, 0]]);
  return new Blob([...corps, ...index, fin], { type: 'application/zip' });
}

// Les limites sont celles de l'import GEDCOM (10 Mio par original, 500 Mio de médias).
const LIMITES = { fichiers: 10000, index: 16*1024*1024, fichier: 10*1024*1024, total: 510*1024*1024 };
const erreur = message => new Error(`Archive ZIP invalide : ${message}.`);
function bornes(debut,longueur,limite) {
  if(!Number.isSafeInteger(debut)||!Number.isSafeInteger(longueur)||debut<0||longueur<0||debut>limite||longueur>limite-debut)throw erreur('taille ou position hors limites');
}
const lire = async (blob, debut, longueur) => {bornes(debut,longueur,blob.size);return new DataView(await blob.slice(debut, debut + longueur).arrayBuffer());};
const u64 = (vue, p) => {bornes(p,8,vue.byteLength);const n=vue.getUint32(p,true)+vue.getUint32(p+4,true)*2**32;if(!Number.isSafeInteger(n))throw erreur('taille ZIP64 trop grande');return n;};

/** Où est l'index, et combien il compte d'entrées (format « 64 » compris). */
async function trouverIndex(blob) {
  const debut = Math.max(0, blob.size - 22 - 0xFFFF);
  const queue = await lire(blob, debut, blob.size - debut);
  let p = queue.byteLength - 22;
  while (p >= 0 && (queue.getUint32(p, true) !== FIN || p+22+queue.getUint16(p+20,true)!==queue.byteLength)) p--;
  if (p < 0) throw erreur('fin de l’archive introuvable');
  if(queue.getUint16(p+4,true)||queue.getUint16(p+6,true)||queue.getUint16(p+8,true)!==queue.getUint16(p+10,true))throw erreur('archives sur plusieurs disques non prises en charge');
  const index = { nombre: queue.getUint16(p + 10, true), taille: queue.getUint32(p + 12, true), position: queue.getUint32(p + 16, true), limite:debut+p };
  if (index.nombre !== 0xFFFF && index.taille !== DEBORDE && index.position !== DEBORDE) return index;
  const repere = await lire(blob, debut + p - 20, 20);
  if (repere.getUint32(0, true) !== REPERE64 || repere.getUint32(4,true)!==0||repere.getUint32(16,true)!==1)throw erreur('repère ZIP64 absent ou multidisque');
  const pos=u64(repere,8);bornes(pos,56,debut+p-20);
  const fin = await lire(blob,pos,56);
  if(fin.getUint32(0,true)!==FIN64||fin.getUint32(16,true)||fin.getUint32(20,true)||u64(fin,24)!==u64(fin,32))throw erreur('index ZIP64 absent ou multidisque');
  return { nombre: u64(fin, 32), taille: u64(fin, 40), position: u64(fin, 48), limite:pos };
}

/** Les tailles trop grandes pour 32 bits sont dans un champ à part, dans cet ordre. */
function elargir(vue, debut, longueur, valeurs) {
  const fin=debut+longueur;bornes(debut,longueur,vue.byteLength);
  for(let p=debut;p<fin;){
    bornes(p,4,fin);const t=vue.getUint16(p,true),l=vue.getUint16(p+2,true);bornes(p+4,l,fin);
    if(t===1){let q=p+4;for(const cle of Object.keys(valeurs))if(valeurs[cle]===DEBORDE){bornes(q,8,p+4+l);valeurs[cle]=u64(vue,q);q+=8;}}
    p+=4+l;
  }
  if(Object.values(valeurs).includes(DEBORDE))throw erreur('taille ZIP64 manquante');
  return valeurs;
}

async function extraire(blob, entree) {
  const {name,position,range,taille,methode,drapeaux,crc,limite,nomOctets}=entree;
  const tete = await lire(blob, position, 30);
  if(tete.getUint32(0,true)!==LOCAL||tete.getUint16(6,true)!==drapeaux||tete.getUint16(8,true)!==methode)throw erreur(`${name} : en-tête local incohérent`);
  const lNom=tete.getUint16(26,true),lPlus=tete.getUint16(28,true),debut=position+30+lNom+lPlus;
  bornes(position,30+lNom+lPlus,limite);bornes(debut,range,limite);
  const local=await lire(blob,position+30,lNom+lPlus);
  if(lNom!==nomOctets.length||nomOctets.some((o,i)=>o!==local.getUint8(i)))throw erreur(`${name} : nom local incohérent`);
  if(!(drapeaux&8)){
    const v=elargir(local,lNom,lPlus,{taille:tete.getUint32(22,true),range:tete.getUint32(18,true)});
    if(tete.getUint32(14,true)!==crc||v.taille!==taille||v.range!==range)throw erreur(`${name} : tailles ou CRC incohérents`);
  }
  const donnees=blob.slice(debut,debut+range),flux=methode===0?donnees.stream():donnees.stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const lecteur=flux.getReader();let n=0,c=DEBORDE;const morceaux=[];
  try{
    while(true){const {done,value}=await lecteur.read();if(done)break;n+=value.byteLength;if(n>taille)throw erreur(`${name} : taille décompressée excessive`);for(const o of value)c=TABLE[(c^o)&0xFF]^(c>>>8);morceaux.push(value);}
    if(n!==taille||((c^DEBORDE)>>>0)!==crc)throw erreur(`${name} : CRC32 ou taille incorrecte`);
  }catch(e){await lecteur.cancel().catch(()=>{});throw erreur(`${name} : données corrompues (${e.message})`);}finally{lecteur.releaseLock();}
  return new Blob(morceaux);
}

/** La liste des fichiers : [{ name, size, blob() }]. Chaque extraction vérifie CRC et taille. */
export async function readZip(blob) {
  const { nombre, taille, position, limite } = await trouverIndex(blob);
  bornes(position,taille,limite);
  if(nombre>LIMITES.fichiers||taille>LIMITES.index)throw erreur('index trop volumineux');
  const vue = await lire(blob, position, taille);
  const sortie = [],noms=new Set();let p=0,total=0;
  for(let n=0;n<nombre;n++){
    bornes(p,46,vue.byteLength);if(vue.getUint32(p,true)!==CENTRAL)throw erreur('index central incomplet');
    const drapeaux=vue.getUint16(p+8,true),methode=vue.getUint16(p+10,true),crc=vue.getUint32(p+16,true);
    const [lNom,lPlus,lCommentaire]=[28,30,32].map(i=>vue.getUint16(p+i,true));bornes(p+46,lNom+lPlus+lCommentaire,vue.byteLength);
    const nomOctets=new Uint8Array(vue.buffer,p+46,lNom),name=decoderNom(nomOctets,Boolean(drapeaux&UTF8));
    const nomNormal=name.replaceAll('\\','/').replace(/^(\.\/)+/,'').normalize('NFC');
    if(!nomNormal||/[\x00-\x1f]/.test(name)||/^(?:\/|[A-Za-z]:)/.test(nomNormal)||nomNormal.split('/').includes('..'))throw erreur('nom de fichier interdit');
    if(noms.has(nomNormal))throw erreur(`entrée dupliquée : ${name}`);noms.add(nomNormal);
    if(drapeaux&1)throw erreur(`${name} : fichier protégé par mot de passe`);
    if(![0,8].includes(methode))throw erreur(`${name} : compression inconnue`);
    if(vue.getUint16(p+34,true)!==0)throw erreur('archive multidisque');
    const v=elargir(vue,p+46+lNom,lPlus,{taille:vue.getUint32(p+24,true),range:vue.getUint32(p+20,true),position:vue.getUint32(p+42,true)});
    bornes(v.position,30,position);bornes(v.position+30,v.range,position);
    if(v.taille>LIMITES.fichier||(total+=v.taille)>LIMITES.total||methode===0&&v.range!==v.taille)throw erreur(`${name} : taille excessive ou incohérente (10 Mo par fichier, 510 Mo au total)`);
    p+=46+lNom+lPlus+lCommentaire;
    if(nomNormal.endsWith('/'))continue;
    const entree={name,...v,methode,drapeaux,crc,limite:position,nomOctets};
    sortie.push({name,size:v.taille,blob:()=>extraire(blob,entree)});
  }
  if(p!==vue.byteLength)throw erreur('nombre d’entrées ou taille de l’index incorrects');
  return sortie;
}

/** Au contenu, pas au nom. */
export async function isZip(blob) {
  return Boolean(blob) && blob.size >= 4 && [LOCAL,FIN].includes((await lire(blob,0,4)).getUint32(0,true));
}
