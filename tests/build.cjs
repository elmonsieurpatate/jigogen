// Site sans transpilation. Préparer une copie publiable sans données privées.
const fs = require('node:fs');
const path = require('node:path');
const sortie = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'jigogen-'));
for (const nom of ['.htaccess', 'api', 'css', 'db', 'img', 'js', 'v2', 'vendor',
  'dot.html', 'dot.js', 'favicon.ico', 'index.html', 'installer.html', 'theme.js']) {
  fs.cpSync(nom, path.join(sortie, nom), { recursive: true });
}
console.log('Site assemblé dans', sortie);
