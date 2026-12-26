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
const G = require('../gedcom.js');
const r = G.parseGEDCOM(fs.readFileSync(sortie, 'utf8'));
fs.unlinkSync(sortie);
const t = G.serializeGEDCOM(r.individuals, r.families, r.otherLines, r.media);
assert.strictEqual(r.individuals.size, 2);
assert.strictEqual([...r.individuals.values()][1].maidenName, 'Test');
for (const ligne of ['3 TEXT Texte', '2 QUAY 2', '1 _PERSO gardé']) assert.ok(t.includes(ligne), ligne);
console.log('  ✓ l’application relit ce que l’assistant écrit');
