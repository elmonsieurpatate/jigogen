#!/usr/bin/env node
'use strict';
// Tri et filtres de la page Personnes. Données inventées.
const assert = require('assert');

const L = [
  { id: 1, nom: 'Durand', prenom: 'Zoé', naissance: 19800503, surete: 3, metier: null },
  { id: 2, nom: 'Durand', prenom: 'Abel', naissance: 19000000, surete: 0, metier: 'Sabotier' },
  { id: 3, nom: 'Émery', prenom: 'Luc', naissance: null, surete: 0, metier: 'Cultivateur' },
  { id: 4, nom: 'Durand', prenom: 'Bob', naissance: 19500000, surete: 0, metier: '' },
];

(async () => {
  const F = await import('../js/filtres.js');
  const ids = l => l.map(x => x.id);
  let n = 0;
  const test = (nom, fn) => { fn(); n++; console.log(`  ✓ ${nom}`); };

  test('plusieurs niveaux de tri, chacun dans son sens', () => {
    assert.deepStrictEqual(ids(F.trier(L, [{ champ: 'surete' }, { champ: 'naissance', desc: true }])), [4, 2, 3, 1]);
    assert.deepStrictEqual(ids(F.trier(L, [{ champ: 'nom' }, { champ: 'prenom' }])), [2, 4, 1, 3]);
    assert.deepStrictEqual(ids(F.trier(L, [{ champ: 'nom', desc: true }, { champ: 'prenom', desc: true }])), [3, 1, 4, 2]);
  });
  test('une valeur absente reste à la fin dans les deux sens', () => {
    assert.strictEqual(F.trier(L, [{ champ: 'naissance' }]).at(-1).id, 3);
    assert.strictEqual(F.trier(L, [{ champ: 'naissance', desc: true }]).at(-1).id, 3);
  });
  test('conditions cumulées, ou au choix', () => {
    const c = [{ champ: 'surete', op: 'max', v: '1' }, { champ: 'naissance', op: 'min', v: '1940' }];
    assert.deepStrictEqual(ids(F.filtrer(L, c)), [4]);
    assert.deepStrictEqual(ids(F.filtrer(L, c, true)), [1, 2, 3, 4]);
  });
  test('entre, vide, texte sans accents', () => {
    assert.deepStrictEqual(ids(F.filtrer(L, [{ champ: 'naissance', op: 'entre', v: '1960', v2: '1900' }])), [2, 4]);
    assert.deepStrictEqual(ids(F.filtrer(L, [{ champ: 'metier', op: 'vide' }])), [1, 4]);
    assert.deepStrictEqual(ids(F.filtrer(L, [{ champ: 'nom', op: 'debut', v: 'eme' }])), [3]);
    assert.deepStrictEqual(ids(F.filtrer(L, [{ champ: 'metier', op: 'sans', v: 'sabot' }])), [1, 3, 4]);
  });
  test('une condition pas encore remplie ne filtre rien', () => {
    assert.strictEqual(F.filtrer(L, [{ champ: 'nom', op: 'contient', v: '' }]).length, 4);
    assert.strictEqual(F.filtrer(L, [{ champ: 'naissance', op: 'entre', v: '1900', v2: '' }]).length, 4);
  });
  console.log(`  ${n} passed, 0 failed`);
})().catch(e => { console.error('  ✗', e.message); process.exit(1); });
