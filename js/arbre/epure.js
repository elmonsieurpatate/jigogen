/**
 * « Arbre 1 » (et « Temps », à la hauteur près) : les mêmes étages que « Arbre 2 », mais l'ordre est cherché pour
 * croiser le moins possible, sans imposer le père à gauche (le dessin est
 * seulement retourné ensuite). Un lien qui saute des étages passe par un point à
 * chaque étage, pour compter dans le tri et contourner ce qui s'y trouve.
 */
import { chronologie } from './chrono.js';
import { emboiterZones } from './contours.js';
import { calculerCotes, MATERNEL, PATERNEL } from './cotes.js';
import { croisementsDe } from './croisements.js';
import { ordreDeDepart } from './depart.js';
import { liens } from './liens.js';
import { CARTE, COL, MARQUE, moyenne, RANG } from './mesures.js';
import { ordonner, secouer } from './ordre.js';
import { serrer } from './placement.js';
import { zonesDe } from './zones.js';

const PASSES = 16;
const PASSAGE = 14;                       // la place d'un lien qui ne fait que passer
const ENTRE_ZONES = COL / 4;

/** Les étages : personnes (pairs), unions (impairs) et points de passage. */
function etages(f) {
  const etage = new Map(f.ids.map(id => [id, 2 * f.rang.get(id)]));
  for (const u of f.unions) etage.set(u.id, 2 * (u.par.length ? Math.max(...u.par.map(p => f.rang.get(p))) : Math.min(...u.enf.map(e => f.rang.get(e))) - 1) + 1);
  const g = { etage, haut: new Map(), bas: new Map() }, passages = new Map();
  const ajouter = (table, de, vers) => table.set(de, [...table.get(de) ?? [], vers]);
  const relier = (a, b, cle) => {
    let avant = a;
    const points = [];
    for (let n = etage.get(a) + 1; n < etage.get(b); n++) {
      const point = `~${cle}~${n}`;
      etage.set(point, n);
      points.push(point);
      ajouter(g.bas, avant, point); ajouter(g.haut, point, avant);
      avant = point;
    }
    ajouter(g.bas, avant, b); ajouter(g.haut, b, avant);
    passages.set(cle, points);
  };
  for (const u of f.unions) {
    for (const p of u.par) relier(p, u.id, `${p} ${u.id}`);
    for (const e of u.enf) if (etage.get(e) > etage.get(u.id)) relier(u.id, e, `${u.id} ${e}`);
  }
  return { g, passages };
}

/** Les rangées de départ, de haut en bas, rangées selon `cle`. */
function rangeesSelon(f, g, cle) {
  const parEtage = new Map();
  for (const [id, n] of g.etage) parEtage.set(n, [...parEtage.get(n) ?? [], id]);
  const poids = new Map([...g.etage.keys()].map(id => [id, cle(id)]));
  // un point de passage ou une union se range entre ses deux bouts
  for (const id of poids.keys()) {
    if (poids.get(id) !== undefined) continue;
    const vus = [...g.haut.get(id) ?? [], ...g.bas.get(id) ?? []].map(v => poids.get(v)).filter(v => v !== undefined);
    poids.set(id, vus.length ? moyenne(vus) : 0);
  }
  return [...parEtage.keys()].sort((a, b) => a - b).map(n => {
    const blocs = new Map();
    for (const id of parEtage.get(n).sort((a, b) => poids.get(a) - poids.get(b))) {
      const menage = f.menageDe.get(id) ?? id;
      blocs.set(menage, [...blocs.get(menage) ?? [], id]);
    }
    return [...blocs.values()].map(b => (b.length > 1 ? b.sort((a, c) => f.menageDe.get(a).indexOf(a) - f.menageDe.get(a).indexOf(c)) : b));
  });
}

/** La place que prend chacun sur sa rangée. */
function largeur(f) {
  const personne = new Set(f.ids);
  return id => (personne.has(id) ? COL : id.startsWith('~') ? PASSAGE : MARQUE);
}

/** Les positions horizontales : chacun près de ses voisins, sans chevauchement. */
function abscisses(f, g, rangees) {
  const x = new Map(), large = largeur(f);
  for (const r of rangees) r.flat().reduce((ou, id) => { x.set(id, ou); return ou + large(id); }, 0);
  for (let passe = 0; passe < PASSES; passe++) {
    for (const rangee of passe % 2 ? [...rangees].reverse() : rangees) {
      const largeurs = rangee.map(b => (b.length - 1) * COL);
      const ecart = rangee.map((b, i) => (i ? (large(b[0]) + large(rangee[i - 1].at(-1))) / 2 : 0));
      const vises = rangee.map(bloc => {
        const vus = bloc.flatMap((id, i) => [...g.haut.get(id) ?? [], ...g.bas.get(id) ?? []].map(v => x.get(v) - i * COL));
        return vus.length ? moyenne(vus) : x.get(bloc[0]);
      });
      serrer(largeurs, vises, ecart).forEach((debut, i) => rangee[i].forEach((id, k) => x.set(id, debut + k * COL)));
    }
  }
  return x;
}

