#!/usr/bin/env node
'use strict';
// Rattacher l'arbre d'un proche au sien. Données inventées.
const assert = require('assert');
const G = require('../gedcom.js');

const MIEN = `0 HEAD
0 @I1@ INDI
1 NAME Paul /Durand/
1 SEX M
1 FAMS @F1@
0 @I2@ INDI
1 NAME Lea //
1 SEX F
1 BIRT
2 DATE 1980
1 FAMS @F1@
0 @I3@ INDI
1 NAME Tom /Durand/
1 SEX M
1 BIRT
2 DATE 2010
1 FAMC @F1@
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
1 CHIL @I3@
0 TRLR`;
// l'arbre de la mère de Lea, avec les mêmes identifiants que le mien
const SIEN = `0 HEAD
0 @I1@ INDI
1 NAME Anne /Petit/
1 SEX F
1 FAMS @F1@
0 @I2@ INDI
1 NAME Marc /Martin/
1 SEX M
1 FAMS @F1@
0 @I3@ INDI
1 NAME Lea /Martin/
1 SEX F
1 BIRT
2 DATE 3 MAY 1980
2 PLAC Brest
1 FAMC @F1@
1 FAMS @F2@
1 SOUR @S1@
2 QUAY 3
0 @I4@ INDI
1 NAME Tom /Durand/
1 SEX M
1 BIRT
2 DATE 2011
2 PLAC Vannes
1 FAMC @F2@
0 @F1@ FAM
1 HUSB @I2@
1 WIFE @I1@
1 CHIL @I3@
0 @F2@ FAM
1 WIFE @I3@
1 CHIL @I4@
0 @S1@ SOUR
1 TITL Acte de naissance
0 TRLR`;

(async () => {
  const R = await import('../js/rattacher.js');
  const mien = G.parseGEDCOM(MIEN);
  const autre = G.parseGEDCOM(R.renommer(SIEN, 'X1_'));
  const bilan = R.fusionner(mien, autre, '@I2@', '@X1_I3@');
  const p = id => mien.individuals.get(id);
  let n = 0;
  const test = (nom, fn) => { fn(); n++; console.log(`  ✓ ${nom}`); };

  test('seuls ses parents sont ajoutés', () => {
    assert.deepStrictEqual(bilan.ajoutes, ['Anne Petit', 'Marc Martin']);
    assert.strictEqual(mien.individuals.size, 5);
    assert.deepStrictEqual(bilan.conflits, []);
  });
  test('ma femme a maintenant ses parents', () => {
    assert.strictEqual(p('@I2@').famc.length, 1);
    const f = mien.families.get(p('@I2@').famc[0]);
    assert.deepStrictEqual([p(f.husb).name, p(f.wife).name], ['Marc Martin', 'Anne Petit']);
    assert.deepStrictEqual(f.chil, ['@I2@']);
  });
  test('les vides sont complétés, le déjà saisi est gardé', () => {
    assert.strictEqual(p('@I2@').surn, 'Martin');
    assert.strictEqual(p('@I2@').birth.date, '1980');
    assert.strictEqual(p('@I2@').birth.plac, 'Brest');
    assert.strictEqual(p('@I3@').birth.date, '2010');
  });
  test('notre fils n’est pas en double, ni sa famille', () => {
    assert.strictEqual(mien.families.size, 2);
    assert.deepStrictEqual(mien.families.get('@F1@').chil, ['@I3@']);
    assert.strictEqual(p('@I3@').famc.length, 1);
  });
  test('le résultat se réécrit et se relit', () => {
    mien.otherLines.push(...autre.otherLines);
    const texte = G.serializeGEDCOM(mien.individuals, mien.families, mien.otherLines, mien.media);
    const relu = G.parseGEDCOM(texte);
    assert.strictEqual(relu.individuals.size, 5);
    assert.ok(texte.includes('1 SOUR @X1_S1@') && texte.includes('0 @X1_S1@ SOUR'));
  });
  console.log(`  ${n} passed, 0 failed`);
})().catch(e => { console.error('  ✗', e.message); process.exit(1); });
