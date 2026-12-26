/**
 * Ce que les réglages d'affichage changent : qui est dans l'arbre, de quelle
 * couleur, et qui est surligné. Rien n'est jamais supprimé des données.
 * Tant que `affichage.r` est nul (réglages non chargés), stemma est inchangé.
 */

import { state } from './state.js';
import { niveau } from './fiabilite.js';
import { estImage, urlDe } from './medias.js';

export const TOUTES = 99;   // générations sans limite

export const DEFAUTS = {
  profondeurAscendante: TOUTES,
  profondeurDescendante: TOUTES,
  collateraux: 'tous',            // aucun | lignee | tous
  conjointsCollateraux: 'oui',    // oui | non
  horsPortee: 'bande',            // masquer | bande
  colorerPar: 'fiabilite',        // fiabilite | generation | patronyme | aucun
  surligner: null,                // { axe: fiabilite|generation, valeur: n }
  personneCentrale: null,         // null = le propriétaire du compte
  theme: null,                    // clair | sombre | systeme
  langue: 'fr',                   // fr | en | de
  visibilite: 'public',           // public | prive (arbre de l'administrateur)
};

/** r : les réglages ; toutVoir : « Tout afficher » (pour la séance seulement). */
export const affichage = { r: null, toutVoir: false, lignee: false };
// lignee : on part du point de départ (ses ancêtres, lui, son conjoint, ses
// descendants), sans les collatéraux et sans limite de générations

const COULEURS_FIABILITE = ['#c0453f', '#b7791f', '#3d6bd6', '#2f855a'];
const COULEURS_GENERATION = ['#e8c547', '#4fb6a8', '#5a8de0', '#9a6fd0', '#d0679a', '#d98545', '#7fa650'];
const GRIS = '#7b8494';

const parents = id => (state.individuals.get(id)?.famc || []).flatMap(f => {
  const fam = state.families.get(f);
  return fam ? [fam.husb, fam.wife].filter(p => state.individuals.has(p)) : [];
});
const unions = id => (state.individuals.get(id)?.fams || []).map(f => state.families.get(f)).filter(Boolean);
const enfants = id => unions(id).flatMap(f => f.chil.filter(c => state.individuals.has(c)));
const conjoints = id => unions(id).map(f => (f.husb === id ? f.wife : f.husb)).filter(p => state.individuals.has(p));

