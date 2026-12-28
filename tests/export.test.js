#!/usr/bin/env node
'use strict';
/** L'export de l'arbre : tracés SVG relus, et un PDF bien formé. */
const assert = require('assert');
const path = require('path');

globalThis.document = { createElement: () => ({ getContext: () => ({ measureText: t => ({ width: t.length * 60 }) }) }) };
const v2 = f => import(path.join(__dirname, '..', 'js', f));

(async () => {
  const { segments } = await v2('export/trace.js');
  assert.deepStrictEqual(segments('M1 2l6 6-6 6z'), [['M', 1, 2], ['L', 7, 8], ['L', 1, 14], ['Z']]);
  assert.deepStrictEqual(segments('M0,0V5H3'), [['M', 0, 0], ['L', 0, 5], ['L', 3, 5]]);
  assert.strictEqual(segments('M0 0Q3 3 6 0')[1][0], 'C');
  assert.throws(() => segments('M0 0A1 1 0 0 1 2 2'));

  const { versPDF } = await v2('export/pdf.js');
  const formes = [{ genre: 'texte', x: 10, y: 10, texte: 'Zoé (née Œuf)', taille: 10, ancre: 'middle', largeur: 60, fond: [0, 0, 0] },
    { genre: 'chemin', d: [['M', 0, 0], ['L', 100, 50]], tirets: [], epaisseur: 1, fond: null, trait: [1, 2, 3] }];
  const lire = async (cadre, format) => Buffer.from(await versPDF({ formes, cadre }, format).arrayBuffer()).toString('latin1');
  const pdf = await lire({ x: 0, y: 0, l: 3000, h: 1500 }, 'A3');
  assert.ok(pdf.startsWith('%PDF-1.4') && pdf.endsWith('%%EOF'));
  assert.ok(pdf.includes('(Zo\xE9 \\(n\xE9e \x8Cuf\\)) Tj'), 'accents et parenthèses');
  assert.ok(/\/Count 1 /.test(pdf));
  // chaque position de la table pointe bien sur son objet
  const table = Number(/startxref\n(\d+)/.exec(pdf)[1]);
  [...pdf.slice(table).matchAll(/^(\d{10}) 00000 n /gm)].forEach((m, i) => assert.ok(pdf.startsWith(`${i + 1} 0 obj`, Number(m[1])), `objet ${i + 1}`));
  assert.ok(/\/Count 8 /.test(await lire({ x: 0, y: 0, l: 3000, h: 1100 }, 'affiche')), 'affiche en 4 × 2 pages');
  await assert.rejects(async () => lire({ x: 0, y: 0, l: 90000, h: 90000 }, 'affiche'), /100 pages/);
  console.log('  export de l’arbre — OK');
})().catch(e => { console.error(e); process.exit(1); });
