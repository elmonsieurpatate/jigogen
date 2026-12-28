/**
 * L'ordre de départ, de gauche à droite, pour les personnes et les losanges :
 * tout le côté du père avant lui, tout le côté de la mère après elle, à chaque
 * génération. La personne centrale est au milieu de sa fratrie.
 */
export function ordreDeDepart({ ids, sujet, unions, origines, enCouple, menageDe, rang }, naissance) {
  const suite = new Map(), faites = new Set();
  const poser = x => { if (x && !suite.has(x)) suite.set(x, suite.size); };

  /** Une personne, ses conjoints, puis toute leur descendance. */
  const descendre = id => {
    if (suite.has(id)) return;
    const menage = menageDe.get(id);
    menage.forEach(poser);
    for (const m of menage) {
      for (const u of enCouple.get(m)) {
        if (faites.has(u)) continue;
        faites.add(u);
        poser(u.id);
        u.enf.forEach(descendre);
      }
    }
  };

  /** La famille d'origine de `x` : ses ancêtres, puis ses frères et sœurs. */
  const cote = x => {
    const u = origines.get(x)[0];
    if (!u || faites.has(u)) return;
    faites.add(u);
    if (u.mari) cote(u.mari);
    poser(u.mari);
    poser(u.id);
    poser(u.femme);
    if (u.femme) cote(u.femme);
    u.enf.filter(e => e !== x).forEach(descendre);
  };

  const u = origines.get(sujet)[0];
  if (u) {
    faites.add(u);
    const autres = u.enf.filter(e => e !== sujet), moitie = Math.floor(autres.length / 2);
    if (u.mari) cote(u.mari);
    poser(u.mari);
    poser(u.id);
    poser(u.femme);
    autres.slice(0, moitie).forEach(descendre);
    descendre(sujet);
    autres.slice(moitie).forEach(descendre);
    if (u.femme) cote(u.femme);
  } else descendre(sujet);
  // les familles que ce parcours n'atteint pas, des plus anciennes aux plus jeunes
  ids.filter(id => !origines.get(id).length)
    .sort((a, b) => rang.get(a) - rang.get(b) || naissance(a) - naissance(b)).forEach(descendre);
  ids.forEach(descendre);
  unions.forEach(x => poser(x.id));
  return suite;
}
