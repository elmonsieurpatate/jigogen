// La portée des paramètres de la qui reste affiché autour d'une personne.
const assert = require('assert');
(async () => {
  const { horsPortee } = await import('../js/arbre/portee.js');
  const { modele } = await import('../js/modele.js');
  const p = (id, ...liens) => [`0 @${id}@ INDI`, `1 NAME ${id} /T/`, ...liens.map(([t, f]) => `1 ${t} @${f}@`)];
  // GP+GM → Père, Oncle ; Père+Mère → Moi, Soeur ; Oncle+Tante → Cousin ; Moi+Conjoint → Fils
  const arbre = modele([...p('GP', ['FAMS', 'F1']), ...p('GM', ['FAMS', 'F1']), ...p('Pere', ['FAMC', 'F1'], ['FAMS', 'F2']), ...p('Mere', ['FAMS', 'F2']),
    ...p('Oncle', ['FAMC', 'F1'], ['FAMS', 'F3']), ...p('Tante', ['FAMS', 'F3']), ...p('Moi', ['FAMC', 'F2'], ['FAMS', 'F4']), ...p('Soeur', ['FAMC', 'F2']),
    ...p('Cousin', ['FAMC', 'F3']), ...p('Conjoint', ['FAMS', 'F4']), ...p('Fils', ['FAMC', 'F4']),
    '0 @F1@ FAM', '1 HUSB @GP@', '1 WIFE @GM@', '1 CHIL @Pere@', '1 CHIL @Oncle@', '0 @F2@ FAM', '1 HUSB @Pere@', '1 WIFE @Mere@', '1 CHIL @Moi@', '1 CHIL @Soeur@',
    '0 @F3@ FAM', '1 HUSB @Oncle@', '1 WIFE @Tante@', '1 CHIL @Cousin@', '0 @F4@ FAM', '1 HUSB @Moi@', '1 WIFE @Conjoint@', '1 CHIL @Fils@'].join('\n'));
  const tout = { profondeurAscendante: 99, profondeurDescendante: 99, collateraux: 'tous', conjointsCollateraux: 'oui' };
  const caches = r => [...horsPortee(arbre, '@Moi@', { ...tout, ...r })].map(id => id.slice(1, -1)).sort();
  assert.deepStrictEqual(caches({}), []);
  assert.deepStrictEqual(caches({ profondeurAscendante: 1 }), ['GM', 'GP'], 'comme en production : les oncles restent');
  assert.deepStrictEqual(caches({ profondeurDescendante: 0 }), ['Fils']);
  assert.deepStrictEqual(caches({ collateraux: 'aucun' }), ['Cousin', 'Oncle', 'Soeur', 'Tante']);
  assert.deepStrictEqual(caches({ collateraux: 'lignee', conjointsCollateraux: 'non' }), ['Cousin', 'Tante']);
  console.log('  portée des paramètres de la v2 — OK');
})().catch(e => { console.error(e); process.exit(1); });
