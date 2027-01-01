const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v4/media-classement.js'),'utf8'),ctx);
const C=ctx.window.V4mediaClassement;
const ids=['@I1@','@I2@','@I3@'],noms=['A','B','C'];
const base=[{id:'people',parent:'root'},{id:'note-1',parent:'person-@I1@:mariage',name:'Dossier manuel',note:1}];
const files=[
 {id:'o1',folder:'type-mariage',categorie:'mariage',people:[0,1],kind:'file',format:'JPG'},
 {id:'o2',folder:'person-@I2@:photo',categorie:'autre',people:[0],kind:'file',format:'PNG'},
 {id:'o3',folder:'note-1',categorie:'naissance',people:[],kind:'file',format:'PDF'},
 {id:'o4',folder:'unclassified',categorie:'autre',people:[99]},
 {id:'o5',folder:'trash',categorie:'deces',people:[2]},
 {id:'o6',folder:'person-@I2@:deces',categorie:'deces',name:'Piste : décès probable',format:'JPG'},
 {id:'o7',folder:'person-@I1@:mariage',categorie:'mariage',name:'Mariage',lien:'https://example.invalid/acte',format:'Lien'},
 {id:'o8',folder:'research',name:'Mariage : détail',categorie:'memo',kind:'note',format:'Texte'},
 {id:'o9',folder:'research',name:'Mariage : hypothèse',categorie:'memo',kind:'note',format:'Texte'},
 {id:'o10',folder:'unclassified',name:'Scan',dossierOriginal:'Pistes décès',format:'JPG',categorie:'deces'},
 {id:'o11',folder:'unclassified',name:'Recto',categorie:'naissance',pieces:[{format:'JPG'},{format:'Lien',lien:'https://example.invalid/source'}]},
 {id:'o12',folder:'person-@I2@:divers',categorie:'photo',format:'JPG'},
 {id:'o13',folder:'person-@I2@:pistes-naissance',categorie:'naissance',format:'JPG'},
];
const avant=JSON.stringify({files,base}),d=C.construire(ids,noms,files,base);
for(const id of ids){
 const sous=d.filter(x=>x.parent==='person-'+id&&x.smart);
 assert.deepEqual(Array.from(sous,x=>x.name),['Images','Liens','Actes','Pistes','Notes','Divers']);
 assert.equal(new Set(sous.map(x=>x.id)).size,6);
}
assert.equal(d.find(x=>x.id==='note-1').parent,'person-@I1@:actes');
assert.equal(d.find(x=>x.id==='note-1').note,1);
assert.equal(C.canonique('person-@I2@:mariage'),'person-@I2@:actes');
assert.equal(C.canonique('person-@I2@:pistes-deces'),'person-@I2@:pistes');
assert.equal(C.canonique('note-1'),'note-1');
assert.equal(C.canonique('type-mariage'),'type-mariage');
const attendus=['actes','images','actes','divers','actes','pistes','liens','notes','pistes','pistes','actes','divers','pistes'];
files.forEach((f,i)=>assert.equal(C.typePour(f,i===11?'@I2@':'@I1@',d),attendus[i],f.id));
assert.equal(C.typePour(files[0],'@I2@',d),'actes','fichier partagé classé une seule fois chez chacun');
assert.equal(C.typePour(files[11],'@I1@',d),'images','rangement explicite réservé au propriétaire');
assert.equal(C.categoriePersonne({kind:'file',format:'Texte',categorie:'naissance',name:'Acte transcrit'}),'actes');
assert.equal(C.type(files[0]),'mariage','classification générale inchangée');
assert.equal(JSON.stringify({files,base}),avant,'aucune modification des fichiers/dossiers réels');
assert.equal(JSON.stringify(C.construire(ids,noms,files,d)),JSON.stringify(d),'projection idempotente');
console.log('  V4 : six catégories personnelles, aliases, priorités et projection non destructive OK');
