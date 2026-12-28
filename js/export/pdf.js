/**
 * La scène en PDF vectoriel, sans bibliothèque : une seule feuille (A4 à A0) ou
 * une affiche en pages A4 à assembler.
 */
const MM = 72 / 25.4;
export const FORMATS = { A4: [210, 297], A3: [297, 420], A2: [420, 594], A1: [594, 841], A0: [841, 1189] };
const MARGE = 8 * MM;
const AFFICHE = 0.8;                            // points par unité : des noms de 8 pt
// les signes hors Latin-1 que WinAnsi connaît
const WINANSI = { '€': 128, '‚': 130, '„': 132, '…': 133, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '–': 150, '—': 151, 'œ': 156, 'ž': 158, 'Ÿ': 159 };

const n = v => Math.round(v * 100) / 100;
const octet = c => WINANSI[c] ?? (c.charCodeAt(0) < 256 ? c.charCodeAt(0) : 63);
const chaine = t => [...t.replace(/≈/g, '~')].map(c => { const o = octet(c); return o === 40 || o === 41 || o === 92 ? `\\${c}` : String.fromCharCode(o); }).join('');
const teinte = (c, operateur) => `${c.map(v => n(v / 255)).join(' ')} ${operateur}`;

let regle;
function mesurer(texte, taille, gras) {
  regle ??= document.createElement('canvas').getContext('2d');
  regle.font = `${gras ? 'bold ' : ''}100px Helvetica, Arial, sans-serif`;
  return regle.measureText(texte).width * taille / 100;
}

const DESSINER = {
  chemin(f) {
    const d = f.d.map(([c, ...p]) => (c === 'Z' ? 'h' : `${p.map(n).join(' ')} ${{ M: 'm', L: 'l', C: 'c' }[c]}`)).join(' ');
    const peinture = f.fond && f.trait ? 'B' : f.fond ? 'f' : 'S';
    return `${f.fond ? teinte(f.fond, 'rg') : ''} ${f.trait ? `${teinte(f.trait, 'RG')} ${n(f.epaisseur)} w [${f.tirets.map(n).join(' ')}] 0 d` : ''} ${d} ${peinture}`;
  },
  texte(f) {
    if (!f.fond || !f.texte.trim()) return '';
    const large = mesurer(f.texte, f.taille, f.gras), serre = f.largeur && large ? f.largeur / large : 1;
    const x = f.x - ({ middle: 0.5, end: 1 }[f.ancre] ?? 0) * large * serre;
    // le repère est retourné : on redresse les lettres
    return `${teinte(f.fond, 'rg')} BT /${f.gras ? 'G' : 'N'} ${n(f.taille)} Tf ${n(serre * 100)} Tz 1 0 0 -1 ${n(x)} ${n(f.y)} Tm (${chaine(f.texte)}) Tj ET`;
  },
  image: (f, i) => `q ${n(f.cote)} 0 0 ${n(-f.cote)} ${n(f.x)} ${n(f.y + f.cote)} cm /I${i} Do Q`,
};

/** La feuille, l'échelle et le découpage. */
function plan(cadre, format) {
  const couche = cadre.l >= cadre.h;
  if (format === 'affiche') {
    const page = [...FORMATS.A4].map(v => v * MM);
    if (couche) page.reverse();
    const utile = page.map(v => v - 2 * MARGE);
    return { page, echelle: AFFICHE, colonnes: Math.ceil(cadre.l * AFFICHE / utile[0]), rangs: Math.ceil(cadre.h * AFFICHE / utile[1]), utile };
  }
  const page = FORMATS[format].map(v => v * MM);
  if (couche) page.reverse();
  const utile = page.map(v => v - 2 * MARGE);
  return { page, echelle: Math.min(utile[0] / cadre.l, utile[1] / cadre.h), colonnes: 1, rangs: 1, utile };
}

export function versPDF({ formes, cadre }, format) {
  const { page, echelle, colonnes, rangs, utile } = plan(cadre, format);
  if (colonnes * rangs > 100) throw new Error('Plus de 100 pages : masquez des branches ou prenez une seule feuille.');
  const images = formes.filter(f => f.genre === 'image');
  const dessin = formes.map(f => DESSINER[f.genre](f, images.indexOf(f))).join('\n');

  const objets = [];                            // le corps de chaque objet, numéroté à partir de 1
  const ajouter = corps => objets.push(corps);
  const flux = (entete, donnees) => ajouter(`<< ${entete} /Length ${donnees.length} >>\nstream\n${donnees}\nendstream`);
  ajouter('<< /Type /Catalog /Pages 2 0 R >>');
  ajouter('');                                  // la liste des pages, remplie à la fin
  const fonte = nom => ajouter(`<< /Type /Font /Subtype /Type1 /BaseFont /${nom} /Encoding /WinAnsiEncoding >>`);
  const normale = fonte('Helvetica'), grasse = fonte('Helvetica-Bold');
  const refs = images.map((f, i) => `/I${i} ${flux(`/Type /XObject /Subtype /Image /Width ${f.px} /Height ${f.px} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`,
    atob(f.donnees.split(',')[1]))} 0 R`).join(' ');
  const ressources = `<< /Font << /N ${normale} 0 R /G ${grasse} 0 R >> /XObject << ${refs} >> >>`;
  // le dessin est écrit une fois, chaque page le replace
  const forme = flux(`/Type /XObject /Subtype /Form /BBox [${[cadre.x, cadre.y, cadre.x + cadre.l, cadre.y + cadre.h].map(n).join(' ')}] /Resources ${ressources}`, dessin);

  const pages = [];
  for (let r = 0; r < rangs; r++) {
    for (let c = 0; c < colonnes; c++) {
      // une seule feuille : centré ; en affiche : chaque page montre son morceau
      const gauche = rangs * colonnes > 1 ? MARGE - c * utile[0] : (page[0] - cadre.l * echelle) / 2;
      const haut = rangs * colonnes > 1 ? MARGE - r * utile[1] : (page[1] - cadre.h * echelle) / 2;
      const contenu = flux('', `q ${n(MARGE)} ${n(MARGE)} ${n(utile[0])} ${n(utile[1])} re W n ${echelle.toFixed(6)} 0 0 ${(-echelle).toFixed(6)} ${n(gauche - cadre.x * echelle)} ${n(page[1] - haut + cadre.y * echelle)} cm /A Do Q`);
      pages.push(ajouter(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page.map(n).join(' ')}] /Resources << /XObject << /A ${forme} 0 R >> >> /Contents ${contenu} 0 R >>`));
    }
  }
  objets[1] = `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map(p => `${p} 0 R`).join(' ')}] >>`;

  let fichier = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const positions = objets.map((corps, i) => {
    const ici = fichier.length;
    fichier += `${i + 1} 0 obj\n${corps}\nendobj\n`;
    return ici;
  });
  const table = fichier.length;
  fichier += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${positions.map(p => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`;
  fichier += `trailer\n<< /Size ${objets.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`;
  return new Blob([Uint8Array.from(fichier, c => c.charCodeAt(0))], { type: 'application/pdf' });
}
