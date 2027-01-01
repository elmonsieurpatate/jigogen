// Le socle : un élément d'interface = une seule règle.
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const CSS = path.join(__dirname, '..', 'css');

// Un sélecteur n'est défini qu'une fois (hors requêtes @media).
const vus = new Map();
for (const nom of [...fs.readdirSync(CSS),'../components/ui/legacy.css','../components/ui/controls.css']) {
  if (nom === 'assistant.css') continue;              // la page de l'assistant, à part
  const f = path.join(CSS, nom);
  let css = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  css = css.replace(/@import[^;]+;/g,'').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').replace(/@(font-face|keyframes[^{]*)\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  for (const [, selecteur] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)) {
    const s = selecteur.trim();
    assert.ok(!vus.has(s), `« ${s} » défini dans ${vus.get(s)} et ${path.basename(f)}`);
    vus.set(s, path.basename(f));
  }
}
console.log('  socle : aucune règle en double — OK');
