// Les incohérences de la les mêmes règles qu'en production.
const assert = require('assert');
(async () => {
  const { incoherences } = await import('../js/controles.js');
  const { modele } = await import('../js/modele.js');
  const p = (id, nom, sexe, naissance, deces, ...liens) => [`0 @${id}@ INDI`, `1 NAME ${nom}`, `1 SEX ${sexe}`,
    ...(naissance ? ['1 BIRT', `2 DATE ${naissance}`] : []), ...(deces ? ['1 DEAT', `2 DATE ${deces}`] : []), ...liens];
  const arbre = modele([
    ...p('P', 'Paul /Un/', 'M', 1900, 1910, '1 FAMS @F1@'), ...p('M', 'Marie /Deux/', 'F', 1905, '', '1 FAMS @F1@'),
    ...p('E', 'Eve /Un/', 'F', 1915, 1900, '1 FAMC @F1@'),
    ...p('A', 'Jean /Double/', 'M', 1950, ''), ...p('B', 'Jean /Double/', 'M', 1950, ''),
    ...p('C', 'Luc /Boucle/', 'M', '', '', '1 FAMC @F2@', '1 FAMS @F2@'),
    '0 @F1@ FAM', '1 HUSB @P@', '1 WIFE @M@', '1 CHIL @E@', '1 MARR', '2 DATE 1912',
    '0 @F2@ FAM', '1 HUSB @C@', '1 CHIL @C@'].join('\n'));
  const textes = incoherences(arbre).map(a => `${a.ids[0].slice(1, -1)} ${a.texte}`);
  for (const attendu of ['E décès (1900) avant la naissance (1915)', 'P mariage (1912) après le décès (1910)', 'M mariage à 7 ans',
    'E la mère avait 10 ans à la naissance', 'E né après la mort du père', 'C est son propre ancêtre', 'A 2 fiches semblent être la même personne']) {
    assert.ok(textes.some(t => t === attendu || (attendu.startsWith('A ') && t.endsWith(attendu.slice(2)))), `manque : ${attendu} dans ${textes.join(' | ')}`);
  }
  console.log('  incohérences de la v2 — OK');
})().catch(e => { console.error(e); process.exit(1); });
