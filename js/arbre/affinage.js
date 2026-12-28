/**
 * Les balayages ne voient qu'un calque voisin. On essaie donc de déplacer chaque
 * ménage et chaque fratrie ailleurs dans sa rangée, et l'on garde ce qui rend
 * le dessin final plus lisible.
 */
import { echangerBranches } from './branches.js';
import { cout } from './cout.js';
import { blocs, placer } from './placement.js';

const EFFORT = 240000;                    // essais × personnes : borne le temps
const TROP = 400;                         // au-delà, la disposition simple suffit

function unites(liste, fratrie, { menageDe, origines }) {
  const sortie = [];
  for (const id of liste) {
    const tete = sortie.at(-1), mere = origines.get(id)[0];
    if (tete && (menageDe.get(tete.at(-1)) === menageDe.get(id) || (fratrie && mere && tete.some(x => origines.get(x)[0] === mere)))) tete.push(id);
    else sortie.push([id]);
  }
  return sortie;
}

export function affiner(dessin, contexte, marques) {
  const { ids, secteur, menageDe } = contexte;
  if (ids.length > TROP) return;
  const { calques, rangs, voisins } = dessin;
  const permis = l => l.every((id, i) => !i || secteur(l[i - 1]) <= secteur(id));
  const essai = { reste: Math.floor(EFFORT / ids.length), meilleur: 0 };
  const evaluer = () => cout(placer(dessin, contexte, marques), contexte);
  essai.meilleur = evaluer();

  /** Toute la rangée d'un coup : chaque ménage sous ceux auxquels il est lié. */
  const retrier = n => {
    const avant = calques.get(n), x = placer(dessin, contexte, marques);
    const vises = new Map();
    for (const bloc of blocs(avant, true, menageDe)) {
      let total = 0, poids = 0;
      for (const id of bloc) {
        for (const [v, w] of voisins.get(id) ?? []) {
          if (menageDe.get(v) === menageDe.get(id)) continue;
          total += x.get(v) * w;
          poids += w;
        }
      }
      for (const id of bloc) vises.set(id, poids ? total / poids : x.get(id));
    }
    calques.set(n, [...avant].sort((a, b) => secteur(a) - secteur(b) || vises.get(a) - vises.get(b) || avant.indexOf(a) - avant.indexOf(b)));
    essai.reste--;
    const c = evaluer();
    if (c < essai.meilleur - 1) { essai.meilleur = c; return true; }
    calques.set(n, avant);
    return false;
  };

  const deplacer = (n, fratrie) => {
    let gagne = false;
    for (let i = 0; i < unites(calques.get(n), fratrie, contexte).length; i++) {
      const avant = calques.get(n), liste = unites(avant, fratrie, contexte);
      const [bloc] = liste.splice(i, 1);
      let choix = null;
      for (let j = 0; j <= liste.length && essai.reste > 0; j++) {
        const ordre = [...liste.slice(0, j), bloc, ...liste.slice(j)].flat();
        if (j === i || !permis(ordre)) continue;
        essai.reste--;
        calques.set(n, ordre);
        const c = evaluer();
        if (c < essai.meilleur - 1) { essai.meilleur = c; choix = ordre; }
      }
      calques.set(n, choix ?? avant);
      gagne ||= !!choix;
    }
    return gagne;
  };

  const pairs = rangs.filter(n => !(n % 2));
  for (let tour = 0; tour < 4; tour++) {
    let gagne = false;
    for (const n of [...rangs, ...[...rangs].reverse()]) if (!(n % 2)) gagne = retrier(n) || gagne;
    for (const n of pairs) for (const fratrie of [false, true]) gagne = deplacer(n, fratrie) || gagne;
    if (!gagne || essai.reste <= 0) break;
  }
  if (contexte.axe) echangerBranches(dessin, contexte, marques, essai.meilleur);
}
