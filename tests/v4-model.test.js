const assert=require('node:assert/strict');
(async()=>{
  const {modele}=await import('../js/modele.js');
  const {enregistrements,fiches,liensFamiliaux,mediatheque}=await import('../v4/modele-v4.js');
  const gedcom=['0 HEAD','0 @I1@ INDI','1 NAME Marie /Exemple/','1 SEX F','1 BIRT','2 DATE 1838','2 SOUR @S1@','3 PAGE 1','3 QUAY 3','1 DEAT','2 DATE 1891','2 SOUR @S1@','3 PAGE 22','3 QUAY 1','1 FAMS @F1@','1 FAMC @F2@','0 @I2@ INDI','1 NAME Jean /Exemple/','1 FAMS @F1@','0 @I3@ INDI','1 NAME Soeur /Exemple/','1 FAMC @F2@','0 @F1@ FAM','1 HUSB @I2@','1 WIFE @I1@','1 MARR','2 SOUR @S1@','3 PAGE 44','0 @F2@ FAM','1 CHIL @I1@','1 CHIL @I3@','0 @S1@ SOUR','1 TITL Registre','1 TEXT Transcription du registre','1 OBJE @O1@','0 @O1@ OBJE','1 FILE media/a.jpg','2 TITL Acte original','1 NOTE Description','0 TRLR'].join('\n');
  const etat={gedcom,arbre:modele(gedcom)},records=enregistrements(gedcom);
  const gens=[...etat.arbre.personnes.values()],ids=gens.map(p=>p.id),index=x=>x.filter(v=>ids.includes(v)).map(v=>ids.indexOf(v));
  const fiche=fiches(etat,gens,records)[0];
  assert.deepEqual(fiche.sources.map(s=>s.reference),['1','22','44']);
  assert.equal(new Set(fiche.sources.map(s=>s.id)).size,3);
  assert.deepEqual(fiche.events.map(e=>e.certainty),['Prouvée','Hypothèse','Référence indiquée']);
  assert.equal(fiche.sources[0].transcription,'Transcription du registre');
  assert.equal(fiche.events[0].sourceCitation,fiche.sources[0].id);
  assert(liensFamiliaux(etat,records,index).some(l=>l.type==='sibling'&&l.a===0&&l.b===2));
  const media=mediatheque(etat,[],{},records,ids).fichiers[0];
  assert.deepEqual(media.people,[0,1]);assert.deepEqual(media.directPeople,[]);
  console.log('  V4 : 8 assertions projection des sources, médias, filiation OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
