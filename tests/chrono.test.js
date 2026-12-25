#!/usr/bin/env node
'use strict';
// Vue chronologique. Données inventées.
const assert = require('assert');

(async () => {
  const C = await import('../js/chrono.js');
  const taille = { largeur: 104, hauteur: 44 };
  const gens = [
    { id: 'a', x: 0, annee: 1900 }, { id: 'b', x: 104, annee: 1910 },
    { id: 'oncle', x: 0, annee: 1945 }, { id: 'petit', x: 10, annee: 1946 },
  ];
  const { pos, annee0 } = C.placerChronologie(gens, [{ id: 'f', parents: ['a', 'b'], enfants: ['oncle'] }], taille);
  assert.strictEqual(annee0, 1900);
  assert.strictEqual(pos.get('oncle').y, 45 * C.PX_PAR_AN);
  assert.ok(Math.abs(pos.get('petit').x - pos.get('oncle').x) >= 104, 'les cartes ne se chevauchent pas');
  assert.ok(pos.get('f').y > pos.get('b').y && pos.get('f').y < pos.get('oncle').y);
  // ces positions faisaient tourner le placement sans fin (arrondi)
  for (const x of [25.703097233082545, 973.8790693681227]) {
    C.placerChronologie([{ id: 'a', x, annee: 1900 }, { id: 'b', x, annee: 1900 }], [], taille);
  }
  console.log('  ✓ hauteur selon l’année, sans chevauchement\n  1 passed, 0 failed');
})().catch(e => { console.error('  ✗', e.message); process.exit(1); });
