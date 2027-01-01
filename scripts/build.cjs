/* Construction reproductible de l'application PHP/JS statique.
   Seuls les fichiers suivis et destinés à l'application sont assemblés. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const output = path.join(root, '.build', 'jigogen');
const folders = new Set(['api','components','css','db','img','js','v2','v3','v4','vendor']);
const top = new Set(['.htaccess','index.html','legacy.html','installer.html','dot.html','dot.js','theme.js','favicon.ico']);
const files = execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8'}).split('\0').filter(f=>top.has(f)||folders.has(f.split('/')[0]));
const wanted = new Set(files);
const local = (file,url) => {
  if(!url||url.startsWith('#')||/^(?:[a-z]+:|\/\/|data:)/i.test(url))return;
  const cleaned=url.split(/[?#]/)[0];
  if(!cleaned)return;
  const relative=new URL(cleaned,'https://build.invalid/'+file).pathname.slice(1);
  if(!wanted.has(relative))throw new Error(`${file} : ressource absente ${url}`);
};
for(const file of files){
  const filename=path.join(root,file);
  if(!fs.existsSync(filename)||!fs.lstatSync(filename).isFile())throw new Error('Fichier absent ou lien inattendu : '+file);
  if(file.startsWith('vendor/')||file.startsWith('v2/')||file.startsWith('v3/'))continue;
  const data=fs.readFileSync(filename,'utf8');
  if(file.endsWith('.html'))for(const m of data.matchAll(/<(?:script|link|img)\b[^>]*?(?:src|href)=["']([^"']+)["']/gi))local(file,m[1]);
  if(file.endsWith('.css'))for(const m of data.matchAll(/@import\s+(?:url\()?["']([^"']+)["']/gi))local(file,m[1]);
  if(file.endsWith('.js'))for(const m of data.matchAll(/(?:\bfrom\s+|\bimport\s*)["'](\.\.?\/[^"']+)["']/g))local(file,m[1]);
}
fs.rmSync(output,{recursive:true,force:true});
fs.mkdirSync(output,{recursive:true});
const manifest={};
for(const file of files){
  const content=fs.readFileSync(path.join(root,file));
  const destination=path.join(output,file);
  fs.mkdirSync(path.dirname(destination),{recursive:true});
  fs.writeFileSync(destination,content);
  manifest[file]=crypto.createHash('sha256').update(content).digest('hex');
}
fs.writeFileSync(path.join(root,'.build','manifest.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`Build JigoGen : ${files.length} fichiers assemblés, dépendances locales vérifiées.`);
