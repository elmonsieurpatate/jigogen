/**
 * Les octets d'un .ged en texte. La norme autorise ANSEL (les accents écrits
 * avant leur lettre) et UTF-16 ; en pratique on trouve aussi du windows-1252.
 */
const debut = d => new Map(d[1].split(' ').map((c, i) => [d[0] + i, c]));
// caractères ANSEL isolés, à partir de 0xA1 puis de 0xB0 et 0xC0
const ISOLES = new Map([
  ...debut([0xA1, 'Ł Ø Đ Þ Æ Œ ʹ · ♭ ® ± Ơ Ư ʼ']), ...debut([0xB0, 'ʻ ł ø đ þ æ œ ʺ ı £ ð']), ...debut([0xBC, 'ơ ư □ ■']),
  ...debut([0xC0, '° ℓ ℗ © ♯ ¿ ¡ ß €']), [0xCF, 'ß'],
]);
// signes combinants, à partir de 0xE0 (et 0xFE)
const SIGNES = new Map([0x309, 0x300, 0x301, 0x302, 0x303, 0x304, 0x306, 0x307, 0x308, 0x30C, 0x30A, 0xFE20, 0xFE21, 0x315, 0x30B, 0x310,
  0x327, 0x328, 0x323, 0x324, 0x325, 0x333, 0x332, 0x326, 0x31C, 0x32E, 0xFE22, 0xFE23].map((c, i) => [0xE0 + i, String.fromCharCode(c)]));
SIGNES.set(0xFE, '̓');

function ansel(octets) {
  let texte = '', signes = '';
  for (const o of octets) {
    if (o >= 0x80 && SIGNES.has(o)) { signes += SIGNES.get(o); continue; }
    texte += (o < 0x80 ? String.fromCharCode(o) : ISOLES.get(o) ?? '�') + signes;
    signes = '';
  }
  return (texte + signes).normalize('NFC');
}

const lire = (code, octets, strict = false) => {
  try { return new TextDecoder(code, { fatal: strict }).decode(octets); } catch { return null; }
};
/** Les premiers octets disent l'UTF-8 ou l'UTF-16, avec ou sans marque. */
const MARQUES = [[[0xEF, 0xBB, 0xBF], 'utf-8', 3], [[0xFF, 0xFE], 'utf-16le', 2], [[0xFE, 0xFF], 'utf-16be', 2], [[0x30, 0], 'utf-16le', 0], [[0, 0x30], 'utf-16be', 0]];

export function decoder(tampon) {
  const octets = new Uint8Array(tampon);
  const marque = MARQUES.find(([m]) => m.every((o, i) => octets[i] === o));
  if (marque) return lire(marque[1], octets.subarray(marque[2]));
  const entete = String.fromCharCode(...octets.subarray(0, 4096));
  const code = /\n\s*1\s+CHAR\s+([^\r\n]+)/.exec(entete)?.[1].trim().toUpperCase() ?? '';
  if (code === 'ANSEL') return ansel(octets);
  if (code === 'MACINTOSH') return lire('macintosh', octets) ?? lire('windows-1252', octets);
  // un fichier mal étiqueté est le cas le plus courant : l'UTF-8 valide d'abord
  return lire('utf-8', octets, true) ?? lire('windows-1252', octets);
}
