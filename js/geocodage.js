/**
 * Où est une commune. Seul son nom part vers geo.api.gouv.fr, jamais celui
 * d'une personne ; les positions sont gardées dans ce navigateur.
 */
const plier = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const MEMOIRE = 'carte-lieux-2';

/**
 * La position d'un lieu « hameau, commune, département, pays » : la première
 * partie qui est exactement une commune, dans le département s'il est nommé.
 * null : introuvable (étranger, ancienne commune…).
 */
export async function situer(lieu, demander = fetch) {
  const parties = lieu.split(',').map(x => x.trim()).filter(x => x && !/^\d+$/.test(x) && plier(x) !== 'france');
  const noms = parties.map(plier);
  for (const [i, partie] of parties.entries()) {
    const r = await demander(`https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(partie)}&fields=nom,departement,centre&boost=population&limit=20`);
    if (!r.ok) throw new Error('geo');
    const trouvees = (await r.json()).filter(c => c.centre);
    const autres = noms.filter((_, j) => j !== i);
    const ici = c => autres.includes(plier(c.departement?.nom || ''));
    const memes = trouvees.filter(c => plier(c.nom) === noms[i]);
    // nom raccourci (« Moelan » pour Moëlan-sur-Mer) : seulement s'il n'y en a qu'une
    const longues = memes.length ? [] : trouvees.filter(c => ici(c) && plier(c.nom).startsWith(`${noms[i]} sur `));
    const c = memes.find(ici)
      || (longues.length === 1 ? longues[0] : null)
      // seul : la commune la plus peuplée de ce nom
      || (autres.length ? null : memes[0]);
    if (c) return [c.centre.coordinates[1], c.centre.coordinates[0]];
  }
  return null;
}

const PATIENCE = 30000, ECHECS_MAX = 4;   // le service met parfois 10 s à répondre
const demanderVite = url => fetch(url, { signal: AbortSignal.timeout(PATIENCE) });

/**
 * lieu -> [latitude, longitude] ou null. `avancer` est appelé à chaque lieu
 * connu, pour les montrer sans attendre les autres. panne : le service n'a pas
 * répondu plusieurs fois de suite.
 */
export async function positions(lieux, avancer = () => {}) {
  let su = {};
  try { su = JSON.parse(localStorage.getItem(MEMOIRE)) || {}; } catch { /* mémoire illisible : on redemande */ }
  const garder = () => { try { localStorage.setItem(MEMOIRE, JSON.stringify(su)); } catch { /* plein : tant pis */ } };
  const reste = lieux.filter(l => !(l in su));
  for (const l of lieux) if (l in su) avancer(l, su[l]);
  let echecs = 0;                        // d'affilée
  const suivant = async () => {
    for (let l; (l = reste.shift()) && echecs < ECHECS_MAX;) {
      try {
        su[l] = await situer(l, demanderVite);
        echecs = 0;
        garder();                        // quitter la page ne perd pas ce qui est trouvé
        avancer(l, su[l]);
      } catch { echecs++; }
    }
  };
  await Promise.all([suivant(), suivant(), suivant(), suivant()]);
  return { su, panne: echecs >= ECHECS_MAX };
}