/** La zone des unions et des points de passage : celle du bout qui les tient. */
function zonerAutour(f, g, passages) {
  const zone = zonesDe(f);
  for (const u of f.unions) zone.set(u.id, zone.get(u.par[0] ?? u.enf[0]));
  for (const [cle, points] of passages) {
    const [de] = cle.split(' ');
    for (const p of points) zone.set(p, zone.get(de));
  }
  g.zone = zone;
}

/** Chaque zone est ordonnée et placée seule, puis emboîtée contre les autres. */
function parZones(f, g, rangees) {
  const local = new Map();
  for (const cle of new Set(g.zone.values())) {
    const siennes = rangees.map(r => r.filter(bloc => g.zone.get(bloc[0]) === cle)).filter(r => r.length);
    if (!siennes.length) continue;
    const dedans = new Set(siennes.flat(2));
    const garder = table => new Map([...table].filter(([id]) => dedans.has(id)).map(([id, l]) => [id, l.filter(v => dedans.has(v))]));
    for (const [id, v] of abscisses(f, { haut: garder(g.haut), bas: garder(g.bas) }, siennes)) local.set(id, v);
  }
  const large = largeur(f);
  return emboiterZones({ rangees, local, zone: g.zone, voisins: g.bas, ecart: (a, b) => (large(a) + large(b)) / 2 + ENTRE_ZONES });
}

/** En miroir, les croisements ne changent pas : le côté du père reste à gauche. */
function orienter(f, x) {
  const cotes = calculerCotes(f.ids, f.unions.map(u => ({ pere: u.mari, mere: u.femme, enfants: u.enf })), f.sujet);
  const milieu = c => moyenne(f.ids.filter(id => cotes.get(id) === c).map(id => x.get(id)));
  if (milieu(PATERNEL) > milieu(MATERNEL)) for (const [id, v] of x) x.set(id, -v);
}

/**
 * La place horizontale de chacun : { x, g (les étages), passages (les colonnes
 * réservées aux liens qui sautent des étages) }.
 * `graines` : des fonctions id → position, autant d'ordres de départ à essayer.
 */
export function ordonnerFamilles(f, graines = [], { zoner = false } = {}) {
  const { g, passages } = etages(f);
  if (zoner) zonerAutour(f, g, passages);
  const suite = ordreDeDepart(f, () => 9999);
  let meilleur = null;
  for (const cle of [id => suite.get(id), ...graines]) {
    const essai = ordonner(rangeesSelon(f, g, cle), g);
    if (!meilleur || essai.croisements < meilleur.croisements) meilleur = essai;
  }
  const rangees = secouer(meilleur, g).rangees;
  const x = zoner ? parZones(f, g, rangees) : abscisses(f, g, rangees);
  if (!zoner) orienter(f, x);                // en zones, le père est déjà à gauche
  for (const u of f.unions) if (u.par.length) x.set(u.id, moyenne(u.par.map(p => x.get(p))));   // le losange sous son couple
  return { x, g, passages };
}

export function epurer(arbre, f, graines = [], { temps = false } = {}) {
  const { x, g, passages } = ordonnerFamilles(f, graines);
  const place = id => ({ x: x.get(id), y: f.rang.get(id) * RANG });
  const places = new Map(f.ids.map(id => [id, place(id)]));
  for (const u of f.unions) places.set(u.id, { x: x.get(u.id), y: ((g.etage.get(u.id) - 1) / 2 + 0.3) * RANG });
  const chrono = temps ? chronologie(arbre, f, places) : null;
  const photos = new Set(f.ids.filter(id => arbre.personnes.get(id).photo));
  const traits = liens(f.unions, places, f.ids, { photos, barre: false });
  const etage = id => (g.etage.get(id) / 2) * RANG + (g.etage.get(id) % 2 ? CARTE.h / 2 : 0);
  // un enfant plusieurs étages plus bas : la courbe suit ses points de passage
  const detours = new Map();
  let k = 0;
  for (const u of f.unions) {
    for (const e of u.enf) {
      const points = passages.get(`${u.id} ${e}`);
      if (points?.length) {
        const m = places.get(u.id), c = places.get(e);
        // dans le temps, les étages ne disent plus la hauteur : répartis entre les deux bouts
        const via = points.map((id, i) => ({ x: x.get(id), y: chrono ? m.y + (c.y - m.y) * (i + 1) / (points.length + 1) : etage(id) }));
        detours.set(`${u.id} ${e}`, via);
        traits.filiations[k] = `M${m.x} ${m.y}L${via.map(p => `${p.x} ${p.y}`).join('L')}L${c.x} ${c.y}`;
      }
      k++;
    }
  }
  const croisements = croisementsDe(f.unions, places, f.unions.map(u => places.get(u.id)), detours);
  return { noeuds: new Map(f.ids.map(id => [id, places.get(id)])), ...traits, temps: chrono, croisements };
}
