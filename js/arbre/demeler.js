/**
 * Le démêlage de la vue Force : les branches qui provoquent des croisements sont
 * retournées, décalées ou permutées. Une branche est ce qui ne tient au reste que
 * par une ou deux cartes ; elle ne bouge qu'à l'horizontale, d'un bloc : les
 * hauteurs et les liens sont conservés. Aucun hasard.
 */
import { croise, genes, recouvre, sousCarte } from './geometrie.js';

const DECALAGES = [0, -60, 60, -120, 120];
const PORTEE = 6;                          // liens entre les deux cartes d'une charnière
const POIDS = { recouvrement: 1e7, croisement: 1e5, sous: 1000, longueur: 0.2 };

/** Ce que coûtent les cartes `lot` là où elles sont ; s'arrête au `plafond`. */
function cout(lot, plafond = Infinity) {
  let total = 0;
  const liens = new Set();
  for (const n of lot) {
    for (const l of n.liens) liens.add(l);
    for (const m of n.cotoie) if (!lot.has(m) && recouvre(n, m)) total += POIDS.recouvrement;
  }
  for (const l of liens) {
    if (total >= plafond) return total;
    // un lien entièrement dans la branche garde les mêmes rapports avec elle
    const dedans = lot.has(l.a) && lot.has(l.b);
    total += Math.hypot(l.a.x - l.b.x, l.a.y - l.b.y) * POIDS.longueur;      // à égalité : le plus court
    for (const m of l.voisins) {
      if (liens.has(m) && (m.i < l.i || (dedans && lot.has(m.a) && lot.has(m.b)))) continue;
      if (croise(l, m)) total += POIDS.croisement;
    }
    for (const n of l.sous) if (!(dedans && lot.has(n)) && sousCarte(l, n)) total += POIDS.sous;
  }
  for (const n of lot) {
    if (total >= plafond || !n.carte) continue;
    for (const l of n.dessus) if (!liens.has(l) && sousCarte(l, n)) total += POIDS.sous;
  }
  return total;
}

/** Ce qu'on atteint depuis `depart` sans passer par les pivots. */
function morceau(depart, pivots, faits) {
  const file = [depart], attaches = new Set();
  faits.add(depart);
  for (const n of file) {                        // la file grandit pendant le parcours
    for (const l of n.liens) {
      const autre = l.a === n ? l.b : l.a;
      if (pivots.includes(autre)) attaches.add(autre);
      else if (!faits.has(autre)) { faits.add(autre); file.push(autre); }
    }
  }
  return { noeuds: file, attaches: attaches.size };
}

/** Ce qui est à `portee` liens au plus de `depart`. */
function proches(depart, portee) {
  const vus = new Set([depart]);
  let bord = [depart];
  for (let d = 0; d < portee; d++) {
    const suite = [];
    for (const n of bord) for (const l of n.liens) {
      const autre = l.a === n ? l.b : l.a;
      if (!vus.has(autre)) { vus.add(autre); suite.push(autre); }
    }
    bord = suite;
  }
  return vus;
}

/** Les branches qui ne tiennent que par une carte, ou par deux (cas des boucles). */
function branches(g) {
  const trouvees = new Map();
  const chercher = pivots => {
    const faits = new Set(pivots);
    for (const depart of g.noeuds) {
      if (faits.has(depart)) continue;
      const { noeuds, attaches } = morceau(depart, pivots, faits);
      if (attaches !== pivots.length || noeuds.length < 2 || noeuds.length > g.noeuds.length / 2) continue;
      const cle = noeuds.map(n => n.i).sort((a, b) => a - b).join();
      if (!trouvees.has(cle)) trouvees.set(cle, { pivots, noeuds: new Set(noeuds) });
    }
  };
  for (const p of g.noeuds) chercher([p]);
  const charnieres = g.noeuds.filter(n => n.liens.length > 1);
  // deux cartes éloignées ne tiennent presque jamais une branche : toutes les essayer coûtait des secondes
  charnieres.forEach((p, i) => {
    const pres = proches(p, PORTEE);
    for (const q of charnieres.slice(i + 1)) if (pres.has(q)) chercher([p, q]);
  });
  return [...trouvees.values()];
}

/** Les branches voisines : accrochées à la même carte, sans rien en commun. */
function voisines(lots) {
  const paires = [];
  lots.forEach((a, i) => {
    for (const b of lots.slice(i + 1)) {
      const meme = a.pivots.length === 1 && b.pivots.length === 1 && a.pivots[0] === b.pivots[0];
      if (meme && ![...a.noeuds].some(n => b.noeuds.has(n))) paires.push([a, b]);
    }
  });
  return paires;
}

/** Applique `places` si le coût passe sous `avant`, sinon remet tout. */
function essayer(lot, places, avant) {
  const anciens = new Map([...lot].map(n => [n, n.x]));
  for (const n of lot) n.x = places(n);
  if (cout(lot, avant) < avant) return true;
  for (const [n, x] of anciens) n.x = x;
  return false;
}

/** Ce qu'un essai doit battre : au moins une gêne de moins. */
const seuil = lot => cout(lot) - 900;
const milieu = noeuds => [...noeuds].reduce((s, n) => s + n.x, 0) / (noeuds.size ?? noeuds.length);
const concerne = (liste, lot) => liste.some(cartes => {
  const dedans = cartes.filter(n => lot.has(n)).length;
  return dedans > 0 && dedans < cartes.length;
});

/** Modifie les `x` des nœuds du graphe `g`. */
export function demeler(g, passes = 6) {
  const lots = branches(g), paires = voisines(lots);
  for (let passe = 0, gardes = true; gardes && passe < passes; passe++) {
    gardes = false;
    let liste = genes(g);
    const garder = () => { gardes = true; liste = genes(g); };
    for (const { pivots, noeuds } of lots) {
      if (!concerne(liste, noeuds)) continue;
      const axe = milieu(pivots), avant = seuil(noeuds);      // inchangé tant que rien n'est gardé
      for (const dx of DECALAGES) {
        if (essayer(noeuds, n => 2 * axe - n.x + dx, avant) || (dx && essayer(noeuds, n => n.x + dx, avant))) { garder(); break; }
      }
    }
    for (const [a, b] of paires) {
      if (!concerne(liste, a.noeuds) && !concerne(liste, b.noeuds)) continue;
      const ecart = milieu(b.noeuds) - milieu(a.noeuds);
      const lot = new Set([...a.noeuds, ...b.noeuds]);
      if (essayer(lot, n => n.x + (a.noeuds.has(n) ? ecart : -ecart), seuil(lot))) garder();
    }
  }
  return g;
}
