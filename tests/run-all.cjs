// Lance chaque fichier *.test.js dans son propre processus.
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

let echecs = 0;
for (const f of fs.readdirSync(__dirname).filter(n => n.endsWith('.test.js')).sort()) {
  try { execFileSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' }); } catch { echecs++; }
}
if (echecs) { console.log(`\n${echecs} fichier(s) de test en échec.`); process.exit(1); }
console.log('\nTous les tests passent.');
