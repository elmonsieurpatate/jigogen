/**
 * La carte d'une personne, comme en production : contour à la couleur de la
 * fiabilité, barre à la couleur du sexe, photo de profil, nom réduit pour tenir, dates, pastille, menu.
 * Tirets : décédé. Du SVG, bien plus léger que des centaines de blocs HTML.
 */
import { adresseFichier } from '../serveur.js';
import { esc } from '../ui/html.js';
import { CARTE, PHOTO } from './mesures.js';

const NIVEAUX = ['Non fiable', 'Douteuse', 'Probable', 'Prouvée'];
const NOM = { taille: 10, mini: 7, place: CARTE.l - 18 };
let regle;

/** La taille du nom, et le nom coupé s'il ne tient toujours pas. */
function ajuster(nom) {
  regle ??= document.createElement('canvas').getContext('2d');
  regle.font = `${NOM.taille}px ${getComputedStyle(document.body).fontFamily}`;
  const large = regle.measureText(nom).width;
  if (large <= NOM.place) return [nom, NOM.taille];
  const taille = Math.max(NOM.mini, NOM.taille * NOM.place / large);
  let texte = nom;
  while (texte.length > 1 && regle.measureText(`${texte}…`).width * taille / NOM.taille > NOM.place) texte = texte.slice(0, -1);
  return [regle.measureText(nom).width * taille / NOM.taille > NOM.place ? `${texte}…` : nom, taille];
}

/** « *1976 », « †1875 », « 1948–2025 » ; « ≈ » devant une date approchée. */
function annees(p) {
  const [naissance, deces] = [[p.naissance, p.dates[0]], [p.deces, p.dates[1]]]
    .map(([e, an]) => (an ? `${/^\s*(ABT|EST|CAL|BEF|AFT|BET|INT)\b/i.test(e?.date ?? '') ? '≈' : ''}${an}` : ''));
  if (naissance && deces) return `${naissance}–${deces}`;
  return naissance ? `*${naissance}` : deces && `†${deces}`;
}

/** Un parent noté « Inconnu » a sa carte, mise en évidence. */
const inconnu = p => [p.prenom, p.patronyme].some(n => /^inconnue?$/i.test(n.trim()));
const texte = (classe, y, contenu, taille) => `<text class="${classe}" x="4" y="${y}"${taille ? ` font-size="${taille}"` : ''}>${esc(contenu)}</text>`;

/**
 * Près d'une carte, « +12 » : ce qui est masqué là ; un toucher le réaffiche.
 * Au-dessus les ancêtres, en dessous les descendants, à droite le reste.
 */
export function bulles(id, { x, y }, liste) {
  return liste.map(({ type, n }, rang) => {
    const dessus = type === 'asc', dessous = type === 'desc';
    const cx = x + (dessus || dessous ? 0 : CARTE.l / 2 + 23);
    const cy = y + (dessus ? -CARTE.h / 2 - 11 : dessous ? CARTE.h / 2 + 11 : (rang - (liste.length - 1) / 2) * 20);
    return `<g class="repli" data-deplier="${esc(type)}" data-de="${esc(id)}" transform="translate(${cx} ${cy})"><title>${n} masquées : toucher pour réafficher</title><rect x="-19" y="-9" width="38" height="18" rx="9"/><text>+${n}</text></g>`;
  }).join('');
}

/**
 * `estime` : en vue Temps, la hauteur vient d'une année devinée.
 * `habit` : la couleur et la mise en valeur choisies dans les paramètres.
 */
export function carte(p, { x, y }, classes, estime, habit = { teinte: '', classe: '' }) {
  const [nom, taille] = ajuster(p.nomNaissance && !p.nom.includes(p.nomNaissance) ? `${p.nom} (${p.nomNaissance})` : p.nom);
  const devine = estime && !p.dates[0];
  const dates = devine ? (p.dates[1] ? `né ? – ${p.dates[1]}` : 'date inconnue') : annees(p);
  const etats = [p.niveau === null ? '' : `n${p.niveau}`, p.deces ? 'decede' : '', inconnu(p) ? 'inconnu' : '', classes, habit.classe];
  const l = CARTE.l / 2, plus = p.photo ? PHOTO : 0, haut = -CARTE.h / 2 - plus, h = CARTE.h + plus;
  return `<g class="noeud ${etats.filter(Boolean).join(' ')}" data-noeud="${esc(p.id)}" transform="translate(${x} ${y})"${habit.teinte ? ` style="--teinte:${habit.teinte}"` : ''}>
<rect class="cadre" x="${-l - 4}" y="${haut - 4}" width="${CARTE.l + 8}" height="${h + 8}" rx="9"/>
<rect class="boite" x="${-l}" y="${haut}" width="${CARTE.l}" height="${h}" rx="6"/>
<rect class="barre-sexe ${p.sexe}" x="${-l + 4}" y="${haut + 5}" width="4" height="${h - 10}" rx="2"/>
${p.photo ? `<image href="${esc(adresseFichier(p.photo))}" x="-16" y="${haut + 3}" width="32" height="32" preserveAspectRatio="xMidYMid slice"/>` : ''}
${texte('nom', -4, nom, taille)}${texte(devine ? 'dates devine' : 'dates', 7, dates)}
${p.niveau === null ? '' : `<g class="pastille" transform="translate(${l} ${haut})"><title>${NIVEAUX[p.niveau]}</title><circle r="7"/><text>${p.niveau}</text></g>`}
<g class="noeud-menu" data-menu="${esc(p.id)}" transform="translate(35 8)"><rect x="-11" y="-9" width="22" height="16"/><path d="M-4.5-5h9M-4.5-2h9M-4.5 1h9"/></g></g>`;
}
