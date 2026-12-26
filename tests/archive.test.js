#!/usr/bin/env node
'use strict';
// Import et export en .zip. Données inventées.
const assert = require('assert');

(async () => {
  const A = await import('../js/archive.js');
  const Z = await import('../js/zip.js');
  const decoder = b => new TextDecoder().decode(b);
  let total = 0;
  const test = async (nom, fn) => { await fn(); total++; console.log(`  ✓ ${nom}`); };

  const ged = '0 HEAD\r\n0 @O1@ OBJE\r\n1 FILE media/a.jpg\r\n0 @O2@ OBJE\r\n1 FILE C:\\Photos\\Été 1.JPG\r\n0 @O3@ OBJE\r\n1 FILE https://exemple.fr/x.jpg\r\n0 TRLR\r\n';

  await test('un chemin valable est gardé, un autre récrit, un lien web ignoré', () => {
    const r = A.relier(ged, ['media/a.jpg', 'Été 1.JPG', 'x.jpg']);
    assert.deepStrictEqual([...r.liens.values()], ['media/a.jpg', 'Été 1.JPG']);
    const neuf = [...r.liens.keys()][1];
    assert.match(neuf, /^media\/import-[a-z0-9]+-1\.jpg$/);
    assert.ok(r.texte.includes(`1 FILE ${neuf}\r\n`) && r.texte.includes('1 FILE https://exemple.fr/x.jpg'));
  });

  await test('un zip dans un dossier rend le GEDCOM et ses photos', async () => {
    const zip = await Z.makeZip([
      { name: 'arbre/arbre.ged', data: ged }, { name: 'arbre/media/a.jpg', data: new Uint8Array([1, 2, 3]) },
      { name: '__MACOSX/arbre/._arbre.ged', data: 'x' },
    ]);
    const r = await A.ouvrirFichier(zip, decoder);
    assert.strictEqual(r.nom, 'arbre.ged');
    assert.deepStrictEqual(r.medias.map(m => m.chemin), ['media/a.jpg']);
    assert.strictEqual((await r.medias[0].blob()).size, 3);
  });

  await test('un .ged seul passe tel quel', async () => {
    const f = new Blob([ged]);
    f.name = 'x.ged';
    assert.deepStrictEqual((await A.ouvrirFichier(f, decoder)).medias, []);
  });

  await test('un zip sans GEDCOM est refusé', async () => {
    await assert.rejects(async () => A.ouvrirFichier(await Z.makeZip([{ name: 'a.txt', data: 'a' }]), decoder), /aucun fichier/);
  });

  console.log(`archive: ${total} ok`);
})().catch(e => { console.error(e); process.exit(1); });

// La description d'un média (NOTE de l'OBJE) survit à l'aller-retour.
(() => {
  const G = require('../gedcom.js');
  const lire = t => G.parseGEDCOM(t);
  const r = lire('0 HEAD\n0 @I1@ INDI\n1 OBJE @O1@\n0 @O1@ OBJE\n1 FILE media/a.jpg\n2 FORM jpg\n1 NOTE Ligne 1\n2 CONT Ligne 2\n0 TRLR\n');
  assert.strictEqual(r.media.get('@O1@').note, 'Ligne 1\nLigne 2');
  const s = G.serializeGEDCOM(r.individuals, r.families, r.otherLines, r.media);
  assert.strictEqual(lire(s).media.get('@O1@').note, 'Ligne 1\nLigne 2');
  console.log('  ✓ la description d’un média est gardée');
})();
