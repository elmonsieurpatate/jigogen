const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../v4/styles'),vus=new Map();
for(const f of fs.readdirSync(root)){
  let css=fs.readFileSync(path.join(root,f),'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  css=css.replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g,'').replace(/@(font-face|keyframes[^{]*)\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g,'');
  for(const [,sel] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)){
    const s=sel.trim();assert.ok(!vus.has(s),`Règle V4 répétée : ${s} dans ${vus.get(s)} et ${f}`);vus.set(s,f);
  }
}
console.log('  V4 : aucun sélecteur strictement identique hors media queries');
