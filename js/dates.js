/** Les dates GEDCOM écrites en français, au format court. */
const MOIS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** « 12 MAR 1914 » → « 12/03/1914 » ; « ABT 1900 » → « ca. 1900 ». */
export function dateCourte(d = '') {
  if (d.startsWith('ABT ')) return `ca. ${dateCourte(d.slice(4))}`;
  const [, jour, mois, an] = /^(\d{1,2}) ([A-Z]{3}) (\d{4})$/.exec(d) ?? [];
  const rang = MOIS.indexOf(mois) + 1;
  return rang ? `${jour.padStart(2, '0')}/${String(rang).padStart(2, '0')}/${an}` : d;
}
