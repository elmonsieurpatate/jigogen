/**
 * Rattacher l'arbre d'un proche, à partir d'une personne présente dans les deux.
 * La fusion ne fait qu'ajouter et compléter : une information saisie dans mon
 * arbre n'est jamais remplacée, et un enfant qui a des parents les garde.
 * Elle travaille sur les lignes GEDCOM : ce qu'elle ne comprend pas est recopié.
 */
import { ecrire, enfant, enfants, lire, valeur } from './gedcom.js';
import { modele, rang } from './modele.js';
import { plier } from './ui/html.js';

const prenom = p => plier(p.prenom).split(/[\s-]+/)[0];
const annee = p => Math.floor(rang(p.naissance?.date) / 10000);

/** Deux fiches de proches désignent-elles la même personne ? */
function pareil(a, b) {
  if (!prenom(a) || prenom(a) !== prenom(b)) return false;
  if (a.patronyme && b.patronyme && plier(a.patronyme) !== plier(b.patronyme)) return false;
  if (a.sexe && b.sexe && a.sexe !== b.sexe) return false;
  return !annee(a) || !annee(b) || Math.abs(annee(a) - annee(b)) <= 1;
}

/** Des identifiants préfixés, pour qu'ils ne heurtent pas les miens. */
export function renommer(texte, prefixe) {
  return texte.split(/\r\n|\r|\n/).map(l => l
    .replace(/^(\s*0 )@([^@#\s][^@]*)@/, `$1@${prefixe}$2@`)
    .replace(/^(\s*\d+ \S+ )@([^@#\s][^@]*)@\s*$/, `$1@${prefixe}$2@`)).join('\n');
}

const proches = (arbre, p, refs, champ) => refs.flatMap(r => arbre.familles.get(r)?.[champ] ?? [])
  .filter(id => id !== p.id).map(id => arbre.personnes.get(id)).filter(Boolean);

/** Qui, dans l'autre arbre, est déjà dans le mien : Map de ses identifiants vers les miens. */
export function correspondances(mien, autre, moi, lui) {
  const paires = new Map(), pris = new Set(), file = [];
  const associer = (a, b) => {
    if (!a || !b || paires.has(b.id) || pris.has(a.id)) return;
    paires.set(b.id, a.id);
    pris.add(a.id);
    file.push([a, b]);
  };
  const propager = () => {
    while (file.length) {
      const [a, b] = file.shift();
      for (const [refs, champ] of [['chezParents', 'conjoints'], ['enCouple', 'conjoints'], ['enCouple', 'enfants']]) {
        const miens = proches(mien, a, a[refs], champ);
        for (const y of proches(autre, b, b[refs], champ)) associer(miens.find(m => !pris.has(m.id) && pareil(m, y)), y);
      }
    }
  };
  associer(mien.personnes.get(moi), autre.personnes.get(lui));
  propager();
  // ailleurs dans l'arbre : seulement nom complet et année de naissance identiques
  const cle = p => (prenom(p) && p.patronyme && annee(p) ? `${plier(p.prenom)}|${plier(p.patronyme)}|${annee(p)}` : null);
  const index = new Map([...mien.personnes.values()].filter(cle).map(p => [cle(p), p]));
  for (const b of autre.personnes.values()) {
    const a = cle(b) && index.get(cle(b));
    if (a) { associer(a, b); propager(); }
  }
  return paires;
}

const LIENS = ['FAMC', 'FAMS', 'OBJE', 'CHAN'];
const copie = n => ({ ...n, fils: n.fils.map(copie) });

/** Ce que sa fiche sait et pas la mienne : noms d'événements et détails absents. */
function completer(a, b) {
  let touche = false;
  for (const bloc of b.fils) {
    if (LIENS.includes(bloc.tag) || bloc.tag === 'NAME') continue;
    const chezMoi = enfant(a, bloc.tag);
    if (!chezMoi) { a.fils.push(copie(bloc)); touche = true; continue; }
    if (!['BIRT', 'DEAT', 'BAPM', 'BURI'].includes(bloc.tag)) continue;
    for (const detail of bloc.fils) if (!enfant(chezMoi, detail.tag)) { chezMoi.fils.push(copie(detail)); touche = true; }
  }
  return touche;
}

const ligne = (n, tag, v) => n.fils.push({ niveau: n.niveau + 1, tag, reste: ` ${v}`, fils: [] });
const lier = (fiche, tag, ref) => { if (!enfants(fiche, tag).some(x => valeur(x) === ref)) ligne(fiche, tag, ref); };

/** La famille de mon arbre qui correspond à la sienne. */
function familleExistante(familles, mari, femme, petits, fiches) {
  const de = (f, tag) => valeur(enfant(f, tag));
  if (mari && femme) {
    const couple = familles.find(f => [de(f, 'HUSB'), de(f, 'WIFE')].sort().join() === [mari, femme].sort().join());
    if (couple) return couple;
  }
  const libre = f => (!mari || !de(f, 'HUSB') || de(f, 'HUSB') === mari) && (!femme || !de(f, 'WIFE') || de(f, 'WIFE') === femme);
  for (const c of petits) {
    const ref = valeur(enfant(fiches.get(c), 'FAMC'));
    const f = familles.find(x => x.ref === ref);
    if (f && libre(f)) return f;
  }
  if (!mari === !femme) return null;
  return familles.find(f => libre(f) && (mari ? de(f, 'HUSB') === mari && !de(f, 'WIFE') : de(f, 'WIFE') === femme && !de(f, 'HUSB')));
}

/**
 * Fusionne le GEDCOM d'un proche dans le mien. moi / lui : la même personne
 * dans chacun. Rend { texte, ajoutes, communs, completes, conflits }.
 */
export function fusionner(mienTexte, sonTexte, moi, lui) {
  const prefixe = 'R';
  const autreTexte = renommer(sonTexte, prefixe);
  const mien = modele(mienTexte), autre = modele(autreTexte);
  const paires = correspondances(mien, autre, moi, lui.replace('@', `@${prefixe}`));
  const bilan = { ajoutes: [], communs: [], completes: [], conflits: [] };

  const racine = lire(mienTexte), sienne = lire(autreTexte);
  const fiches = new Map(racine.fils.filter(f => f.ref).map(f => [f.ref, f]));
  // toujours avant la fin du fichier
  const ajouter = f => {
    const fin = racine.fils.findIndex(x => x.tag === 'TRLR');
    racine.fils.splice(fin < 0 ? racine.fils.length : fin, 0, f);
  };

  // les sources et notes citées viennent avec
  for (const f of sienne.fils) if (['SOUR', 'NOTE', 'REPO'].includes(f.tag) && !fiches.has(f.ref)) { fiches.set(f.ref, f); ajouter(f); }

  for (const f of sienne.fils.filter(x => x.tag === 'INDI')) {
    const id = paires.get(f.ref);
    if (id) {
      bilan.communs.push(mien.personnes.get(id).nom);
      if (completer(fiches.get(id), f)) bilan.completes.push(mien.personnes.get(id).nom);
      continue;
    }
    const neuf = { ...f, fils: f.fils.filter(x => !LIENS.includes(x.tag)).map(copie) };   // ses photos restent sur son compte
    fiches.set(f.ref, neuf);
    ajouter(neuf);
    bilan.ajoutes.push(autre.personnes.get(f.ref).nom);
  }

  const ici = ref => (autre.personnes.has(ref) ? paires.get(ref) ?? ref : '');
  const familles = racine.fils.filter(f => f.tag === 'FAM');
  for (const g of sienne.fils.filter(x => x.tag === 'FAM')) {
    const mari = ici(valeur(enfant(g, 'HUSB'))), femme = ici(valeur(enfant(g, 'WIFE')));
    const petits = enfants(g, 'CHIL').map(c => ici(valeur(c))).filter(Boolean);
    let f = familleExistante(familles, mari, femme, petits, fiches);
    if (!f) {
      f = { ...g, fils: g.fils.filter(x => !['HUSB', 'WIFE', 'CHIL', ...LIENS].includes(x.tag)).map(copie) };
      familles.push(f);
      ajouter(f);
    } else if (!enfant(f, 'MARR') && enfant(g, 'MARR')) f.fils.push(copie(enfant(g, 'MARR')));
    for (const [place, autrePlace, qui] of [['HUSB', 'WIFE', mari], ['WIFE', 'HUSB', femme]]) {
      if (!qui) continue;
      if (!enfant(f, place) && valeur(enfant(f, autrePlace)) !== qui) ligne(f, place, qui);
      if ([valeur(enfant(f, place)), valeur(enfant(f, autrePlace))].includes(qui)) lier(fiches.get(qui), 'FAMS', f.ref);
    }
    for (const c of petits) {
      if (enfants(f, 'CHIL').some(x => valeur(x) === c)) continue;
      const fiche = fiches.get(c);
      if (enfant(fiche, 'FAMC')) { bilan.conflits.push(mien.personnes.get(c)?.nom ?? c); continue; }   // mes parents priment
      ligne(f, 'CHIL', c);
      lier(fiche, 'FAMC', f.ref);
    }
  }
  return { texte: ecrire(racine), ...bilan };
}
