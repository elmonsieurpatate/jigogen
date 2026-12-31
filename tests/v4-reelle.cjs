/** Recette navigateur + API PHP + MariaDB, appelée exclusivement par droits.php
 * sur son installation jetable. Aucun mock d'écriture ou de lecture. */
const assert = require('node:assert/strict');
const { lancer, contexte } = require('./navigateur.cjs');
const base=process.env.JIGO_TEST_URL;
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(base||''))throw new Error('Une installation de test locale est obligatoire.');
const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const failures=[];let total=0;
(async()=>{
 const browser=await lancer();
 try{
 for(const width of [390,1280]){
  const ctx=await contexte(browser,width),p=await ctx.newPage();p.setDefaultTimeout(12000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{d.accept().catch(()=>{});});
  await ctx.route('**/*',r=>r.request().url().startsWith(base)||r.request().url().startsWith('data:')?r.continue():r.abort());
  let nav=0; const go=async hash=>{await p.goto(base+'/?recette='+(++nav)+(hash?'#p='+hash:''));await p.locator('.jg-shell').waitFor();};
  const api=async(name,body)=>{const response=body===undefined?await ctx.request.get(base+'/api/'+name):await ctx.request.post(base+'/api/'+name,{headers:{'X-Requested-With':'genea'},data:body});assert(response.ok(),`${name} ${response.status()} ${await response.text()}`);return response.json();};
  const ged=async()=> (await api('tree.php')).gedcom;
  const click=async(sel,scope=p)=>scope.locator(sel).filter({visible:true}).first().click();
  const form=async(sel,fields)=>{const f=p.locator(sel);await f.waitFor();for(const [k,v] of Object.entries(fields)){const i=f.locator(`[name="${k}"]`);if(await i.evaluate(e=>e.tagName)==='SELECT')await i.selectOption(v);else await i.fill(v);}return f;};
  const save=async f=>{await f.locator('button[type=submit]').click();await f.waitFor({state:'detached'});};
  const check=async(name,fn)=>{try{await fn();console.log(`✓ ${width} ${name}`);total++;}catch(e){failures.push(`${width} ${name}: ${e.message}`);console.error(`✗ ${width} ${name}: ${e.message}`); console.error((await p.locator('body').innerText().catch(()=>'' )).slice(-1800));}};
  const prenom='Recette'+width,nom='TestFonctionnel'+width,modifie='Profession'+width,source='Registre'+width,folder='Dossier'+width,note='Note'+width,task='Tache'+width,track='Recherche'+width;
  let id='',sourceId='',noteId='',folderId='',taskId='';
  const fiche=async(tab='profile')=>go('persons&q='+encodeURIComponent(id)+'&t='+tab);
  await p.goto(base+'/');const login=p.locator('form[data-entree=login]');await login.locator('[name=email]').fill('admin@exemple.fr');await login.locator('[name=password]').fill('motdepasse123');await login.locator('button[type=submit]').click();await p.locator('.jg-shell').waitFor();
  await check('connexion réelle à la racine',async()=>{assert.equal((await api('me.php')).admin,true);assert.equal(new URL(p.url()).pathname,'/');});
  await check('créer une personne, persistance GEDCOM',async()=>{await go('persons');await click('[data-pf-new]');await save(await form('[data-pf-form]',{first:prenom,last:nom,sex:'Femme',birthDate:'1838-01-06',birthPlace:'Scaër'}));const s=await ged();id=s.match(new RegExp('0 (@I[^@]+@) INDI\\n1 NAME '+prenom+' /'+nom+'/'))?.[1];assert(id);await fiche();await p.locator('.pf-heading').getByText(prenom+' '+nom).waitFor();});
  await check('modifier identité, variante et métier, recharger',async()=>{assert(id);await fiche();await click('.pf-head-actions [data-pf-edit]');await save(await form('[data-pf-form]',{occupation:modifie,alias:'Alias'+width,bio:'Biographie'+width}));assert((await ged()).includes(modifie));await fiche();await p.getByText(modifie,{exact:true}).first().waitFor();});
  await check('date invalide non écrite et brouillon conservé',async()=>{await fiche('timeline');await click('[data-pf-event=new]');let f=await form('[data-pf-form]',{date:'2026-02-31',place:'Brouillon'+width});const v=(await api('tree.php')).version;await f.locator('button[type=submit]').click();await f.locator('.pf-erreur').waitFor();assert.equal(await f.locator('[name=place]').inputValue(),'Brouillon'+width);assert.equal((await api('tree.php')).version,v);});
  await check('événement : ajout et relecture',async()=>{await fiche('timeline');await click('[data-pf-event=new]');await save(await form('[data-pf-form]',{type:'Résidence',date:'1861',place:'Kervon'+width,details:'Recensement'+width}));assert((await ged()).includes('Kervon'+width));await fiche('timeline');await p.getByText('Kervon'+width,{exact:true}).waitFor();});
  await check('créer citation avec lien et transcription',async()=>{await fiche('sources');await click('[data-pf-source=new]');await save(await form('[data-pf-form]',{title:source,url:'https://example.invalid/acte',reference:'Vue '+width,transcriptionCitation:'Transcription '+width}));const s=await ged();assert(s.includes(source)&&s.includes('Vue '+width)&&s.includes('Transcription '+width));sourceId=s.match(new RegExp('0 (@S[^@]+@) SOUR\\n1 TITL '+source))?.[1];await fiche('sources');await p.getByText(source,{exact:true}).first().waitFor();});
  await check('entourage hors arbre : source, persistance et GEDCOM inchangé',async()=>{
    assert(id);const avant=await api('tree.php');await fiche('entourage');await click('[data-ent-ajouter]');
    const f=await form('[data-ent-form]',{prenom:'Proche'+width,nom:'RechercheTest',type:'voisin',date:'1866'});
    await f.locator('details').last().locator('summary').click();
    const ref=await p.evaluate(t=>V4.catalogueSources.find(s=>s.title===t)?.id,source);assert(ref);
    await f.locator('[name=source]').selectOption(ref);await f.locator('[name=certitude]').selectOption('atteste');
    await f.locator('button[type=submit]').click();await p.getByRole('dialog',{name:'Proche'+width+' RechercheTest'}).waitFor();
    const r=(await api('entourage.php')).entourage.find(a=>a.prenom==='Proche'+width);
    assert(r);assert.equal(r.liens[0].personne,id);assert.equal(r.liens[0].source,ref);
    assert.deepEqual(await api('tree.php'),avant);
    await fiche('entourage');await p.locator('.ent-rows').getByText('Proche'+width+' RechercheTest',{exact:true}).waitFor();
    await click('.ent-ensemble > summary');await click('.ent-frise > summary');
    assert.match(await p.locator('.ent-frise').innerText(),/1866.*Proche.*est voisin\(e\) de/s);
    assert(await p.locator('.ent-frise [data-ent-source="'+ref+'"]').isVisible());
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    await fiche('media');assert.match(await p.locator('.ent-medias').innerText(),/1 personne/);
  });

  await check('entourage autonome : nouvelle source, scan, brouillon, liens, modification et archivage',async()=>{
    const familial=g=>g.split(/(?=^0 )/m).filter(r=>/^0 @[^@]+@ (?:INDI|FAM)\b/.test(r));
    const avant=familial(await ged()),titre='SourceEntourage'+width;
    const ancien=(await api('entourage.php')).entourage.find(a=>a.prenom==='Proche'+width);assert(ancien);
    await fiche('entourage');await click('[data-ent-ajouter]');
    let f=await form('[data-ent-form]',{prenom:'Tiers'+width,nom:'Autonome',type:'domestique',date:'1861'});
    await f.locator('details').last().locator('summary').click();
    await f.locator('[name=lieu]').fill('Lieu fictif '+width);
    await f.locator('[name=certitude]').selectOption('probable');await f.locator('[name=lien-notes]').fill('Observation non prouvée');
    await click('[data-ent-creer-preuve]',f);
    const preuve=await form('[data-ent-preuve-form]',{titre,depot:'Archives de test',date:'1861',cote:'Vue 123',lien:'https://example.invalid/registre'});
    await preuve.locator('[data-ent-source-precisions] summary').click();await preuve.locator('[name=transcription]').fill('Transcription fictive');
    await preuve.locator('[name=scan]').setInputFiles({name:'scan-entourage.png',mimeType:'image/png',buffer:image});
    await save(preuve);
    assert.equal(await f.locator('[name=prenom]').inputValue(),'Tiers'+width);assert.equal(await f.locator('[name=date]').inputValue(),'1861');
    assert.equal(await f.locator('[name=lieu]').inputValue(),'Lieu fictif '+width);assert.equal(await f.locator('[name=lien-notes]').inputValue(),'Observation non prouvée');
    const ref=await f.locator('[name=source]').inputValue(),premierScan=await f.locator('[name=media]').inputValue();assert(/^@S.+@$/.test(ref));assert(/^@O.+@$/.test(premierScan));
    await click('[data-ent-creer-preuve]',f);
    const ajoutScan=p.locator('[data-ent-preuve-form]');await ajoutScan.waitFor();assert.equal(await ajoutScan.locator('[name=source]').inputValue(),ref);
    await ajoutScan.locator('[name=scan]').setInputFiles({name:'scan-entourage-verso.png',mimeType:'image/png',buffer:image});
    await save(ajoutScan);
    assert.equal(await f.locator('[name=source]').inputValue(),ref);assert.equal(await f.locator('[name=lien-notes]').inputValue(),'Observation non prouvée');
    const obje=await f.locator('[name=media]').inputValue();assert(/^@O.+@$/.test(obje));assert.notEqual(obje,premierScan);
    assert.deepEqual(await p.evaluate(r=>V4.catalogueSources.find(s=>s.id===r).mediaIds,ref),[premierScan,obje]);
    assert.deepEqual(familial(await ged()),avant);assert((await ged()).includes('1 OBJE '+obje));assert((await ged()).includes('1 TITL '+titre));
    assert((await api('media.php?liste')).chemins.some(x=>x.endsWith('.png')));
    await save(f);await p.getByRole('dialog',{name:'Tiers'+width+' Autonome'}).waitFor();
    let ficheTiers=(await api('entourage.php')).entourage.find(x=>x.prenom==='Tiers'+width);assert(ficheTiers);assert.equal(ficheTiers.liens[0].source,ref);assert.equal(ficheTiers.liens[0].media,obje);
    await click('[data-ent-modifier]');f=await form('[data-ent-form]',{metier:'Sabotier',situation:'celibataire',domiciles:'Lieu documenté',notes:'Note de recherche'});await save(f);
    await p.locator('.ent-profil').waitFor();assert.match(await p.locator('.ent-profil').innerText(),/Sabotier.*Célibataire/s);
    await click('[data-ent-lien="0"]');f=await form('[data-ent-form]',{date:'1861-08-06',lieu:'Lieu corrigé'});await save(f);await p.locator('.ent-observation').waitFor();
    await click('[data-ent-lien="new"]');f=await form('[data-ent-form]',{type:'enfant',proche:String(ancien.id),certitude:'a_verifier',date:'1861',source:ref});
    assert.equal(await f.locator('[name=personne]').inputValue(),'');assert.match(await f.locator('[data-ent-direction]').innerText(),/serait l’enfant de Proche/s);
    await save(f);await p.locator('.ent-observation').first().waitFor();
    ficheTiers=(await api('entourage.php')).entourage.find(x=>x.id===ficheTiers.id);assert.equal(ficheTiers.liens[0].lieu,'Lieu corrigé');assert.equal(ficheTiers.liens[1].proche,ancien.id);assert.equal(ficheTiers.liens[1].source,ref);
    await fiche('entourage');await click('.ent-ensemble > summary');await click('.ent-frise > summary');
    assert.match(await p.locator('.ent-frise').innerText(),/Tiers.*serait domestique chez.*Recette/s);
    await click('.ent-frise [data-ent-source="'+ref+'"]');const dlg=p.locator('.ent-consultation[open]');await dlg.waitFor();assert.match(await dlg.innerText(),/Vue 123.*Transcription fictive/s);assert(await dlg.locator('[data-ent-voir-scan="o'+obje+'"]').isVisible());
    await click('[data-ent-voir-scan="o'+obje+'"]',dlg);await dlg.locator('img').waitFor();await p.waitForFunction(()=>{const i=document.querySelector('.ent-consultation img');return i?.complete&&i.naturalWidth>0;});await click('header [data-ent-preuve-fermer]',dlg);await dlg.waitFor({state:'detached'});
    await p.locator('.ent-row[data-ent-ouvrir="'+ficheTiers.id+'"]').click();await click('.jg-modal details:has([data-ent-archiver]) > summary');await click('[data-ent-archiver]');
    await p.locator('.jg-modal').getByText(/Archivée/).waitFor();assert((await api('entourage.php')).entourage.find(x=>x.id===ficheTiers.id).archive);
    await click('.jg-modal details:has([data-ent-archiver]) > summary');await click('[data-ent-archiver]');await p.waitForFunction(()=>document.querySelector('.jg-modal .ent-hint')?.textContent.includes('Personne de recherche'));
    assert(!(await api('entourage.php')).entourage.find(x=>x.id===ficheTiers.id).archive);
    assert.deepEqual(familial(await ged()),avant);
  });
  await check('créer un parent et vérifier le lien réciproque',async()=>{await fiche('family');await click('[data-pf-link=parent]');await save(await form('[data-pf-form]',{first:'Pere'+width,last:nom,sex:'Homme',relNotes:'Preuve '+width}));const s=await ged();assert(s.includes('Pere'+width)&&s.includes('1 CHIL '+id));await fiche('family');await p.getByText('Pere'+width+' '+nom,{exact:true}).waitFor();});
  await check('portrait : vrai fichier et persistance',async()=>{await fiche();await p.locator('[data-pf-photo-input]').setInputFiles({name:'portrait.png',mimeType:'image/png',buffer:image});await p.waitForFunction(()=>!!document.querySelector('.pf-photo-button img'));assert((await api('media.php?liste')).chemins.some(x=>x.endsWith('.png')));});
  await check('médiathèque : créer un dossier',async()=>{await go('media');await click('.mx-actions-bar [data-mx-new-folder]');await save(await form('[data-mx-form]',{name:folder}));const r=await api('notes.php');folderId=r.notes.find(n=>n.titre===folder)?.id;assert(folderId);});
  await check('note : créer, éditer, persister',async()=>{await go('notes');await click('.mx-actions-bar [data-mx-new-note]');await save(await form('[data-mx-form]',{name:note}));let r=await api('notes.php');noteId=r.notes.find(n=>n.titre===note)?.id;assert(noteId);await go('notes');await click(`[data-mx-file="n${noteId}"]`);await p.locator('[data-mx-editor]').fill('Analyse persistante '+width);await click('[data-mx-save-note]');await p.waitForFunction(async({id,w})=>{const r=await fetch('../api/notes.php?id='+id).then(r=>r.json());return r.note?.contenu?.includes('Analyse persistante '+w);},{id:noteId,w:width});});
  await check('import de document réel',async()=>{await go('media');await p.locator('[data-mx-file-input]').setInputFiles({name:'document'+width+'.png',mimeType:'image/png',buffer:image});await p.waitForFunction(async w=>(await fetch('../api/notes.php').then(r=>r.json())).notes.some(n=>n.titre==='document'+w+'.png'),width).catch(async e=>{throw new Error('Dépôt non enregistré : '+await p.locator('#page').innerText()+' '+e.message);});await go('media');await p.locator('[data-mx-search]').fill('document'+width+'.png');await p.getByText('document'+width+'.png',{exact:true}).first().waitFor();});
  await check('tâche : création, action terminée et relecture',async()=>{await go('tasks');await click('[data-sv-nouveau=tache]');await save(await form('[data-sv-form]',{titre:task,details:'Détail '+width,echeance:'2027-01-05'}));taskId=(await api('suivi.php')).suivi.find(t=>t.titre===task)?.id;assert(taskId);await click(`[data-sv-cocher="${taskId}"]`);await p.waitForFunction(async id=>(await fetch('../api/suivi.php').then(r=>r.json())).suivi.some(t=>t.id==id&&t.statut==='fait'),taskId);await click('[data-sv-faites="1"]');await p.getByText(task,{exact:true}).waitFor();});
  await check('dossier de recherche et piste',async()=>{await go('research');await click('[data-sv-nouveau=dossier]');await save(await form('[data-sv-form]',{titre:track}));const d=(await api('suivi.php')).suivi.find(t=>t.titre===track);assert(d);await click(`[data-sv-depot="${d.id}"] [data-sv-nouveau=piste]`);await save(await form('[data-sv-form]',{titre:'Piste'+width}));assert((await api('suivi.php')).suivi.some(t=>t.titre==='Piste'+width&&t.parent_id==d.id));});
  await check('sauvegarde réelle depuis interface',async()=>{await go('backup');const f=p.frameLocator('iframe:visible');await f.locator('[data-sauver]').click();await f.locator('[data-restaurer]').first().waitFor();assert((await api('backups.php')).sauvegardes.length>0);});
  await check('partage et accès visiteur sans édition',async()=>{await go('share');const f=p.frameLocator('iframe:visible');await f.locator('[name=mot]').fill('lien-test-'+width);await f.locator('form button[type=submit]').click();await f.locator('a.lien').waitFor();const l=(await api('lien.php')).lien;assert(l);const url=await f.locator('a.lien').getAttribute('href');assert.equal(url,base+'/?lien='+l);const guest=await contexte(browser,width);try{const g=await guest.newPage();await g.goto(url);await g.locator('form[data-entree=acces] [name=mot]').fill('lien-test-'+width);await g.locator('form[data-entree=acces] button').click();await g.locator('.jg-shell').waitFor();await g.goto(base+'/?lien='+l+'#p=persons');await g.locator('.pf-list-heading').waitFor();assert.equal(await g.locator('[data-pf-new]').count(),0);const r=await guest.request.post(base+'/api/modifier.php',{headers:{'X-Requested-With':'genea'},data:{operations:[]}});assert.equal(r.status(),401);assert.equal((await guest.request.get(base+'/api/entourage.php')).status(),401);}finally{await guest.close();}});
  await check('suppression personne avec sauvegarde',async()=>{assert(id);await fiche();await click('.pf-head-actions [data-pf-edit]');await click('[data-pf-supprimer]');await p.locator('[data-pf-form]').waitFor({state:'detached'});assert(!(await ged()).includes('0 '+id+' INDI'));const proche=(await api('entourage.php')).entourage.find(r=>r.prenom==='Proche'+width);assert(proche&&proche.liens[0].personne===null&&proche.liens[0].nomPersonne.includes(prenom));assert((await api('backups.php')).sauvegardes.some(s=>s.nom.includes('avant-suppression')));});
  await check('arbre et navigation vers les fiches',async()=>{await go('tree');const f=p.frameLocator('iframe:visible');await f.locator('.arbre-plan [data-noeud]').first().waitFor({state:'attached',timeout:45000});await f.locator('[data-voir]').click();assert.equal(await f.locator('.arbre-attente').count(),0);});
  await check('document : renommer, déplacer, corbeille et restaurer',async()=>{const doc=(await api('notes.php')).notes.find(n=>n.titre==='document'+width+'.png');assert(doc&&folderId);await go('media');await click(`[data-mx-file="n${doc.id}"]`);await click('[data-mx-rename-file]');await save(await form('[data-mx-form]',{name:'Renomme'+width+'.png'}));assert((await api('notes.php')).notes.some(n=>n.id==doc.id&&n.titre==='Renomme'+width+'.png'));await go('media');await click(`[data-mx-file="n${doc.id}"]`);await click('[data-mx-move-file]');await save(await form('[data-mx-form]',{destination:'note-'+folderId}));assert((await api('notes.php')).notes.some(n=>n.id==doc.id&&n.parent_id==folderId));await go('media');await click(`[data-mx-folder="note-${folderId}"]`);await click(`[data-mx-file="n${doc.id}"]`);await click('[data-mx-trash-file]');await p.waitForFunction(async id=>(await fetch('../api/classement.php').then(r=>r.json())).classement['n'+id]?.corbeille,doc.id);await go('media');if(!await p.locator('[data-mx-folder=trash]').first().isVisible())await p.locator('.mx-tree summary').first().click();await click('[data-mx-folder=trash]');await click(`[data-mx-file="n${doc.id}"]`);await click('[data-mx-restore]');await p.waitForFunction(async id=>!(await fetch('../api/classement.php').then(r=>r.json())).classement['n'+id]?.corbeille,doc.id);});
  await check('export GEDCOM et ZIP depuis interface',async()=>{await go('import');const f=p.frameLocator('iframe:visible');for(const [sel,ext] of [['[data-ged]','.ged'],['[data-zip]','.zip']]){const [dl]=await Promise.all([p.waitForEvent('download'),f.locator(sel).click()]);assert(dl.suggestedFilename().endsWith(ext));assert.equal(await dl.failure(),null);}});
  await check('inscription, validation administrateur, arbre séparé, suspension',async()=>{const email='recette'+width+'@exemple.fr';const member=await contexte(browser,width);try{const m=await member.newPage();await m.goto(base+'/');await m.locator('details summary').click();const reg=m.locator('[data-entree=register]');await reg.locator('[name=email]').fill(email);await reg.locator('[name=password]').fill('motdepasse123');await reg.locator('button[type=submit]').click();await m.getByText('Demande envoyée.',{exact:false}).waitFor();const account=(await api('comptes.php')).comptes.find(c=>c.email===email);assert(account&&account.status==='pending');await go('admin');const af=p.frameLocator('iframe:visible');await af.locator(`[data-compte="${account.id}"][data-action=accepter]`).click();await af.locator(`[data-compte="${account.id}"][data-action=suspendre]`).waitFor();const ml=m.locator('[data-entree=login]');await ml.locator('[name=email]').fill(email);await ml.locator('[name=password]').fill('motdepasse123');await ml.locator('button[type=submit]').click();await m.locator('[data-premier]').waitFor();await m.locator('[data-premier]').click();await m.locator('[data-pf-form]').waitFor();await m.locator('[name=first]').fill('Membre'+width);await m.locator('[data-pf-form] button[type=submit]').click();await m.locator('[data-pf-form]').waitFor({state:'detached'});const mt=await member.request.get(base+'/api/tree.php').then(r=>r.json());assert(mt.gedcom.includes('Membre'+width));assert(!(await ged()).includes('Membre'+width));assert.equal((await member.request.get(base+'/api/comptes.php')).status(),403);
    // Importer un fichier différent dans CET arbre de test, vérifier puis restaurer.
    m.on('dialog',d=>{d.accept().catch(()=>{});});await m.goto(base+'/?recette=import#p=import');const mf=m.frameLocator('iframe:visible');await mf.locator('#corps-importer input[type=file]').setInputFiles({name:'test.ged',mimeType:'text/plain',buffer:Buffer.from('0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Import /Test/\n0 TRLR\n')});await mf.locator('[data-importer]:enabled').click();await m.waitForFunction(async()=>(await fetch('../api/tree.php').then(r=>r.json())).gedcom.includes('Import /Test/'));await m.goto(base+'/?recette=backup#p=backup');const bf=m.frameLocator('iframe:visible');await bf.locator('[data-restaurer*="avant-import"]').first().click();await m.waitForFunction(async w=>(await fetch('../api/tree.php').then(r=>r.json())).gedcom.includes('Membre'+w),width);await bf.locator('[data-restaurer]').first().waitFor();
    await af.locator(`[data-compte="${account.id}"][data-action=suspendre]`).click();await af.locator(`[data-compte="${account.id}"][data-action=reactiver]`).waitFor();assert.equal((await member.request.get(base+'/api/me.php')).status(),401);await af.locator(`[data-compte="${account.id}"][data-action=reactiver]`).click();await af.locator(`[data-compte="${account.id}"][data-action=suspendre]`).waitFor();}finally{await member.close();}});
  await check('aucune exception JavaScript',async()=>assert.deepEqual(errors,[]));
  await ctx.close();
 }
 }finally{await browser.close();}
 console.log(`${total} parcours navigateur/API réussis, ${failures.length} échecs`);assert.deepEqual(failures,[]);
})().catch(e=>{console.error(e);process.exitCode=1;});
