/** De la saisie aux opérations envoyées au serveur. Fonctions pures, testées. */
const MOIS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** « 31/07/1980 », « 07/1980 », « 1980 », « vers 1900 » → date GEDCOM. */
export function dateGedcom(saisie) {
  const t = saisie.trim();
  const precision = /^(vers|ca\.?|env\.?|avant|après|apres)\s+/i.exec(t)?.[1].toLowerCase();
  const reste = precision ? t.replace(/^\S+\s+/, '') : t;
  const m = /^(?:(?:(\d{1,2})[/.-])?(\d{1,2})[/.-])?(\d{3,4})$/.exec(reste);
  if (!m || Number(m[2] ?? 1) < 1 || Number(m[2] ?? 1) > 12) return t.toUpperCase();   // déjà en GEDCOM, ou refusé par le serveur
  const date = [m[1] && Number(m[1]), m[2] && MOIS[m[2] - 1], m[3]].filter(Boolean).join(' ');
  return precision ? `${precision === 'avant' ? 'BEF' : precision.startsWith('apr') ? 'AFT' : 'ABT'} ${date}` : date;
}

/** L'inverse, pour remplir le formulaire ; les tournures rares restent telles quelles. */
export function dateSaisie(gedcom = '') {
  const m = /^(?:(ABT|BEF|AFT) )?(?:(?:(\d{1,2}) )?([A-Z]{3}) )?(\d{3,4})$/.exec(gedcom);
  if (!m || (m[3] && !MOIS.includes(m[3]))) return gedcom;
  const deux = n => String(n).padStart(2, '0');
  const date = [m[2] && deux(m[2]), m[3] && deux(MOIS.indexOf(m[3]) + 1), m[4]].filter(Boolean).join('/');
  return m[1] ? `${{ ABT: 'vers', BEF: 'avant', AFT: 'après' }[m[1]]} ${date}` : date;
}

/** Les champs tels que le serveur les nomme. */
export const champsDe = p => ({
  prenom: p?.prenom ?? '', nom: p?.patronyme ?? '', nom_naissance: p?.nomNaissance ?? '', sexe: p?.sexe ?? '',
  'naissance.date': p?.naissance?.date ?? '', 'naissance.lieu': p?.naissance?.lieu ?? '',
  'deces.date': p?.deces?.date ?? '', 'deces.lieu': p?.deces?.lieu ?? '', 'deces.cause': p?.cause ?? '',
  profession: p?.metier ?? '', decede: p?.deces ? 'oui' : '', vivant: p?.vivant ?? '',
});

/** Seulement ce qui a changé, avec l'ancienne valeur que le serveur exige. */
export function modification(p, valeurs, note) {
  const avant = champsDe(p), champs = {}, ancien = {};
  for (const [cle, v] of Object.entries(valeurs)) {
    if (v === avant[cle] || (cle === 'sexe' && !avant.sexe && v === 'U')) continue;
    champs[cle] = cle === 'decede' ? v === 'oui' : v;
    ancien[cle] = avant[cle];
  }
  const ops = Object.keys(champs).length ? [{ op: 'personne.modifier', id: p.id, champs, ancien }] : [];
  if (note !== (p.notes[0] ?? '')) ops.push({ op: 'note.remplacer', cible: p.id, texte: note });
  return ops;
}

const role = (sexe, famille) => (sexe === 'F' ? 'femme' : sexe === 'M' ? 'mari' : famille?.maris?.length ? 'femme' : 'mari');
/** Un parent saisi avec son enfant : déjà dans l'arbre, nouveau, ou « Inconnu ». */
export const NOUVEAU = '+', INCONNU = '*';

/** `choisi` : { pere, mere } (identifiant, '', NOUVEAU ou INCONNU) ; `noms` : ceux des nouveaux. */
export function filiation(id, choisi, noms = {}) {
  const ops = [], parents = {};
  for (const [cle, sexe] of [['pere', 'M'], ['mere', 'F']]) {
    const v = choisi[cle] ?? '';
    parents[cle] = v === NOUVEAU || v === INCONNU ? cle : v;
    if (parents[cle] !== cle) continue;
    const champs = v === INCONNU ? { prenom: 'Inconnu' } : Object.fromEntries(Object.entries(noms[cle] ?? {}).filter(([, t]) => t));
    ops.push({ op: 'personne.creer', ref: cle, champs: { ...champs, sexe } });
  }
  return [...ops, { op: 'parents.definir', id, ...parents }];
}

/** Créer quelqu'un et, s'il y a lieu, le relier : lien = parent, conjoint, enfant ou frere de `p`. */
export function ajout(arbre, valeurs, note, p = null, lien = '') {
  const champs = Object.fromEntries(Object.entries(valeurs).filter(([, v]) => v !== ''));
  if (champs.decede) champs.decede = true;
  const ops = [{ op: 'personne.creer', ref: 'n', champs }];
  if (note) ops.push({ op: 'note.ajouter', cible: 'n', texte: note });
  if (!p) return ops;
  if (lien === 'frere') ops.push({ op: 'fratrie.ajouter', id: p.id, autre: 'n' });
  if (lien === 'conjoint') ops.push(union(p, 'n'));
  if (lien === 'parent') {
    const [ref] = p.chezParents;
    const famille = arbre.familles.get(ref);
    ops.push(famille ? { op: 'famille.lier', famille: ref, role: role(valeurs.sexe, famille), personne: 'n' }
      : { op: 'famille.creer', [role(valeurs.sexe)]: 'n', enfants: [p.id] });
  }
  return ops;
}

/** Unir `p` à une personne (déjà là, ou la référence d'une nouvelle). */
export function union(p, autre) {
  const moi = role(p.sexe);
  return { op: 'famille.creer', [moi]: p.id, [moi === 'mari' ? 'femme' : 'mari']: autre };
}

/** Les champs d'une union tels que le serveur les nomme. */
export const champsUnion = f => ({ 'mariage.date': f.mariage?.date ?? '', 'mariage.lieu': f.mariage?.lieu ?? '', divorce: Boolean(f.divorce), 'divorce.date': f.divorceDate ?? '' });

export function modifierUnion(ref, famille, saisi) {
  const avant = champsUnion(famille);
  const champs = Object.fromEntries(Object.entries(saisi).filter(([c, v]) => v !== avant[c]));
  return Object.keys(champs).length ? [{ op: 'union.definir', famille: ref, champs }] : [];
}

/** La fiabilité (0 à 3) et la source saisies sur la fiche. */
export function sources(id, niveau, avant, texte) {
  const n = niveau === '' ? undefined : Number(niveau);
  if (texte) return [{ op: 'source.noter', id, texte, ...(n === undefined ? {} : { niveau: n }) }];
  return n === undefined || n === avant ? [] : [{ op: 'fiabilite.definir', id, niveau: n }];
}
