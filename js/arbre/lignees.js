/**
 * De quel côté de la personne centrale vient chacun, « pere » ou « mere » : ses
 * ancêtres de ce côté et toute leur parenté. Sert à écarter les deux lignées.
 */
export function lignees({ sujet, origines, enCouple }) {
  const cote = new Map(), montes = new Set(), descendus = new Set();
  const noter = (id, c) => { if (id && !cote.has(id)) cote.set(id, c); };
  const conjoint = (u, id) => (u.mari === id ? u.femme : u.mari);

  const descendre = (id, c) => {
    if (descendus.has(id)) return;
    descendus.add(id);
    noter(id, c);
    for (const u of enCouple.get(id)) {
      noter(conjoint(u, id), c);
      u.enf.forEach(e => descendre(e, c));
    }
  };
  /** Les autres unions d'un parent : leur conjoint et leur descendance. */
  const unionsDe = (p, c, sauf, unions) => {
    for (const u of enCouple.get(p)) {
      if (u === unions) continue;
      noter(conjoint(u, p), c);
      u.enf.filter(e => e !== sauf).forEach(e => descendre(e, c));
    }
  };
  const monter = (id, c) => {
    if (montes.has(id)) return;
    montes.add(id);
    for (const p of origines.get(id)[0]?.par ?? []) {
      noter(p, c);
      monter(p, c);
      unionsDe(p, c, id);
    }
  };

  const mienne = origines.get(sujet)[0];
  const cotes = [[mienne?.mari, 'pere'], [mienne?.femme, 'mere']].filter(([p]) => p);
  for (const [p, c] of cotes) { noter(p, c); monter(p, c); }
  // les demi-frères et sœurs suivent le parent commun, pas la fratrie entière
  for (const [p, c] of cotes) unionsDe(p, c, null, mienne);
  return cote;
}
