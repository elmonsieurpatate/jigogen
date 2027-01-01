const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
(async()=>{
  const {modele}=await import('../js/modele.js');
  const {lire}=await import('../js/gedcom.js');
  const {cataloguer}=await import('../js/documents.js');
  const {enregistrements,fiches,mediatheque}=await import('../v4/modele-v4.js');
  const gedcom=['0 HEAD','0 @I1@ INDI','1 NAME Louis /Goaper/','1 NAME Louis /Goapper/','1 SEX U',
    '1 BIRT','2 DATE 19 AUG 1866','2 PLAC Scaër','2 SOUR @S1@','3 PAGE Image 5/21','3 _URL https://archives.example.invalid/vue5',
    '3 DATA','4 TEXT Transcription citation','1 DEAT N','0 @S1@ SOUR','1 TITL Registre','1 _URL https://archives.example.invalid/acte',
    '1 TEXT Transcription registre','1 OBJE @O1@','0 @O1@ OBJE','1 _DOSSIER Pistes naissance','1 FILE media/a.jpg','2 TITL Recto','1 FILE media/b.jpg','2 TITL Verso','0 TRLR'].join('\n');
  const syntaxe=lire(gedcom),arbre=modele(gedcom,syntaxe),records=enregistrements(gedcom,syntaxe);
  const etat={gedcom,arbre,presents:new Set(['media/a.jpg'])};
  const fiche=fiches(etat,[...arbre.personnes.values()],records)[0];
  assert.equal(fiche.id,'@I1@');
  assert.equal(fiche.alias,'');
  assert.match(fiche.variants,/Goapper/);
  assert.equal(fiche.sex,'Autre');
  assert(!fiche.events.some(e=>e.type==='Décès'));
  assert.notEqual(fiche.life,'Décédé(e)');
  assert.equal(fiche.sources[0].transcriptionSource,'Transcription registre');
  assert.equal(fiche.sources[0].transcriptionCitation,'Transcription citation');

  const [doc]=cataloguer(gedcom,arbre.communes,etat.presents,syntaxe);
  assert.deepEqual(doc.liens,['https://archives.example.invalid/acte','https://archives.example.invalid/vue5']);
  assert.deepEqual(doc.vues,['media/a.jpg']);
  assert.deepEqual(doc.manquants,['media/b.jpg']);
  assert.equal(doc.annee,1866);
  assert.equal(doc.anneeOrigine,'date');
  assert.equal(doc.commune,'Scaër');
  assert.equal(doc.type,'naissance');
  etat.documents=[doc];
  const [media]=mediatheque(etat,[],{},records,['@I1@']).fichiers;
  assert.equal(media.categorie,'naissance');
  assert.equal(media.dossierOriginal,'Pistes naissance');
  const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v4/media-classement.js'),'utf8'),ctx);
  assert.equal(ctx.window.V4mediaClassement.categoriePersonne(media),'pistes');
  const [range]=mediatheque(etat,[],{'o@O1@':{dossier:'p:@I1@:naissance'}},records,['@I1@']).fichiers;
  assert.equal(range.folder,'person-@I1@:naissance');
  assert.equal(media.id,'o@O1@');
  assert.equal(media.pieces.length,2);
  assert.equal(media.pieces[1].manquant,true);
  assert.equal(media.pieces[1].src,'');
  const all=cataloguer(gedcom,[],new Set(['media/a.jpg','media/b.jpg']),syntaxe)[0];
  assert.deepEqual(all.vues,['media/a.jpg','media/b.jpg']);
  console.log('  V4 : 20 contrôles noms multiples, provenance, métadonnées et pièces OK');
})().catch(err=>{console.error(err);process.exitCode=1;});
