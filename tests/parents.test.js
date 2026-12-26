#!/usr/bin/env node
'use strict';
// Choix du père et de la mère. Données inventées.
const assert = require('assert');

const indi = (id, fams = [], famc = []) => [id, { id, fams, famc }];
const fam = (id, husb, wife, chil) => [id, { id, husb, wife, chil, marriages: [], div: false }];

(async () => {
  const P = await import('../js/parents.js');
  let n = 0;
  const nouvelId = () => `N${++n}`;
  const arbre = () => ({
    individuals: new Map([indi('paul', ['F1']), indi('ex', ['F1']), indi('nouvelle', ['F2']), indi('a', [], ['F1']), indi('b', []), indi('c', [], ['F3']), indi('d', [], ['F3'])]),
    families: new Map([fam('F1', 'paul', 'ex', ['a']), fam('F2', 'paul', 'nouvelle', []), fam('F3', null, null, ['c', 'd'])]),
  });
  let total = 0;
  const test = (nom, fn) => { fn(); total++; console.log(`  ✓ ${nom}`); };

  test('un nouvel enfant va dans le couple choisi', () => {
    const d = arbre();
    P.definirParents(d, 'b', 'paul', 'nouvelle', nouvelId);
    assert.deepStrictEqual(d.families.get('F2').chil, ['b']);
    assert.deepStrictEqual(d.families.get('F1').chil, ['a']);
  });
  test('mère inconnue : une famille à part', () => {
    const d = arbre();
    P.definirParents(d, 'b', 'paul', '', nouvelId);
    const f = d.families.get(d.individuals.get('b').famc[0]);
    assert.strictEqual(f.husb, 'paul');
    assert.strictEqual(f.wife, null);
    assert.ok(d.individuals.get('paul').fams.includes(f.id));
  });
  test('corriger la mère déplace l’enfant, et la famille vide s’efface', () => {
    const d = arbre();
    P.definirParents(d, 'a', 'paul', '', nouvelId);
    const seul = d.individuals.get('a').famc[0];
    P.definirParents(d, 'a', 'paul', 'nouvelle', nouvelId);
    assert.deepStrictEqual(d.individuals.get('a').famc, ['F2']);
    assert.ok(!d.families.has(seul) && !d.individuals.get('paul').fams.includes(seul));
    assert.ok(d.families.has('F1'), 'le premier couple reste');
  });
  test('des frères sans parents les reçoivent ensemble', () => {
    const d = arbre();
    P.definirParents(d, 'c', 'b', '', nouvelId);
    assert.strictEqual(d.families.get('F3').husb, 'b');
    assert.deepStrictEqual(d.families.get('F3').chil, ['c', 'd']);
  });
  test('rien ne change si le couple est le même', () => {
    const d = arbre(), avant = JSON.stringify([...d.families]);
    P.definirParents(d, 'a', 'paul', 'ex', nouvelId);
    assert.strictEqual(JSON.stringify([...d.families]), avant);
  });
  console.log(`  ${total} passed, 0 failed`);
})().catch(e => { console.error('  ✗', e.message); process.exit(1); });
