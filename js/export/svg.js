import { esc } from '../ui/html.js';

const n = v => Math.round(v * 100) / 100;
const teinte = c => (c ? `rgb(${c.join()})` : 'none');
const trace = d => d.map(([c, ...p]) => c + p.map(n).join(' ')).join('');

const ECRIRE = {
  chemin: f => `<path d="${trace(f.d)}" fill="${teinte(f.fond)}" stroke="${teinte(f.trait)}" stroke-width="${n(f.epaisseur)}"${f.tirets.length ? ` stroke-dasharray="${f.tirets.map(n).join(' ')}"` : ''}/>`,
  texte: f => `<text x="${n(f.x)}" y="${n(f.y)}" font-size="${n(f.taille)}" text-anchor="${f.ancre}"${f.gras ? ' font-weight="bold"' : ''} fill="${teinte(f.fond)}">${esc(f.texte)}</text>`,
  image: (f, i) => `<defs><clipPath id="photo-${i}"><circle cx="${n(f.x+f.cote/2)}" cy="${n(f.y+f.cote/2)}" r="${n(f.cote/2)}"/></clipPath></defs><image x="${n(f.x)}" y="${n(f.y)}" width="${n(f.cote)}" height="${n(f.cote)}" href="${f.donnees}" clip-path="url(#photo-${i})"/>`,
};

export const versSVG = ({ formes, cadre: c }) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[c.x, c.y, c.l, c.h].map(n).join(' ')}" width="${n(c.l)}" height="${n(c.h)}" font-family="Helvetica, Arial, sans-serif">
<rect x="${n(c.x)}" y="${n(c.y)}" width="${n(c.l)}" height="${n(c.h)}" fill="#fff"/>
${formes.map((f,i) => ECRIRE[f.genre](f,i)).join('\n')}
</svg>`;