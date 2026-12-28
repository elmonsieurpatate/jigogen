#!/usr/bin/env node
'use strict';
// L'API de l'assistant est en PHP : on lance ses tests, puis on vérifie que
// l'application relit sans perte ce que PHP a écrit.
const assert = require('assert');
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

if (spawnSync('php', ['-v']).status !== 0) {
  console.log('dot: PHP absent, tests ignorés');
  process.exit(0);
}
const sortie = path.join(os.tmpdir(), `dot-${process.pid}.ged`);
process.stdout.write(execFileSync('php', [path.join(__dirname, 'dot.php'), sortie]));
(async () => {
  const { verifier } = await import('../js/gedcom.js');
  const { modele } = await import('../js/modele.js');
  const texte = fs.readFileSync(sortie, 'utf8');
  fs.unlinkSync(sortie);
  verifier(texte);
  const personnes = [...modele(texte).personnes.values()];
  assert.strictEqual(personnes.length, 2);
  assert.strictEqual(personnes[1].nomNaissance, 'Test');
  for (const ligne of ['3 TEXT Texte', '2 QUAY 2', '1 _PERSO gardé']) assert.ok(texte.includes(ligne), ligne);
  console.log('  ✓ l’application relit ce que l’assistant écrit');
})().catch(e => { console.error(e); process.exit(1); });
