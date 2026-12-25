/* Sauvegardes de l'arbre, côté interface (voir api/backups.php). */

const API = 'api/backups.php';
export const urlSauvegarde = nom => `${API}?f=${encodeURIComponent(nom)}`;

const poster = corps => fetch(API, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'genea' },
  body: JSON.stringify(corps),
}).catch(() => null);

/** Vrai si l'arbre a bien été copié. */
export const sauvegarder = async (motif = '') => Boolean((await poster({ motif }))?.ok);
export const supprimerSauvegarde = nom => poster({ supprimer: nom });
export const listerSauvegardes = async () => (await fetch(API).then(r => r.ok ? r.json() : null).catch(() => null))?.sauvegardes || null;

/** « 2026-01-31_14-05-09_avant-import.ged » → « 31/01/2026 à 14:05 · avant import » */
export function titreSauvegarde(nom) {
  const m = /^(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)-\d\d(?:_([a-z-]+))?\.ged$/.exec(nom);
  return m ? `${m[3]}/${m[2]}/${m[1]} à ${m[4]}:${m[5]}${m[6] ? ` · ${m[6].replace(/-/g, ' ')}` : ''}` : nom;
}
