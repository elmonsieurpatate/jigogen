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

const lire = async (blob, debut, longueur) => new DataView(await blob.slice(debut, debut + longueur).arrayBuffer());
const u64 = (vue, p) => vue.getUint32(p, true) + vue.getUint32(p + 4, true) * 2 ** 32;

/** Où est l'index, et combien il compte d'entrées (format « 64 » compris). */
async function trouverIndex(blob) {
  const debut = Math.max(0, blob.size - 22 - 0xFFFF);
  const queue = await lire(blob, debut, blob.size - debut);
  let p = queue.byteLength - 22;
  while (p >= 0 && queue.getUint32(p, true) !== FIN) p--;
  if (p < 0) throw new Error('Ce fichier n’est pas un .zip');
  const index = { nombre: queue.getUint16(p + 10, true), taille: queue.getUint32(p + 12, true), position: queue.getUint32(p + 16, true) };
  if (index.nombre !== 0xFFFF && index.taille !== DEBORDE && index.position !== DEBORDE) return index;
  const repere = await lire(blob, debut + p - 20, 20);
  if (repere.getUint32(0, true) !== REPERE64) return index;
  const fin = await lire(blob, u64(repere, 8), 56);
  return fin.getUint32(0, true) === FIN64 ? { nombre: u64(fin, 32), taille: u64(fin, 40), position: u64(fin, 48) } : index;
}

/** Les tailles trop grandes pour 32 bits sont dans un champ à part, dans cet ordre. */
function elargir(vue, debut, longueur, valeurs) {
  for (let p = debut; p + 4 <= debut + longueur; p += 4 + vue.getUint16(p + 2, true)) {
    if (vue.getUint16(p, true) !== 1) continue;
    let q = p + 4;
    for (const cle of ['taille', 'range', 'position']) {
      if (valeurs[cle] === DEBORDE) { valeurs[cle] = u64(vue, q); q += 8; }
    }
  }
  return valeurs;
}

async function extraire(blob, { name, position, range, methode, chiffre }) {
  if (chiffre) throw new Error(`${name} est protégé par un mot de passe`);
  const tete = await lire(blob, position, 30);
  const debut = position + 30 + tete.getUint16(26, true) + tete.getUint16(28, true);
  const donnees = blob.slice(debut, debut + range);
  if (methode === 0) return donnees;
  if (methode === 8) return passer(donnees, new DecompressionStream('deflate-raw'));
  throw new Error(`${name} : compression inconnue`);
}

/** La liste des fichiers : [{ name, size, blob() }]. */
export async function readZip(blob) {
  const { nombre, taille, position } = await trouverIndex(blob);
  const vue = await lire(blob, position, taille);
  const sortie = [];
  for (let n = 0, p = 0; n < nombre && p + 46 <= vue.byteLength && vue.getUint32(p, true) === CENTRAL; n++) {
    const drapeaux = vue.getUint16(p + 8, true), methode = vue.getUint16(p + 10, true);
    const [lNom, lPlus, lCommentaire] = [28, 30, 32].map(i => vue.getUint16(p + i, true));
    const name = new TextDecoder(drapeaux & UTF8 ? 'utf-8' : 'windows-1252').decode(new Uint8Array(vue.buffer, p + 46, lNom));
    const v = elargir(vue, p + 46 + lNom, lPlus, { range: vue.getUint32(p + 20, true), taille: vue.getUint32(p + 24, true), position: vue.getUint32(p + 42, true) });
    p += 46 + lNom + lPlus + lCommentaire;
    if (name.endsWith('/')) continue;                  // un dossier
    const entree = { name, position: v.position, range: v.range, methode, chiffre: Boolean(drapeaux & 1) };
    sortie.push({ name, size: v.taille, blob: () => extraire(blob, entree) });
  }
  return sortie;
}

/** Au contenu, pas au nom. */
export async function isZip(blob) {
  return Boolean(blob) && blob.size >= 4 && (await lire(blob, 0, 4)).getUint32(0, true) === LOCAL;
}
