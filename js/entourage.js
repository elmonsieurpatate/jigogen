/**
 * Les proches d'une personne selon le périmètre choisi : id → lien de parenté
 * ('' pour elle-même). `unions` : [{ pere, mere, enfants }]. Le premier lien
 * trouvé reste : les plus proches d'abord.
 */
const DEGRES = (n, proche, loin) => (n === 1 ? '' : n === 2 ? proche : `${'arrière-'.repeat(n - 2)}${proche}`) + loin;

export function entourage(id, unions, choix, sexe = () => 'U') {
  const liens = new Map([[id, '']]);
  const mot = (x, homme, femme, autre) => (sexe(x) === 'M' ? homme : sexe(x) === 'F' ? femme : autre);
  const noter = (x, lien) => { if (x && !liens.has(x)) liens.set(x, lien); };
  const parentsDe = x => unions.filter(c => c.enfants.includes(x)).flatMap(c => [c.pere, c.mere]).filter(Boolean);
  const couplesDe = x => unions.filter(c => c.pere === x || c.mere === x);
  /** Les générations successives en suivant `suivants`, sans repasser par les mêmes. */
  const generations = (suivants, loin) => {
    const vus = new Set([id]), rangs = [];
    for (let rang = [id]; rangs.length < loin;) {
      rang = [...new Set(rang.flatMap(suivants))].filter(x => !vus.has(x));
      if (!rang.length) break;
      rang.forEach(x => vus.add(x));
      rangs.push(rang);
    }
    return rangs;
  };

  if (choix.parents) for (const x of parentsDe(id)) noter(x, mot(x, 'père', 'mère', 'parent'));
  if (choix.fratrie) {
    const parents = parentsDe(id);
    for (const u of unions.filter(c => parents.includes(c.pere) || parents.includes(c.mere))) for (const x of u.enfants) noter(x, mot(x, 'frère', 'sœur', 'frère ou sœur'));
  }
  for (const u of couplesDe(id)) {
    const autre = u.pere === id ? u.mere : u.pere;
    if (choix.conjoints) noter(autre, mot(autre, 'conjoint', 'conjointe', 'conjoint'));
    if (choix.enfants) for (const x of u.enfants) noter(x, mot(x, 'fils', 'fille', 'enfant'));
  }
  if (choix.descendants) {
    generations(x => couplesDe(x).flatMap(u => u.enfants), 99).forEach((rang, i) => {
      const n = i + 1;
      for (const x of rang) noter(x, mot(x, DEGRES(n, 'petit-', 'fils'), n === 1 ? 'fille' : DEGRES(n, 'petite-', 'fille'), DEGRES(n, 'petit-', 'enfant')));
    });
  }
  const ascendants = generations(parentsDe, choix.branche ? 99 : Number(choix.ascendants) || 0);
  ascendants.forEach((rang, i) => {
    const n = i + 1;
    for (const x of rang) noter(x, mot(x, DEGRES(n, 'grand-', 'père'), DEGRES(n, 'grand-', 'mère'), n === 1 ? 'parent' : 'aïeul'));
  });
  // toute la branche : les ancêtres, leurs descendants (oncles, cousins…) et les conjoints
  if (choix.branche) {
    const file = [id, ...ascendants.flat()], vus = new Set();
    while (file.length) {
      const x = file.shift();
      if (vus.has(x)) continue;
      vus.add(x);
      for (const u of couplesDe(x)) {
        for (const y of [u.pere, u.mere, ...u.enfants]) noter(y, 'famille');
        file.push(...u.enfants);
      }
    }
  }
  return liens;
}
