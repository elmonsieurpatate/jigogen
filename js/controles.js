/**
 * Les incohérences qu'un arbre accumule sans qu'on le voie : dates impossibles,
 * boucles, doublons. Mêmes règles et mêmes seuils qu'en production ; seules les
 * années comptent, et rien n'est dit d'une année illisible.
 */
import { rang } from './modele.js';
import { plier } from './ui/html.js';

const AGE_MAX = 115, MARIAGE_MIN = 13;
const PARENT = { mere: { role: 'la mère', min: 12, max: 56, apres: 0 }, pere: { role: 'le père', min: 13, max: 85, apres: 1 } };

const annee = e => Math.floor(rang(e?.date) / 10000) || null;

/** Qui se retrouve son propre ancêtre : parcours en profondeur, sans récursion. */
function boucles({ personnes, familles }) {
  const parents = id => personnes.get(id).chezParents.flatMap(r => familles.get(r)?.conjoints ?? []).filter(p => personnes.has(p));
  const vus = new Map(), trouves = new Set();          // 1 : sur le chemin, 2 : fini
  for (const depart of personnes.keys()) {
    if (vus.has(depart)) continue;
    const pile = [[depart, parents(depart), 0]];
    vus.set(depart, 1);
    while (pile.length) {
      const haut = pile[pile.length - 1];
      if (haut[2] >= haut[1].length) { vus.set(haut[0], 2); pile.pop(); continue; }
      const suivant = haut[1][haut[2]++];
      if (vus.get(suivant) === 1) trouves.add(suivant);
      else if (!vus.has(suivant)) { vus.set(suivant, 1); pile.push([suivant, parents(suivant), 0]); }
    }
  }
  return trouves;
}

/** Même nom, avec une année de naissance ou des parents communs, et rien de contraire. */
function doublons({ personnes }) {
  const parNom = new Map();
  for (const p of personnes.values()) {
    const nom = plier(p.nom);
    if (nom.includes(' ')) parNom.set(nom, [...(parNom.get(nom) ?? []), p]);
  }
  const memes = (a, b) => {
    const [x, y] = [annee(a.naissance), annee(b.naissance)], [m, n] = [a.chezParents.join(), b.chezParents.join()];
    const contraire = (x && y && x !== y) || (m && n && m !== n) || (/^[MF]$/.test(a.sexe) && /^[MF]$/.test(b.sexe) && a.sexe !== b.sexe);
    return !contraire && Boolean((x && x === y) || (m && m === n));
  };
  return [...parNom.values()].flatMap(liste => {
    const groupes = [];
    for (const p of liste) {
      const lies = groupes.filter(g => g.some(q => memes(p, q)));
      for (const g of lies) groupes.splice(groupes.indexOf(g), 1);
      groupes.push([p, ...lies.flat()]);
    }
    return groupes.filter(g => g.length > 1);
  });
}

/** [{ niveau, ids, texte }] : la première personne est celle à ouvrir. */
export function incoherences(arbre) {
  const { personnes, familles } = arbre, liste = [];
  const noter = (niveau, ids, texte) => liste.push({ niveau, ids, texte });
  const nees = new Map(), mortes = new Map();
  for (const p of personnes.values()) {
    const n = annee(p.naissance), d = annee(p.deces);
    if (n) nees.set(p.id, n);
    if (d) mortes.set(p.id, d);
    if (n && d && d < n) noter('erreur', [p.id], `décès (${d}) avant la naissance (${n})`);
    else if (n && d && d - n > AGE_MAX) noter('alerte', [p.id], `${d - n} ans au décès`);
  }
  for (const f of familles.values()) {
    const epoux = f.conjoints.filter(id => personnes.has(id));
    const pere = f.maris.find(id => personnes.has(id)), mere = epoux.find(id => !f.maris.includes(id));
    if (epoux.length + f.enfants.filter(id => personnes.has(id)).length <= 1 && !f.mariage?.date && !f.mariage?.lieu) {
      noter('info', epoux, 'famille sans autre membre');
    }
    if (pere && mere && personnes.get(pere).sexe === 'F' && personnes.get(mere).sexe !== 'F') noter('alerte', [pere], 'notée comme le mari, mais de sexe féminin');
    if (pere && mere && personnes.get(mere).sexe === 'M' && personnes.get(pere).sexe !== 'M') noter('alerte', [mere], 'noté comme l’épouse, mais de sexe masculin');
    const union = annee(f.mariage);
    for (const id of union ? epoux : []) {
      const n = nees.get(id), d = mortes.get(id);
      if (n && union < n) noter('erreur', [id], `mariage (${union}) avant la naissance (${n})`);
      else if (n && union - n < MARIAGE_MIN) noter('alerte', [id], `mariage à ${union - n} ans`);
      if (d && union > d) noter('erreur', [id], `mariage (${union}) après le décès (${d})`);
    }
    for (const enfant of f.enfants) {
      const n = nees.get(enfant);
      if (!n) continue;
      for (const [id, { role, min, max, apres }] of [[mere, PARENT.mere], [pere, PARENT.pere]]) {
        if (!id) continue;
        const age = n - nees.get(id);
        if (age < 0) noter('erreur', [enfant, id], `né avant ${role}`);
        else if (age < min || age > max) noter('alerte', [enfant, id], `${role} avait ${age} ans à la naissance`);
        if (n > mortes.get(id) + apres) noter('erreur', [enfant, id], `né après la mort ${apres ? 'du père' : 'de la mère'}`);
      }
    }
  }
  for (const id of boucles(arbre)) noter('erreur', [id], 'est son propre ancêtre');
  for (const g of doublons(arbre)) noter('info', g.map(p => p.id), `${g.length} fiches semblent être la même personne`);
  const ordre = ['erreur', 'alerte', 'info'];
  return liste.sort((a, b) => ordre.indexOf(a.niveau) - ordre.indexOf(b.niveau));
}
