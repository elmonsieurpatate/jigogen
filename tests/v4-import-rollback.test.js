const assert=require('node:assert/strict');
(async()=>{
  const {enregistrerAvecMedias}=await import('../js/ecrans/fichiers.js');
  const media=[{chemin:'media/import-a.jpg'},{chemin:'media/import-b.jpg'},{chemin:'media/import-unused.jpg'}];
  const gedcom='0 HEAD\n0 @O1@ OBJE\n1 FILE media/import-a.jpg\n0 @O2@ OBJE\n1 FILE media/import-b.jpg\n0 TRLR\n';
  const requete={user:1,version:7,gedcom,mode:'remplacer'};
  const progression=()=>{};
  let dispo=new Set(['media/import-a.jpg']),suppr=[];
  const lireApi=async path=>path==='media.php?liste'?{chemins:[...dispo]}:{user:1,version:7,gedcom:'0 HEAD\n0 TRLR\n'};
  const envoyerApi=async (path,body)=>{
    if(path==='media.php'){suppr.push(body.supprimer);dispo.delete(body.supprimer);return {};}
    throw new Error('Le GEDCOM ne doit pas être envoyé');
  };
  await assert.rejects(enregistrerAvecMedias(media,requete,{lireApi,envoyerApi,progression,depot:async (c,_,recu)=>{
    assert.deepEqual(c.map(m=>m.chemin),['media/import-a.jpg','media/import-b.jpg']);
    dispo.add('media/import-b.jpg');recu('media/import-b.jpg');return 1;
  }}),/nettoyées/);
  assert.deepEqual(suppr,['media/import-b.jpg']);assert(dispo.has('media/import-a.jpg'));assert(!dispo.has('media/import-b.jpg'));

  dispo=new Set();suppr=[];
  await assert.rejects(enregistrerAvecMedias(media,requete,{lireApi,progression,depot:async (c,_,recu)=>{
    dispo.add(c[0].chemin);recu(c[0].chemin);
    // réponse perdue mais le deuxième dépôt est arrivé : inventaire différentiel.
    dispo.add(c[1].chemin);return 1;
  },envoyerApi}),/nettoyées/);
  assert.deepEqual(new Set(suppr),new Set(['media/import-a.jpg','media/import-b.jpg']));

  dispo=new Set();suppr=[];
  const committed={user:1,version:8,gedcom};
  const r=await enregistrerAvecMedias(media,requete,{progression,depot:async (c,_,recu)=>{for(const m of c){dispo.add(m.chemin);recu(m.chemin);}return 0;},lireApi:async p=>p.startsWith('media')?{chemins:[...dispo]}:committed,envoyerApi:async path=>{if(path==='tree.php')throw new TypeError('Réponse perdue');throw new Error('Aucun nettoyage après enregistrement confirmé');}});
  assert.equal(r.version,8);assert.equal(dispo.size,2);

  dispo=new Set();suppr=[];
  await assert.rejects(enregistrerAvecMedias(media,requete,{lireApi,progression,depot:async(c,_,recu)=>{for(const m of c){dispo.add(m.chemin);recu(m.chemin);}return 0;},envoyerApi:async(path,body)=>{if(path==='tree.php')throw new Error('Conflit de version');suppr.push(body.supprimer);dispo.delete(body.supprimer);return {};}}),/Conflit de version.*nettoyées/);
  assert.equal(dispo.size,0);assert.equal(suppr.length,2);
  console.log('  Import GEDCOM : rollback des nouveaux médias, chemins existants préservés, réponse perdue relue — OK');
})().catch(e=>{console.error(e);process.exit(1);});
