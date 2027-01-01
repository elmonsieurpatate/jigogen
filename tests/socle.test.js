// Le socle : un élément d'interface = une seule règle.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const CSS = path.join(__dirname, '..', 'css');

// Un sélecteur n'est défini qu'une fois (hors requêtes @media).
const vus = new Map();
for (const nom of fs.readdirSync(CSS)) {
  if (nom === 'assistant.css') continue;              // la page de l'assistant, à part
  const f = path.join(CSS, nom);
  let css = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  css = css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@(font-face|keyframes[^{]*)\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  for (const [, selecteur] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    const s = selecteur.trim();
    assert.ok(!vus.has(s), `« ${s} » défini dans ${vus.get(s)} et ${path.basename(f)}`);
    vus.set(s, path.basename(f));
  }
}
console.log('  socle : aucune règle en double — OK');

// Les écrans passent par le thème et la bibliothèque de composants.
const racine = path.join(__dirname, '..');
const modules = fs.readdirSync(path.join(racine, 'js'), { recursive: true })
  .filter(n => n.endsWith('.js')).map(n => 'js/' + n.replaceAll('\\', '/'));
for (const fichier of [...modules, 'dot.js', 'theme.js', 'index.html', 'installer.html', 'dot.html']) {
  const contenu = fs.readFileSync(path.join(racine, fichier), 'utf8');
  assert.doesNotMatch(contenu, /<style\b|\bstyle\s*=|\.style\./i, fichier);
  if (!fichier.startsWith('js/components/ui/')) {
    assert.doesNotMatch(contenu, /<(?:button|input|select|textarea|form)\b/i, fichier);
  }
}
console.log('  socle : thème et contrôles partagés — OK');
