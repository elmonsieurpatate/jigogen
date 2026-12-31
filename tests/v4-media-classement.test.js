const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v4/media-classement.js'),'utf8'),ctx);
const C=ctx.window.V4mediaClassement;
const ids=['@I1@','@I2@','@I3@'],noms=['A','B','C'];
const base=[{id:'people',parent:'root'},{id:'note-1',parent:'person-@I1@',name:'Dossier manuel'}];
const files=[
 {id:'o1',folder:'type-mariage',categorie:'mariage',people:[0,1]},
 {id:'o2',folder:'person-@I2@:photo',categorie:'autre',people:[0]},
 {id:'o3',folder:'note-1',categorie:'naissance',people:[]},
 {id:'o4',folder:'unclassified',categorie:'autre',people:[99]},
 {id:'o5',folder:'trash',categorie:'deces',people:[2]},
];
const avant=JSON.stringify(files),d=C.construire(ids,noms,files,base);
for(const id of ['person-@I1@:mariage','person-@I2@:mariage','person-@I2@:photo','person-@I1@:autre','person-@I1@:naissance','note-1'])assert(d.some(x=>x.id===id),id);
assert(!d.some(x=>x.id==='person-@I3@:deces'));
assert.equal(C.typePour(files[1],'@I2@',d),'photo');
assert.equal(C.typePour(files[1],'@I1@',d),'autre');
assert.equal(JSON.stringify(files),avant);
assert.equal(JSON.stringify(C.construire(ids,noms,files,d)),JSON.stringify(d));
console.log('  V4 : classement automatique, document partagé, corbeille et dossiers manuels OK');
