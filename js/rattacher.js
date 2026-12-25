/**
 * Rattacher un autre arbre au sien, à partir d'une personne présente dans les
 * deux (par exemple : ma femme, dans mon arbre et dans celui de sa mère).
 *
 * La fusion ne fait qu'ajouter et compléter : une information déjà saisie dans
 * mon arbre n'est jamais remplacée, et un enfant qui a déjà des parents les
 * garde (c'est signalé dans le bilan).
 */

const plier = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const prenom = p => plier(p.givn).split(/[\s-]+/)[0];
const annee = p => Number(/\b(\d{4})\b/.exec(p.birth?.date || '')?.[1]) || null;
const nomDe = p => p.name || p.id.replace(/@/g, '');

/** Deux fiches de proches désignent-elles la même personne ? */
function pareil(a, b) {
  if (!prenom(a) || prenom(a) !== prenom(b)) return false;
  if (a.surn && b.surn && plier(a.surn) !== plier(b.surn)) return false;
  if (a.sex !== 'U' && b.sex !== 'U' && a.sex !== b.sex) return false;
  return !annee(a) || !annee(b) || Math.abs(annee(a) - annee(b)) <= 1;
}

/** Préfixe les identifiants d'un GEDCOM pour qu'ils ne heurtent pas les miens. */
export function renommer(texte, prefixe) {
  return texte.split(/\r\n|\r|\n/).map(l => l
    .replace(/^(\s*0 )@([^@#\s][^@]*)@/, `$1@${prefixe}$2@`)
    .replace(/^(\s*\d+ \S+ )@([^@#\s][^@]*)@\s*$/, `$1@${prefixe}$2@`)).join('\n');
}

const parentsDe = (arbre, p) => {
  const f = arbre.families.get(p.famc[0]);
  return [f?.husb, f?.wife].map(i => arbre.individuals.get(i));
};
const conjointsDe = (arbre, p) => p.fams.map(i => arbre.families.get(i)).filter(Boolean)
  .map(f => arbre.individuals.get(f.husb === p.id ? f.wife : f.husb)).filter(Boolean);
const enfantsDe = (arbre, p) => p.fams.flatMap(i => arbre.families.get(i)?.chil || [])
  .map(i => arbre.individuals.get(i)).filter(Boolean);

/** Qui, dans l'autre arbre, est déjà dans le mien : Map id_autre -> id_mien.
 *  On part de la personne commune et on avance de proche en proche. */
export function correspondances(mien, autre, moi, lui) {
  const paires = new Map(), pris = new Set(), file = [];
  const associer = (a, b) => {
    if (paires.has(b.id) || pris.has(a.id)) return;
    paires.set(b.id, a.id);
    pris.add(a.id);
    file.push([a, b]);
  };
  const propager = () => {
    while (file.length) {
      const [a, b] = file.shift();
      const pa = parentsDe(mien, a), pb = parentsDe(autre, b);
      for (const i of [0, 1]) if (pa[i] && pb[i] && pareil(pa[i], pb[i])) associer(pa[i], pb[i]);
      for (const proches of [conjointsDe, enfantsDe]) {
        const miens = proches(mien, a);
        for (const y of proches(autre, b)) {
          const x = miens.find(m => !pris.has(m.id) && pareil(m, y));
          if (x) associer(x, y);
        }
      }
    }
  };
  associer(mien.individuals.get(moi), autre.individuals.get(lui));
  propager();
  // ailleurs dans l'arbre : seulement nom complet et année de naissance identiques
  const cle = p => prenom(p) && p.surn && annee(p) ? `${plier(p.givn)}|${plier(p.surn)}|${annee(p)}` : null;
  const index = new Map([...mien.individuals.values()].filter(cle).map(p => [cle(p), p]));
  for (const b of autre.individuals.values()) {
    const a = cle(b) && index.get(cle(b));
    if (a) { associer(a, b); propager(); }
  }
  return paires;
}

/** Les blocs « 1 SOUR … » d'une fiche. */
function sources(p) {
  const blocs = [];
  let bloc = null;
  for (const l of p._unknown || []) {
    if (l.startsWith('1 ')) { bloc = l.startsWith('1 SOUR') ? [l] : null; if (bloc) blocs.push(bloc); }
    else if (bloc) bloc.push(l);
  }
  return blocs;
}

function completer(a, b) {
  let touche = false;
  const prendre = (obj, src, k) => { if (!obj[k] && src?.[k]) { obj[k] = src[k]; touche = true; } };
  for (const k of ['givn', 'surn', 'occu', 'note']) prendre(a, b, k);
  for (const k of ['date', 'plac']) prendre(a.birth, b.birth, k);
  for (const k of ['date', 'plac', 'caus']) prendre(a.death, b.death, k);
  if (a.sex === 'U' && b.sex !== 'U') { a.sex = b.sex; touche = true; }
  if (b.deceased && !a.deceased) { a.deceased = true; touche = true; }
  if (!sources(a).length) {
    for (const bloc of sources(b)) { (a._unknown ||= []).push(...bloc); touche = true; }
  }
  return touche;
}

/** La famille de mon arbre qui correspond à celle de l'autre, s'il y en a une. */
function familleExistante(mien, husb, wife, enfants) {
  const toutes = [...mien.families.values()];
  if (husb && wife) {
    const couple = toutes.find(f => (f.husb === husb && f.wife === wife) || (f.husb === wife && f.wife === husb));
    if (couple) return couple;
  }
  const libre = f => (!husb || !f.husb || f.husb === husb) && (!wife || !f.wife || f.wife === wife);
  for (const c of enfants) {
    const f = mien.families.get(mien.individuals.get(c)?.famc[0]);
    if (f && libre(f)) return f;
  }
  if (!husb !== !wife) {
    return toutes.find(f => libre(f) && (husb ? f.husb === husb && !f.wife : f.wife === wife && !f.husb));
  }
  return null;
}

/**
 * Fusionne `autre` dans `mien` (modifié sur place). Les identifiants de `autre`
 * doivent déjà être distincts des miens (voir renommer).
 * Rend { ajoutes, communs, completes, conflits } : des listes de noms.
 */
export function fusionner(mien, autre, moi, lui) {
  const paires = correspondances(mien, autre, moi, lui);
  const bilan = { ajoutes: [], communs: [], completes: [], conflits: [] };
  const ici = id => id && autre.individuals.has(id) ? paires.get(id) || id : null;

  for (const b of autre.individuals.values()) {
    const a = mien.individuals.get(paires.get(b.id));
    if (a) {
      bilan.communs.push(nomDe(a));
      if (completer(a, b)) bilan.completes.push(a.id);
      continue;
    }
    const neuf = structuredClone(b);
    neuf.famc = [];
    neuf.fams = [];
    delete neuf.media;             // ses photos restent sur son compte
    delete neuf._primMedia;
    mien.individuals.set(neuf.id, neuf);
    bilan.ajoutes.push(nomDe(neuf));
  }

  const lier = (personne, liste, fam) => {
    const p = mien.individuals.get(personne);
    if (p && !p[liste].includes(fam)) p[liste].push(fam);
  };
  for (const g of autre.families.values()) {
    const husb = ici(g.husb), wife = ici(g.wife);
    const enfants = g.chil.map(ici).filter(Boolean);
    let f = familleExistante(mien, husb, wife, enfants);
    if (!f) {
      f = structuredClone(g);
      Object.assign(f, { husb: null, wife: null, chil: [] });
      delete f.media;
      mien.families.set(f.id, f);
    }
    for (const [place, autrePlace, qui] of [['husb', 'wife', husb], ['wife', 'husb', wife]]) {
      if (!qui) continue;
      if (!f[place] && f[autrePlace] !== qui) f[place] = qui;
      if (f[place] === qui || f[autrePlace] === qui) lier(qui, 'fams', f.id);
    }
    const m = g.marriages?.[0];
    if (m && !f.marriages.length) f.marriages.push(structuredClone(m));
    for (const c of enfants) {
      if (f.chil.includes(c)) continue;
      const p = mien.individuals.get(c);
      if (p.famc.length) { bilan.conflits.push(nomDe(p)); continue; }   // mes parents priment
      f.chil.push(c);
      lier(c, 'famc', f.id);
    }
  }
  bilan.completes = bilan.completes.map(id => nomDe(mien.individuals.get(id)));
  return bilan;
}