/** La personne centrale : le réglage, sinon le « SUBM » du fichier, sinon la première. */
export function centre() {
  const choix = affichage.r?.personneCentrale;
  if (choix && state.individuals.has(choix)) return choix;
  const lignes = state.otherLines || [];
  const at = lignes.findIndex(l => / SUBM$/.test(l));
  const nom = at >= 0 ? (lignes.slice(at + 1).find(l => l.startsWith('1 NAME ')) || '').slice(7) : '';
  const net = s => String(s).replace(/\//g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  for (const [id, i] of state.individuals) if (nom && net(i.name) === net(nom)) return id;
  return state.individuals.keys().next().value || null;
}

/** id -> génération : 0 = le centre, +1 = ses parents, -1 = ses enfants. */
export function generations() {
  const c = centre();
  const gen = new Map(c ? [[c, 0]] : []);
  const file = [...gen.keys()];
  for (let i = 0; i < file.length; i++) {
    const g = gen.get(file[i]);
    for (const [voisins, pas] of [[conjoints, 0], [parents, 1], [enfants, -1]]) {
      for (const p of voisins(file[i])) if (!gen.has(p)) { gen.set(p, g + pas); file.push(p); }
    }
  }
  return gen;
}

/** Les personnes et familles à dessiner, ou null pour tout l'arbre. */
export function ensembleVisible() {
  const r = affichage.r;
  const c = r && !affichage.toutVoir && !state.focusRootId ? centre() : null;
  if (!c) return null;
  // réglages au maximum : tout l'arbre, cousins éloignés compris
  if (!affichage.lignee && r.collateraux === 'tous' && r.conjointsCollateraux === 'oui'
      && r.profondeurAscendante >= TOUTES && r.profondeurDescendante >= TOUTES) return null;

  const suivre = (voisins, max) => {
    const vus = new Set();
    let rang = [c];
    for (let n = 0; n < max && rang.length; n++) {
      rang = rang.flatMap(voisins).filter(p => !vus.has(p) && vus.add(p));
    }
    return vus;
  };
  const sansLimite = affichage.lignee ? Infinity : null;
  const descendants = suivre(enfants, sansLimite ?? r.profondeurDescendante);
  const directe = new Set([c, ...suivre(parents, sansLimite ?? r.profondeurAscendante), ...descendants]);
  const gens = new Set(directe);

  // l'autre parent des enfants montrés, et mon conjoint
  for (const id of [c, ...descendants]) conjoints(id).forEach(p => gens.add(p));

  if (r.collateraux !== 'aucun' && !affichage.lignee) {
    const fratrie = [];
    for (const id of directe) {
      for (const s of parents(id).flatMap(enfants)) if (!directe.has(s)) fratrie.push(s);
    }
    for (const s of fratrie) {
      gens.add(s);
      if (r.collateraux === 'tous') {
        conjoints(s).forEach(p => gens.add(p));
        enfants(s).forEach(p => gens.add(p));
      }
      if (r.conjointsCollateraux === 'oui') conjoints(s).forEach(p => gens.add(p));
    }
  }

  // les personnes ouvertes avec une bulle « +N » de l'arbre
  for (const id of state._revealed || []) {
    if (state.individuals.has(id)) [id, ...conjoints(id)].forEach(x => gens.add(x));
  }
  for (const [id, f] of state.families) {
    if ([f.husb, f.wife, ...f.chil].filter(p => gens.has(p)).length >= 2) gens.add(id);
  }
  return gens;
}

export function couleurPersonne(indi, sinon) {
  switch (affichage.r?.colorerPar) {
    case 'fiabilite':  return COULEURS_FIABILITE[niveau(indi)] ?? GRIS;
    case 'generation': {
      const g = generationsEnCache().get(indi.id);
      return g === undefined ? GRIS : COULEURS_GENERATION[Math.min(Math.abs(g), 6)];
    }
    case 'aucun':      return GRIS;
    default:           return sinon(indi);
  }
}

let _gen = new Map();
const generationsEnCache = () => _gen;
export function recalculerGenerations() { _gen = affichage.r ? generations() : new Map(); }

/** Les ids à faire ressortir (les autres sont estompés) ; vide = pas de surlignage. */
export function surlignage() {
  const s = affichage.r?.surligner;
  if (!s) return new Set();
  const ids = new Set();
  for (const [id, indi] of state.individuals) {
    const v = s.axe === 'fiabilite' ? niveau(indi) : Math.abs(_gen.get(id));
    if (v === s.valeur) ids.add(id);
  }
  // personne ne correspond : tout estomper, plutôt que de ne rien faire
  if (!ids.size) ids.add('@aucun@');
  return ids;
}

/** Bordure d'une carte : couleur choisie, et cadre épais si surlignée. */
export function habillerCarte(node, id, couleur) {
  if (!affichage.r) return;
  const box = node.querySelector('.indi-box');
  if (!box) return;
  box.style.stroke = affichage.r.colorerPar === 'patronyme' ? '' : couleur;
  box.classList.toggle('surligne', !!affichage.r.surligner && surlignage().has(id));
  poserPhoto(node, id, box);
}

export const PLACE_PHOTO = 36;          // hauteur ajoutée à une carte avec photo

export const photoDe = id => (state.individuals.get(id)?.media || []).map(m => state.media.get(m))
  .find(m => m?.type === 'portrait' && m.file && estImage(m.file));

/** La photo de profil de la personne, dans sa carte, centrée au-dessus du nom. */
function poserPhoto(node, id, box) {
  node.querySelector('.carte-photo')?.remove();
  const photo = photoDe(id);
  // la carte grandit vers le haut (et revient à sa taille sans photo)
  box.dataset.y ??= box.getAttribute('y');
  box.dataset.h ??= box.getAttribute('height');
  const plus = photo ? PLACE_PHOTO : 0;
  const haut = Number(box.dataset.y) - plus, hauteur = Number(box.dataset.h) + plus;
  box.setAttribute('y', haut);
  box.setAttribute('height', hauteur);
  const barre = node.querySelector('.indi-bar');
  if (barre) {
    const marge = barre.getAttribute('x') - box.getAttribute('x');
    barre.setAttribute('y', haut + marge);
    barre.setAttribute('height', hauteur - 2 * marge);
  }
  const cadre = node.querySelector('.focus-ring');
  if (cadre) {
    cadre.setAttribute('y', haut - 4);
    cadre.setAttribute('height', hauteur + 8);
  }
  // la pastille de fiabilité suit le coin de la carte
  const pastille = node.querySelector('.fiab');
  if (pastille) pastille.setAttribute('transform', `translate(${Number(box.getAttribute('width')) / 2},${haut})`);
  if (!photo) return;

  const creer = (nom, attributs) => {
    const el = node.ownerDocument.createElementNS('http://www.w3.org/2000/svg', nom);
    for (const [cle, v] of Object.entries(attributs)) el.setAttribute(cle, v);
    return el;
  };
  const svg = node.ownerSVGElement;
  if (svg && !node.ownerDocument.getElementById('photo-ronde')) {
    const rogne = creer('clipPath', { id: 'photo-ronde', clipPathUnits: 'objectBoundingBox' });
    rogne.append(creer('circle', { cx: .5, cy: .5, r: .5 }));
    svg.append(rogne);
  }
  const R = 16, cy = haut + 3 + R;
  const g = creer('g', { class: 'carte-photo', 'pointer-events': 'none' });
  g.append(creer('image', { href: urlDe(photo.file), x: -R, y: cy - R, width: 2 * R, height: 2 * R,
    preserveAspectRatio: 'xMidYMid slice', 'clip-path': 'url(#photo-ronde)' }));
  g.append(creer('circle', { cx: 0, cy, r: R, fill: 'none', stroke: box.style.stroke || '#7b8494', 'stroke-width': 1 }));
  node.append(g);
}
