/** Les bibliothèques tierces, chargées à la demande et une seule fois. */
const chargees = new Map();

export function bibliotheque(fichier, nom) {
  if (!chargees.has(fichier)) {
    chargees.set(fichier, new Promise((ok, ko) => document.head.append(Object.assign(document.createElement('script'), {
      src: new URL(`../../vendor/${fichier}`, import.meta.url).href,
      onload: () => ok(window[nom]),
      onerror: () => { chargees.delete(fichier); ko(new Error(`${fichier} introuvable`)); },
    }))));
  }
  return chargees.get(fichier);
}
