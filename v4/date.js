const GED = ['', 'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const FRANCAIS = ['', 'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
const erreur = () => new Error('Date civile impossible. Vérifiez le jour, le mois et l’année.');
const jours = (an, mois) => [31, (an % 4 === 0 && (an % 100 !== 0 || an % 400 === 0)) ? 29 : 28,31,30,31,30,31,31,30,31,30,31][mois-1];
function composer(an, mois, jour) {
  if (+an < 1 || mois != null && (!Number.isInteger(+mois) || +mois < 1 || +mois > 12) ||
      jour != null && (!mois || !Number.isInteger(+jour) || +jour < 1 || +jour > jours(+an,+mois))) throw erreur();
  return [jour == null ? '' : +jour, mois == null ? '' : GED[+mois], an].filter(Boolean).join(' ');
}
const uneDate = t => {
  let m = /^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2}))?)?$/.exec(t);
  if (m) return composer(m[1], m[2], m[3]);
  m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/.exec(t);
  if (m) return composer(m[3], m[2], m[1]);
  m = /^(?:(\d{1,2}|1er) )?([a-z]+) (\d{3,4})$/.exec(t);
  const mois = m ? FRANCAIS.indexOf(m[2]) : -1;
  if (mois > 0) return composer(m[3], mois, m[1] === '1er' ? 1 : m[1]);
  if (/^\d{3}$/.test(t)) return composer(t);
  m = /^(?:(\d{1,2}) )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec) (\d{3,4})$/.exec(t);
  if (m) return composer(m[3], GED.indexOf(m[2].toUpperCase()), m[1]);
  throw new Error('Date non comprise. Exemples : 1921-12-06, 6 décembre 1921, 1921, vers 1800.');
};
function bornes(d) {
  const mots = d.split(' '), an = +mots.pop(), mois = mots.length ? GED.indexOf(mots.pop()) : 0, jour = +mots[0] || 0;
  let m = mois || 12;
  return [an*10000+(mois||1)*100+(jour||1), an*10000+m*100+(jour||jours(an,m))];
}
function intervalle(debut, fin, separateur, prefixe) {
  const a = uneDate(debut), b = uneDate(fin);
  if (bornes(a)[0] > bornes(b)[1]) throw new Error('La fin de la période précède son début.');
  return `${prefixe} ${a} ${separateur} ${b}`;
}
/** Une date saisie (ISO ou en français) au format GEDCOM. */
export function dateGedcom(saisie) {
  const t = String(saisie ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  if (!t) return '';
  let m = /^(vers|environ|abt|avant|bef|apres|aft|cal|est) (.+)$/.exec(t);
  if (m) return `${{ vers: 'ABT', environ: 'ABT', abt: 'ABT', avant: 'BEF', bef: 'BEF', apres: 'AFT', aft: 'AFT', cal: 'CAL', est: 'EST' }[m[1]]} ${uneDate(m[2])}`;
  m = /^(?:entre|bet) (.+) (?:et|and) (.+)$/.exec(t);
  if (m) return intervalle(m[1],m[2],'AND','BET');
  m = /^(?:de|from) (.+?) (?:a|to) (.+)$/.exec(t);
  if (m) return intervalle(m[1],m[2],'TO','FROM');
  m = /^from (.+)$/.exec(t);
  if (m) return `FROM ${uneDate(m[1])}`;
  return uneDate(t);
}

