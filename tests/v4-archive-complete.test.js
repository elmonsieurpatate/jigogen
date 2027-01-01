const assert=require('node:assert/strict');
(async()=>{
  const {importerArchiveComplete}=await import('../js/archive-complete.js');
  const {lierCompteEcriture}=await import('../js/serveur.js');
  lierCompteEcriture(7);
  const portions=[],finaux=[],progression=[];
  let echec=true,finPerdue=true;
  const fetchAvant=globalThis.fetch;
  globalThis.fetch=async (url,options)=>{
    const u=new URL(url);
    assert(u.pathname.endsWith('/api/archive-arbre-complete.php'));assert.equal(options.headers['X-Genea-User'],'7');
    if(u.searchParams.has('partie')){
      portions.push({partie:u.searchParams.get('partie'),upload:u.searchParams.get('upload'),taille:options.body.size});
      if(echec){echec=false;throw new TypeError('réseau');}
      return Response.json({suivant:Number(u.searchParams.get('partie'))+1});
    }
    const b=JSON.parse(options.body);finaux.push(b);
    if(finPerdue){finPerdue=false;throw new TypeError('réponse perdue');}
    return Response.json({espace:{id:123,nom:'Arbre fictif'},bilan:{}},{status:201});
  };
  try{
    const archive=new Blob(['x'.repeat(2*1024*1024)]);
    const r=await importerArchiveComplete(archive,' Arbre fictif ',n=>progression.push(n));
    assert.equal(r.espace.id,123);
    assert.deepEqual(portions.map(x=>x.partie),['0','0','1']);
    assert.equal(new Set(portions.map(x=>x.upload)).size,1);assert.equal(finaux.length,2);
    assert.deepEqual(finaux[0],finaux[1]);
    assert.equal(finaux[0].upload,portions[0].upload);assert.equal(finaux[0].name,'Arbre fictif');
    assert.equal(progresssionFin(progression),100);
  }finally{globalThis.fetch=fetchAvant;lierCompteEcriture(null);}
  console.log('  Archive JigoGen : envoi en morceaux, reprise de morceau et reçu final idempotents — OK');
})().catch(e=>{console.error(e);process.exit(1);});
function progresssionFin(l){return l.at(-1);}
