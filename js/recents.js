/** Les dernières fiches ouvertes sur cet appareil. */
const CLE = 'jigogen-v2-recents' + ':' + (new URLSearchParams(globalThis.location?.search??'').get('arbre')??'principal');

export function recents() {
  try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch { return []; }
}

export function retenir(id) {
  try { localStorage.setItem(CLE, JSON.stringify([id, ...recents().filter(x => x !== id)].slice(0, 6))); } catch { /* pas de stockage */ }
}
