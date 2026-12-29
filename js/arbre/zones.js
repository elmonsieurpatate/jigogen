/**
 * « Arbre 3 » : la zone de chacun. Depuis la personne centrale, chaque ancêtre
 * ouvre une branche : à gauche celle de son père, au milieu ses parents, sa
 * fratrie et leur descendance, à droite celle de sa mère ; et ainsi de suite en
 * remontant. Une clé « 0…1 » est à gauche, « 2…1 » à droite, « 1 » au centre.
 */
const PERE = '0', ICI = '1', MERE = '2';

/** Le début commun de deux chemins : la branche qui les contient tous les deux. */
function commun(a, b) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(0, i);
}

/** Chemin de chaque ancêtre ; atteint par deux côtés (ancêtres communs), il va à leur croisée. */
function ancetres({ sujet, origines }) {
  const chemins = new Map([[sujet, '']]), ordre = [sujet];
  for (let i = 0; i < ordre.length && i < 4000; i++) {
    const u = origines.get(ordre[i])[0];
    if (!u) continue;
    for (const [parent, pas] of [[u.mari, PERE], [u.femme, MERE]]) {
      if (!parent) continue;
      const nouveau = chemins.get(ordre[i]) + pas, ancien = chemins.get(parent);
      const chemin = ancien === undefined ? nouveau : commun(ancien, nouveau);
      if (chemin !== ancien) { chemins.set(parent, chemin); ordre.push(parent); }
    }
  }
  return chemins;
}

/** Rend Map id → clé de zone, la même pour tous les membres d'un ménage. */
export function zonesDe(f) {
  const chemins = ancetres(f), zone = new Map(), file = [];
  const poser = (id, cle) => {
    for (const m of f.menageDe.get(id)) if (!zone.has(m)) { zone.set(m, cle); file.push(m); }
  };
  // la fratrie de chaque ancêtre et leurs parents : la zone « ici » de sa branche
  const branches = [...chemins].sort((a, b) => a[1].length - b[1].length);
  for (const [id, chemin] of branches) {
    const u = f.origines.get(id)[0], cle = chemin + ICI;
    if (!u) { if (!chemin) poser(id, cle); continue; }
    for (const p of u.par) poser(p, cle);
    for (const e of u.enf) {
      if (chemins.has(e) && e !== id) continue;
      poser(e, cle);
      const suite = [e];                  // et toute la descendance des collatéraux
      for (let i = 0; i < suite.length; i++) {
        for (const m of f.menageDe.get(suite[i])) for (const v of f.enCouple.get(m)) for (const x of v.enf) if (!zone.has(x)) { poser(x, cle); suite.push(x); }
      }
    }
  }
  // le reste (remariages, familles des conjoints) suit son plus proche parent placé
  for (let i = 0; i < file.length; i++) {
    const id = file[i];
    for (const u of [...f.enCouple.get(id), ...f.origines.get(id)]) for (const x of [...u.par, ...u.enf]) if (!zone.has(x)) poser(x, zone.get(id));
  }
  for (const id of f.ids) if (!zone.has(id)) poser(id, MERE + MERE);   // sans aucun lien : au bout
  return zone;
}
