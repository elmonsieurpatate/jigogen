const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'../v4/styles'),vus=new Map();
const fichiers=[...fs.readdirSync(root).map(f=>path.join(root,f)),path.join(root,'../../components/ui/theme.css'),path.join(root,'../../components/ui/controls.css')];
for(const file of fichiers){
  const f=path.basename(file);
  let css=fs.readFileSync(file,'utf8').replace(/\/\*[\s\S]*?\*\//g,'');
  css=css.replace(/@import[^;]+;/g,'').replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g,'').replace(/@(font-face|keyframes[^{]*)\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g,'');
  for(const [,sel] of css.matchAll(/([^{}]+)\{[^{}]*\}/g)){
    const s=sel.trim();assert.ok(!vus.has(s),`Règle V4 répétée : ${s} dans ${vus.get(s)} et ${f}`);vus.set(s,f);
  }
}
console.log('  V4 : aucun sélecteur strictement identique hors media queries');
