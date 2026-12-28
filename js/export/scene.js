/**
 * Ce que l'arbre affiche, en formes simples : la même « scène » sert au SVG et
 * au PDF. Elle est lue en thème clair, pour le papier.
 */
import { cercle, rectangle, segments } from './trace.js';

const IGNORES = '.noeud-menu, .repli, .cadre, title';
let palette;

/** N'importe quelle couleur CSS en [r, v, b], fondue sur le blanc. */
function couleur(css, opacite) {
  if (!css || css === 'none') return null;
  palette ??= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
  palette.clearRect(0, 0, 1, 1);
  palette.fillStyle = css;
  palette.fillRect(0, 0, 1, 1);
  const [r, v, b, a] = palette.getImageData(0, 0, 1, 1).data;
  const force = opacite * a / 255;
  return force < 0.02 ? null : [r, v, b].map(c => Math.round(c * force + 255 * (1 - force)));
}

const nombre = (el, nom) => parseFloat(el.getAttribute(nom)) || 0;
const FORMES = {
  path: el => segments(el.getAttribute('d') ?? ''),
  rect: el => rectangle(nombre(el, 'x'), nombre(el, 'y'), nombre(el, 'width'), nombre(el, 'height'), nombre(el, 'rx')),
  circle: el => cercle(nombre(el, 'cx'), nombre(el, 'cy'), nombre(el, 'r')),
};

/** Les formes du plan, dans ses propres coordonnées. */
function lire(plan) {
  const retour = plan.getScreenCTM().inverse(), formes = [];
  const visiter = (el, opacite) => {
    if (el.matches(IGNORES)) return;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') return;
    const force = opacite * s.opacity;
    if (el.localName === 'g') { for (const e of el.children) visiter(e, force); return; }
    const m = retour.multiply(el.getScreenCTM()), X = x => m.a * x + m.e, Y = y => m.d * y + m.f;
    if (el.localName === 'image') {
      formes.push({ genre: 'image', x: X(nombre(el, 'x')), y: Y(nombre(el, 'y')), cote: nombre(el, 'width') * m.a, url: el.getAttribute('href') });
    } else if (el.localName === 'text') {
      const taille = parseFloat(s.fontSize);
      formes.push({ genre: 'texte', x: X(nombre(el, 'x')), y: Y(nombre(el, 'y') + taille * 0.35), texte: el.textContent, taille: taille * m.a,
        gras: parseInt(s.fontWeight, 10) >= 600, ancre: s.textAnchor, largeur: el.getComputedTextLength() * m.a, fond: couleur(s.fill, force) });
    } else if (FORMES[el.localName]) {
      const d = FORMES[el.localName](el).map(([c, ...p]) => [c, ...p.map((v, i) => (i % 2 ? Y(v) : X(v)))]);
      const tirets = s.strokeDasharray === 'none' ? [] : s.strokeDasharray.split(/[ ,]+/).map(v => parseFloat(v) * m.a);
      const forme = { genre: 'chemin', d, tirets, epaisseur: parseFloat(s.strokeWidth) * m.a,
        fond: couleur(s.fill, force * s.fillOpacity), trait: couleur(s.stroke, force * s.strokeOpacity) };
      if (d.length && (forme.fond || forme.trait)) formes.push(forme);
    }
  };
  visiter(plan, 1);
  return formes;
}

/** Les années de la vue Temps : un trait tous les vingt ans, comme à l'écran. */
function annees(temps, cadre) {
  if (!temps) return [];
  const formes = [];
  for (let an = Math.floor(temps.annee0 / 20) * 20; (an - temps.annee0) * temps.parAn <= cadre.y + cadre.h; an += 20) {
    const y = (an - temps.annee0) * temps.parAn;
    if (y < cadre.y) continue;
    formes.push({ genre: 'chemin', d: [['M', cadre.x - 60, y], ['L', cadre.x + cadre.l, y]], tirets: [4, 3], epaisseur: 0.8, fond: null, trait: [190, 194, 204] },
      { genre: 'texte', x: cadre.x - 60, y: y - 4, texte: String(an), taille: 13, gras: true, ancre: 'start', largeur: 30, fond: [123, 132, 148] });
  }
  return formes;
}

/** La photo recadrée au carré, en JPEG : lisible par tous les lecteurs. */
async function photo(forme) {
  const image = await createImageBitmap(await (await fetch(forme.url)).blob());
  const cote = Math.min(image.width, image.height), px = Math.min(cote, 320);
  const toile = Object.assign(document.createElement('canvas'), { width: px, height: px });
  toile.getContext('2d').drawImage(image, (image.width - cote) / 2, (image.height - cote) / 2, cote, cote, 0, 0, px, px);
  return { ...forme, px, donnees: toile.toDataURL('image/jpeg', 0.85) };
}

/** `plan` : le <g> de l'arbre. Rend { formes, cadre }. */
export async function scene(plan, temps) {
  const racine = document.documentElement, { theme, palette: teintes } = racine.dataset, loin = plan.classList.contains('loin');
  let formes, boite;
  try {
    racine.dataset.theme = 'light';             // on imprime sur fond clair
    delete racine.dataset.palette;
    plan.classList.remove('loin');
    formes = lire(plan);
    boite = plan.getBBox();
  } finally {
    if (theme) racine.dataset.theme = theme; else delete racine.dataset.theme;
    if (teintes) racine.dataset.palette = teintes;
    plan.classList.toggle('loin', loin);
  }
  const cadre = { x: boite.x - 20, y: boite.y - 20, l: boite.width + 40, h: boite.height + 40 };
  formes = [...annees(temps, cadre), ...formes];
  if (temps) Object.assign(cadre, { x: cadre.x - 60, l: cadre.l + 60 });
  const pretes = await Promise.all(formes.map(f => (f.genre === 'image' ? photo(f).catch(() => null) : f)));
  return { formes: pretes.filter(Boolean), cadre };
}
