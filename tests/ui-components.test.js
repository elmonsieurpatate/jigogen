const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'..');
function sources(folder) {
  return fs.readdirSync(folder,{withFileTypes:true}).flatMap(f=>{
    const p=path.join(folder,f.name);
    return f.isDirectory()?sources(p):/\.(?:js|html)$/.test(f.name)?[p]:[];
  });
}
(async()=>{
  const { UI } = await import('../components/ui/index.js');
  assert.match(UI.action('Éditer <X>','pencil','data-test',true), /class="ui-button jg-primary"/);
  assert.match(UI.action('Éditer <X>','pencil','data-test',true), /Éditer &lt;X&gt;/);
  assert.match(UI.textField('nom','Nom','a"b'), /value="a&quot;b"/);
  assert.match(UI.selectField('etat','Statut',[['a','A'],['b','B']],'b','disabled'), /name="etat" disabled/);
  assert.match(UI.selectField('etat','Statut',[['a','A'],['b','B']],'b'), /value="b" selected/);
  assert.match(UI.button('title="texte class=x" class="jg-button"','Ok'), /title="texte class=x" class="ui-button jg-button"/);
  const props={};UI.geometry.cadre({style:{setProperty:(name,val)=>{props[name]=val;}}},3,4,100,200);
  assert.deepEqual(props,{'--ui-x':'3px','--ui-y':'4px','--ui-width':'100px','--ui-height':'200px'});
  const files=[...sources(path.join(root,'v4')),...sources(path.join(root,'js')),...['dot.js','dot.html','index.html','installer.html','legacy.html'].map(f=>path.join(root,f))];
  for(const file of files){
    const src=fs.readFileSync(file,'utf8');
    assert.doesNotMatch(src, /\bstyle\s*=\s*["'`]|<style\b|\.style\s*\.|\.style\s*=/, `CSS en ligne dans ${path.relative(root,file)}`);
    const sansCommentaires=src.replace(/\/\*[\s\S]*?\*\//g,'');
    assert.doesNotMatch(sansCommentaires, /<(?:button|input|select|textarea|label|form)(?:\s|>)/, `Composant recodé dans ${path.relative(root,file)}`);
    assert.doesNotMatch(sansCommentaires, /createElement\(\s*['"](?:button|input|select|textarea|label|form)['"]/, `Élément DOM recodé dans ${path.relative(root,file)}`);
  }
  console.log(`  Système UI : composants partagés, aucune déclaration CSS en ligne dans ${files.length} fichiers actifs.`);
})().catch(e=>{console.error(e);process.exitCode=1;});
