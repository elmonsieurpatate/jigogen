/** Recette navigateur + API PHP + MariaDB, appelée exclusivement par droits.php
 * sur son installation jetable. Aucun mock d'écriture ou de lecture. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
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
  await check('formulaires de l’assistant Dot',async()=>{
    await p.goto(base+'/dot.html');
    await p.locator('#connexion [name=identifiant]').waitFor();
    assert.equal(await p.locator('form.ui-form').count(),5);
    assert.deepEqual(await p.locator('#maj button').evaluateAll(bs=>bs.map(b=>b.value)),['verifier','appliquer']);
    assert.equal(await p.locator('#depot input[type=file]').count(),1);
  });
  await p.goto(base+'/');const login=p.locator('form[data-entree=login]');await login.locator('[name=email]').fill('admin@exemple.fr');await login.locator('[name=password]').fill('motdepasse123');await login.locator('button[type=submit]').click();await p.locator('.jg-shell').waitFor();
  await check('connexion réelle à la racine',async()=>{assert.equal((await api('me.php')).admin,true);assert.equal(new URL(p.url()).pathname,'/');});
  await check('sélecteur de plusieurs arbres : création et retour sans mélange',async()=>{
    const primaire=await api('tree.php');
    await click('[data-espaces]');
    const dialog=p.locator('.jg-arbres-dialog');
    await dialog.waitFor();
    await dialog.locator('[data-action=creer] [name=nom]').fill('Arbre recette '+width);
    await dialog.locator('[data-action=creer] button').click();
    await p.waitForURL(/arbre=/);
    await p.locator('.jg-shell').waitFor();
    const scope=new URL(p.url()).searchParams.get('arbre');
    assert(scope&&Number(scope)!==primaire.user);
    const second=await api('tree.php?arbre='+scope);
    assert(!second.gedcom.includes('@I1@'));
    assert.deepEqual(await api('tree.php'),primaire);
    if(width===390){
      await p.setViewportSize({width:320,height:680});
      await p.locator('.jgm-arbre').click();
      await p.locator('.jg-arbres-dialog').waitFor();
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await p.locator('.jg-arbres-dialog [data-fermer]').click();
      await p.setViewportSize({width:390,height:844});
    }
    await click('[data-espaces]');
    await p.locator('.jg-arbres-dialog [data-arbre="'+primaire.user+'"]').click();
    await p.waitForURL(url=>url.searchParams.get('arbre')===String(primaire.user));
    await p.locator('.jg-shell').waitFor();
    assert.deepEqual(await api('tree.php'),primaire);
    await go('home');
  });
  await check('créer une personne, persistance GEDCOM',async()=>{await go('persons');await click('[data-pf-new]:not([data-pf-new=entourage])');await save(await form('[data-pf-form]',{first:prenom,last:nom,sex:'Femme',birthDate:'1838-01-06',birthPlace:'Scaër'}));const s=await ged();id=s.match(new RegExp('0 (@I[^@]+@) INDI\\n1 NAME '+prenom+' /'+nom+'/'))?.[1];assert(id);await fiche();await p.locator('.pf-heading').getByText(prenom+' '+nom).waitFor();});
  await check('modifier une personne sans doublon et relire le même dossier',async()=>{
    assert(id);
    const avant=await api('tree.php');
    const individus=texte=>texte.split(/^0 /m).filter(bloc=>/^@[^@]+@ INDI\r?\n/.test(bloc));
    await fiche();
    await click('.pf-head-actions [data-pf-edit]');
    await save(await form('[data-pf-form]',{occupation:modifie,alias:'Alias'+width,bio:'Biographie'+width}));
    await fiche();
    await p.locator('.pf-heading').getByText(prenom+' '+nom).waitFor();
    await p.getByText(modifie,{exact:true}).first().waitFor();
    const apres=await api('tree.php');
    assert(apres.version>avant.version);
    const fiches=individus(apres.gedcom);
    assert.equal(fiches.length,individus(avant.gedcom).length);
    const cible=fiches.filter(bloc=>bloc.startsWith(id+' INDI'));
    assert.equal(cible.length,1);
    assert(cible[0].includes('1 NAME '+prenom+' /'+nom+'/'));
    assert(cible[0].includes('1 OCCU '+modifie));
  });
  await check('date invalide non écrite et brouillon conservé',async()=>{await fiche('timeline');await click('[data-pf-event=new]');let f=await form('[data-pf-form]',{date:'2026-02-31',place:'Brouillon'+width});const v=(await api('tree.php')).version;await f.locator('button[type=submit]').click();await f.locator('.pf-erreur').waitFor();assert.equal(await f.locator('[name=place]').inputValue(),'Brouillon'+width);assert.equal((await api('tree.php')).version,v);});
  await check('événement : ajout et relecture',async()=>{await fiche('timeline');await click('[data-pf-event=new]');await save(await form('[data-pf-form]',{type:'Résidence',date:'1861',place:'Kervon'+width,details:'Recensement'+width}));assert((await ged()).includes('Kervon'+width));await fiche('timeline');await p.getByText('Kervon'+width,{exact:true}).waitFor();});
  await check('créer citation avec lien et transcription',async()=>{await fiche('sources');await click('[data-pf-source=new]');await save(await form('[data-pf-form]',{title:source,url:'https://example.invalid/acte',reference:'Vue '+width,transcriptionCitation:'Transcription '+width}));const s=await ged();assert(s.includes(source)&&s.includes('Vue '+width)&&s.includes('Transcription '+width));sourceId=s.match(new RegExp('0 (@S[^@]+@) SOUR\\n1 TITL '+source))?.[1];await fiche('sources');await p.getByText(source,{exact:true}).first().waitFor();});
  await check('entourage hors arbre : fiche individuelle, source et filiation inchangée',async()=>{
    assert(id);const avant=await api('tree.php');await fiche('entourage');await click('[data-ent-ajouter]');
    const f=await form('[data-ent-form]',{prenom:'Proche'+width,nom:'RechercheTest',type:'voisin',date:'1866'});
    await f.locator('details').last().locator('summary').click();
    const ref=await p.evaluate(t=>V4.catalogueSources.find(s=>s.title===t)?.id,source);assert(ref);
    await f.locator('[name=source]').selectOption(ref);await f.locator('[name=certitude]').selectOption('atteste');
    await f.locator('button[type=submit]').click();await p.locator('.pf-heading').getByText('Proche'+width+' RechercheTest',{exact:true}).waitFor();assert(await p.locator('.pf-categorie-ent').isVisible());
    const r=(await api('entourage.php')).entourage.find(a=>a.prenom==='Proche'+width);
    assert(r);assert.equal(r.liens[0].personne,id);assert.equal(r.liens[0].source,ref);
    const apres=await api('tree.php'),personneRef=r.integration.personne;assert(personneRef);const records=g=>g.split(/(?=^0 )/m).filter(l=>/^0 @[^@]+@ (?:INDI|FAM)\b/.test(l)&&!l.includes('1 _JIGO_ENTOURAGE Y'));assert.deepEqual(records(apres.gedcom),records(avant.gedcom));
    assert((await api('classement.php')).classement['s'+ref].personnes.includes(personneRef));
    await fiche('entourage');await p.locator('.ent-relations-directes').getByText('Proche'+width+' RechercheTest',{exact:true}).first().waitFor();
    await click('.ent-ensemble > summary');await click('.ent-frise > summary');
    assert.match(await p.locator('.ent-frise').innerText(),/1866.*Proche.*est voisin\(e\) de/s);
    assert(await p.locator('.ent-frise [data-ent-source="'+ref+'"]').isVisible());
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
    await fiche('media');assert.match(await p.locator('.ent-medias').innerText(),/1 personne/);
  });

  await check('entourage autonome : nouvelle source, scan, brouillon, liens, modification et archivage',async()=>{
    const familial=g=>g.split(/(?=^0 )/m).filter(r=>/^0 @[^@]+@ (?:INDI|FAM)\b/.test(r)&&!r.includes('1 _JIGO_ENTOURAGE Y'));
    const avant=familial(await ged()),titre='SourceEntourage'+width;
    const ancien=(await api('entourage.php')).entourage.find(a=>a.prenom==='Proche'+width);assert(ancien);
    await fiche('entourage');await click('[data-ent-ajouter]');
    let f=await form('[data-ent-form]',{prenom:'Tiers'+width,nom:'Autonome',type:'domestique',date:'1861'});
    await f.locator('details').last().locator('summary').click();
    await f.locator('[name=lieu]').fill('Lieu fictif '+width);
    await f.locator('[name=certitude]').selectOption('probable');await f.locator('[name=lien-notes]').fill('Observation non prouvée');
    await click('[data-ent-creer-preuve="source"]',f);
    const preuve=await form('[data-ent-preuve-form]',{titre,depot:'Archives de test',date:'1861',cote:'Vue 123',lien:'https://example.invalid/registre'});
    await preuve.locator('[data-ent-source-precisions] summary').click();await preuve.locator('[name=transcription]').fill('Transcription fictive');
    await preuve.locator('[name=scan]').setInputFiles({name:'scan-entourage.png',mimeType:'image/png',buffer:image});
    await save(preuve);
    assert.equal(await f.locator('[name=prenom]').inputValue(),'Tiers'+width);assert.equal(await f.locator('[name=date]').inputValue(),'1861');
    assert.equal(await f.locator('[name=lieu]').inputValue(),'Lieu fictif '+width);assert.equal(await f.locator('[name=lien-notes]').inputValue(),'Observation non prouvée');
    const ref=await f.locator('[name=source]').inputValue(),premierScan=await f.locator('[name=media]').inputValue();assert(/^@S.+@$/.test(ref));assert(/^@O.+@$/.test(premierScan));
    await click('[data-ent-creer-preuve="source"]',f);
    const ajoutScan=p.locator('[data-ent-preuve-form]');await ajoutScan.waitFor();assert.equal(await ajoutScan.locator('[name=source]').inputValue(),ref);
    await ajoutScan.locator('[name=scan]').setInputFiles({name:'scan-entourage-verso.png',mimeType:'image/png',buffer:image});
    await save(ajoutScan);
    assert.equal(await f.locator('[name=source]').inputValue(),ref);assert.equal(await f.locator('[name=lien-notes]').inputValue(),'Observation non prouvée');
    const obje=await f.locator('[name=media]').inputValue();assert(/^@O.+@$/.test(obje));assert.notEqual(obje,premierScan);
    assert.deepEqual(await p.evaluate(r=>V4.catalogueSources.find(s=>s.id===r).mediaIds,ref),[premierScan,obje]);
    assert.deepEqual(familial(await ged()),avant);assert((await ged()).includes('1 OBJE '+obje));assert((await ged()).includes('1 TITL '+titre));
    assert((await api('media.php?liste')).chemins.some(x=>x.endsWith('.png')));
    await save(f);await p.locator('.pf-heading').getByText('Tiers'+width+' Autonome',{exact:true}).waitFor();
    let ficheTiers=(await api('entourage.php')).entourage.find(x=>x.prenom==='Tiers'+width);assert(ficheTiers);assert.equal(ficheTiers.liens[0].source,ref);assert.equal(ficheTiers.liens[0].media,obje);
    const tiersRef=ficheTiers.integration.personne;assert(tiersRef);
    await click('.pf-head-actions [data-pf-edit]');f=await form('[data-pf-form]',{occupation:'Sabotier',situation:'celibataire',residence:'Lieu documenté',bio:'Note de recherche'});await save(f);
    assert.match(await p.locator('.pf-overview').innerText(),/Sabotier/);assert.match(await p.locator('.pf-overview').innerText(),/Célibataire/);
    await click('[role=tab][data-person-tab=entourage]');await click('[data-ent-editer-ref="'+ficheTiers.id+'"]');f=await form('[data-ent-form]',{date:'1861-08-06',lieu:'Lieu corrigé'});await save(f);
    // Lier une autre véritable personne depuis la fiche, et non depuis un dossier portrait.
    await click('[data-ent-lier-personne]');f=await form('[data-ent-form]',{type:'enfant',certitude:'a_verifier',date:'1861'});
    const autre=await p.evaluate(ref=>{const i=V4.ids.indexOf(ref);return {i,ref,nom:V4.personnes[i].first+' '+V4.personnes[i].last};},ancien.integration.personne);
    await f.locator('[data-choix-texte]').fill(autre.nom.trim());await click('[data-choisir="'+autre.i+'"]',f);
    await f.locator('details > summary').click();await f.locator('[name=source]').selectOption(ref);await save(f);
    ficheTiers=(await api('entourage.php')).entourage.find(x=>x.id===ficheTiers.id);assert.equal(ficheTiers.liens[0].lieu,'Lieu corrigé');assert.equal(ficheTiers.liens[1].personne,autre.ref);assert.equal(ficheTiers.liens[1].source,ref);
    await fiche('entourage');await click('.ent-ensemble > summary');await click('.ent-frise > summary');
    assert.match(await p.locator('.ent-frise').innerText(),/Tiers.*serait domestique chez.*Recette/s);
    await click('.ent-frise [data-ent-source="'+ref+'"]');const dlg=p.locator('.ent-consultation[open]');await dlg.waitFor();assert.match(await dlg.innerText(),/Vue 123.*Transcription fictive/s);assert(await dlg.locator('[data-ent-voir-scan="o'+obje+'"]').isVisible());
    await click('[data-ent-voir-scan="o'+obje+'"]',dlg);await dlg.locator('img').waitFor();await p.waitForFunction(()=>{const i=document.querySelector('.ent-consultation img');return i?.complete&&i.naturalWidth>0;});await click('header [data-ent-preuve-fermer]',dlg);await dlg.waitFor({state:'detached'});
    const nomFrise=p.locator('.ent-frise [data-ent-ouvrir="'+ficheTiers.id+'"]').first();await nomFrise.evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForFunction(()=>!history.state?.couche&&history.state?.v4?.scrollY===scrollY);const avantFiche=await p.evaluate(()=>scrollY);await nomFrise.click();
    await p.locator('.pf-heading').getByText('Tiers'+width+' Autonome',{exact:true}).waitFor();assert.equal(await p.locator('.jg-modal').count(),0);
    await p.goBack();await p.waitForFunction(y=>Math.abs(scrollY-y)<3,avantFiche);assert.notEqual(await p.locator('.ent-frise').getAttribute('open'),null);
    // Le seul ancien profil non matérialisé reste consultable et archivable.
    const legacy=(await api('entourage.php',{action:'creer',prenom:'Ancien'+width,nom:'Profil',versionArbre:(await api('tree.php')).version,lien:{personne:id,type:'voisin',certitude:'atteste'}})).element;
    assert(legacy&&!legacy.integration);await fiche('entourage');
    await p.locator('.ent-relations-directes [data-ent-ouvrir="'+legacy.id+'"]').first().click();await click('.jg-modal details:has([data-ent-archiver]) > summary');await click('[data-ent-archiver]');
    await p.locator('.jg-modal').getByText(/Archivée/).waitFor();assert((await api('entourage.php')).entourage.find(x=>x.id===legacy.id).archive);
    await click('.jg-modal details:has([data-ent-archiver]) > summary');await click('[data-ent-archiver]');await p.waitForFunction(()=>!document.querySelector('.jg-modal .ent-hint')?.textContent.includes('Archivée'));
    assert(!(await api('entourage.php')).entourage.find(x=>x.id===legacy.id).archive);
    assert.deepEqual(familial(await ged()),avant);
  });

  await check('personnes unifiées : même fiche, catégories réversibles, liens réciproques et pièces',async()=>{
    const titre='ProfilMenu'+width,avant=await api('tree.php');
    await go('persons');await click('[data-menu=nouveau]');await click('[data-create-entourage]');
    let f=await form('[data-pf-form]',{first:titre,last:'Autonome',sex:'Femme',birthDate:'1838-02-31',birthPlace:'Scaër fictif',certainty:'Probable',occupation:'Journalière',bio:'Note de recherche unique '+width});
    assert.equal(await f.locator('[name=categorie]').inputValue(),'entourage');await f.locator('button[type=submit]').click();await f.locator('.pf-erreur').waitFor();assert.equal((await api('tree.php')).version,avant.version);
    await f.locator('[name=birthDate]').fill('1838-01-06');await save(f);await p.locator('.pf-heading').getByText(titre+' Autonome',{exact:true}).waitFor();assert(await p.locator('.pf-categorie-ent').isVisible());
    const integre=await p.evaluate(t=>V4.ids[V4.personnes.findIndex(q=>q.first===t)],titre);assert(integre);
    const fam=g=>g.split(/(?=^0 )/m).filter(l=>/^0 @[^@]+@ FAM\b/.test(l));assert.deepEqual(fam(await ged()),fam(avant.gedcom));
    await click('[role=tab][data-person-tab=media]');assert(await p.locator('.mx-actions-bar [data-mx-new-document]').isVisible());
    await click('[role=tab][data-person-tab=entourage]');assert.match(await p.locator('.ent-panel').innerText(),/Aucune personne liée/);
    await click('[data-ent-lier-personne]');f=await form('[data-ent-form]',{type:'voisin',certitude:'atteste',date:'1861'});
    const autres=await p.evaluate(ref=>V4.ids.filter(x=>x!==ref).slice(0,2),integre);assert.equal(autres.length,2);
    for(const autre of autres){const rang=await p.evaluate(r=>V4.ids.indexOf(r),autre),nom=await p.evaluate(i=>V4.personnes[i].first+' '+V4.personnes[i].last,rang);await f.locator('[data-choix-texte]').fill(nom.trim());await click('[data-choisir="'+rang+'"]',f);}
    await f.locator('details > summary').click();await f.locator('[name=source]').selectOption(sourceId);const avantLien=await api('tree.php'); await save(f);
    await p.locator('.ent-relations-directes').waitFor();assert.equal(await p.locator('.ent-relations-directes article').count(),2);assert.deepEqual(await api('tree.php'),avantLien);
    for(const autre of autres){await go('persons&q='+encodeURIComponent(autre)+'&t=entourage');assert.match(await p.locator('.ent-relations-directes').innerText(),new RegExp(titre));}
    await go('persons&q='+encodeURIComponent(integre)+'&t=media');await click('[data-mx-contenu=tous]');assert(await p.locator('[data-mx-file="s'+sourceId+'"]').isVisible());
    const dossier=(await api('entourage.php')).entourage.find(a=>a.integration?.personne===integre);assert(dossier);assert.equal(dossier.liens.length,2);
    await go('persons&q='+encodeURIComponent(integre));assert(await p.locator('[data-pf-tree]').isDisabled());const tabs=await p.locator('.pf-tabs [role=tab]').allTextContents();
    await click('.pf-head-actions [data-pf-edit]');f=await form('[data-pf-form]',{categorie:'famille',occupation:'Cultivatrice'});await save(f);await p.locator('.pf-head-status .pf-categorie:not(.pf-categorie-ent)').waitFor();
    assert(await p.locator('[data-pf-tree]').isEnabled());assert.deepEqual(await p.locator('.pf-tabs [role=tab]').allTextContents(),tabs);assert.match(await p.locator('.pf-overview').innerText(),/Cultivatrice/);
    assert.deepEqual(fam(await ged()),fam(avant.gedcom));assert.equal((await api('entourage.php')).entourage.find(x=>x.id===dossier.id).liens.length,2);
    await click('.pf-head-actions [data-pf-edit]');f=await form('[data-pf-form]',{categorie:'entourage'});await save(f);await p.locator('.pf-categorie-ent').waitFor();assert(await p.locator('[data-pf-tree]').isDisabled());await go('tree');const arbre=p.frameLocator('iframe:visible');await arbre.locator('.arbre-plan [data-noeud]').first().waitFor({state:'attached',timeout:45000});assert.equal(await arbre.locator('[data-noeud="'+integre+'"]').count(),0);
  });

  await check('créer un parent et vérifier le lien réciproque',async()=>{await fiche('family');await click('[data-pf-link=parent]');await save(await form('[data-pf-form]',{first:'Pere'+width,last:nom,sex:'Homme',relNotes:'Preuve '+width}));const s=await ged();assert(s.includes('Pere'+width)&&s.includes('1 CHIL '+id));await fiche('family');await p.getByText('Pere'+width+' '+nom,{exact:true}).waitFor();});
  await check('portrait : vrai fichier et persistance',async()=>{await fiche();await p.locator('[data-pf-photo-input]').setInputFiles({name:'portrait.png',mimeType:'image/png',buffer:image});await p.waitForFunction(()=>!!document.querySelector('.pf-photo-button img'));assert((await api('media.php?liste')).chemins.some(x=>x.endsWith('.png')));});
  await check('médiathèque : créer un dossier',async()=>{await go('media');await click('.mx-actions-bar [data-mx-new-folder]');await save(await form('[data-mx-form]',{name:folder}));const r=await api('notes.php');folderId=r.notes.find(n=>n.titre===folder)?.id;assert(folderId);});
  await check('note : créer, éditer, persister',async()=>{await go('notes');await click('.mx-actions-bar [data-mx-new-document]');await save(await form('[data-mx-form]',{name:note}));let r=await api('notes.php');noteId=r.notes.find(n=>n.titre===note)?.id;assert(noteId);await go('notes');await click(`[data-mx-file="n${noteId}"]`);await p.locator('[data-mx-editor]').fill('Analyse persistante '+width);await click('[data-mx-save-note]');await p.waitForFunction(async({id,w})=>{const r=await fetch('../api/notes.php?id='+id).then(r=>r.json());return r.note?.contenu?.includes('Analyse persistante '+w);},{id:noteId,w:width});});
  await check('explorateur : ajout libre, fichier dans Notes et texte dans Sources',async()=>{
    await fiche('media');
    const dossiers=[['person-'+id+':notes','image'],['person-'+id+':images','lien'],['sources-person-'+id,'texte']];
    for(const [dossier,type] of dossiers){
      await click('.mx-main [data-mx-folder="'+dossier+'"]');
      await click('.mx-actions-bar [data-mx-new-document]');
      const titre='Ajout '+type+' '+width;
      const f=await form('[data-mx-form=document]',{type,name:titre,description:'Description '+type,texte:'Texte '+type});
      if(type==='image'){const [chooser]=await Promise.all([p.waitForEvent('filechooser'),f.locator('[data-mx-choose-file]').click()]);await chooser.setFiles({name:'image'+width+'.png',mimeType:'image/png',buffer:image});assert.match(await f.locator('[data-mx-attachment-name]').innerText(),/image.*png/);}
      if(type==='lien')await f.locator('[name=lien]').fill('https://example.invalid/lien');
      await save(f);await p.locator('.mx-inspector').waitFor();
      assert.match(await p.locator('.mx-inspector').innerText(),new RegExp(titre));
      if(type==='texte')assert.match(await p.locator('[data-mx-editor]').innerText(),/Texte texte/);
      else assert.match(await p.locator('.mx-inspector').innerText(),new RegExp('Texte '+type));
      assert.equal(await p.evaluate(t=>V4.fichiers.find(x=>x.name===t)?.folder,titre),dossier);
      assert.equal(await p.evaluate(t=>V4.fichiers.find(x=>x.name===t)?.description,titre),'Description '+type);
      await click('[data-mx-close]');
      await click('.mx-breadcrumb [data-mx-folder="person-'+id+'"]');
      await click('.mx-main [data-mx-folder="'+dossier+'"]');
      assert(await p.locator('.mx-main').getByText(titre,{exact:true}).isVisible());
      await click('.mx-breadcrumb [data-mx-folder="person-'+id+'"]');
    }
    await click('.mx-main [data-mx-folder="sources-person-'+id+'"]');
    await click('.mx-actions-bar [data-mx-new-folder]');
    await save(await form('[data-mx-form]',{name:'Sous dossier sources '+width}));
    assert.match(await p.locator('.mx-breadcrumb').innerText(),/Sous dossier sources/);
  });
  await check('mise en forme à la création : HTML enregistré et relu',async()=>{
    await fiche('media');await click('.mx-main [data-mx-folder="person-'+id+':divers"]');
    for(const type of ['texte','image']){
      await click('.mx-actions-bar [data-mx-new-document]');
      const titre='Riche '+type+' '+width;
      const f=await form('[data-mx-form=document]',{type,name:titre,description:'Description'});
      if(type==='image')await f.locator('[name=fichier]').setInputFiles({name:'riche'+width+'.png',mimeType:'image/png',buffer:image});
      const editor=f.locator('[data-mx-create-editor]');await editor.fill('Gras Italique lien');
      const select=mot=>editor.evaluate((e,mot)=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const i=n.nodeValue.indexOf(mot);if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+mot.length);const s=getSelection();s.removeAllRanges();s.addRange(r);return;}}},mot);
      await select('Gras');await f.locator('[data-mx-format=bold]').click();await select('Italique');await f.locator('[data-mx-format=italic]').click();
      // Insérer une ancre réelle via le navigateur ; l'UI du lien est testée dans la suite UX.
      await editor.evaluate(e=>{const a=document.createElement('a');a.href='https://example.invalid/riche';a.textContent='Lien';e.append(a);});
      await save(f);await p.locator('.mx-inspector').waitFor();
      const objet=await p.evaluate(t=>V4.fichiers.find(x=>x.name===t),titre);assert(objet);
      const html=type==='texte'?(await api('notes.php?id='+objet.note)).note.contenu:(await api('classement.php')).classement[objet.id].texte_html;
      assert.match(html,/<(?:b|strong)[^>]*>Gras<\/(?:b|strong)>/i);assert.match(html,/<(?:i|em)[^>]*>Italique<\/(?:i|em)>/i);assert.match(html,/href="https:\/\/example.invalid\/riche"/);
      await click('[data-mx-close]');await fiche('media');await click('.mx-main [data-mx-folder="person-'+id+':divers"]');await click('[data-mx-file="'+objet.id+'"]');
      const zone=type==='texte'?p.locator('[data-mx-editor]'):p.locator('.mx-lecture').filter({has:p.locator('a[href="https://example.invalid/riche"]')});
      assert(await zone.locator('a[href="https://example.invalid/riche"]').isVisible());
      await click('[data-mx-close]');
    }
  });
  await check('partager un document unique et une source sans copie',async()=>{
    await fiche('media');await click('.mx-main [data-mx-folder="person-'+id+':divers"]');
    for(const type of ['source','texte']){
      const titre='Partage '+type+' '+width;
      await click('.mx-actions-bar [data-mx-new-document]');
      const f=await form('[data-mx-form=document]',{type,name:titre,description:'Description '+type,texte:'Texte '+type});
      await f.locator('[data-choix-texte]').fill('A');
      const cible=await p.evaluate(ref=>V4.ids.findIndex(x=>x!==ref),id);assert(cible>=0);
      const autre=await p.evaluate(i=>V4.ids[i],cible);
      const nomAutre=await p.evaluate(i=>V4.personnes[i].first+' '+V4.personnes[i].last,cible);
      await f.locator('[data-choix-texte]').fill(nomAutre.trim());await f.locator('[data-choisir="'+cible+'"]').click();
      await save(f);await p.locator('.mx-inspector').waitFor();
      const objet=await p.evaluate(t=>V4.fichiers.find(x=>x.name===t),titre);assert(objet);
      assert.equal(objet.folder,'person-'+id+':divers');assert(objet.people.includes(cible));
      await click('[data-mx-close]');
      await go('media&f=shared-recipient-'+encodeURIComponent(autre));
      assert(await p.locator('[data-mx-file="'+objet.id+'"]').isVisible());
      await go('persons&q='+encodeURIComponent(autre)+'&t=media&f=shared-person-'+encodeURIComponent(autre));
      assert(await p.locator('[data-mx-file="'+objet.id+'"]').isVisible());
      assert.equal(await p.evaluate(t=>V4.fichiers.filter(x=>x.name===t).length,titre),1);
      await fiche('media');await click('.mx-main [data-mx-folder="person-'+id+':divers"]');
      assert(await p.locator('[data-mx-file="'+objet.id+'"]').isVisible());
    }
  });
  await check('enquête : documents indépendants, sous-dossier, recherche et persistance',async()=>{
    const titre='Enquête indépendante '+width,avant=await ged();
    await go('notes');await click('[data-sv-documents]');const formulaire=await form('[data-sv-form]',{titre,details:'Enquête uniquement'});
    const nomPersonne=await p.evaluate(ref=>{const x=V4.personnes[V4.ids.indexOf(ref)];return x.first+' '+x.last},id);
    await formulaire.locator('[data-choix-texte]').fill(nomPersonne);
    await formulaire.locator('[data-choisir]').first().click();await save(formulaire);
    const dossier=(await api('suivi.php')).suivi.find(d=>d.titre===titre);assert(dossier);assert.equal(dossier.personne,id);
    const adresse='enquete-'+dossier.id;
    await p.locator('.mx-breadcrumb [data-mx-folder="'+adresse+'"]').waitFor();assert.match(new URL(p.url()).hash,/p=notes/);
    await click('.mx-actions-left [data-mx-new-folder]');await save(await form('[data-mx-form]',{name:'Sous dossier '+width}));
    await click('.mx-actions-left [data-mx-new-document]');let f=await form('[data-mx-form=document]',{type:'texte',name:'Note indépendante '+width,description:'Contexte',texte:'Analyse de recherche'});
    assert.equal(await f.locator('.mx-editor-sharing').count(),0);await save(f);await click('[data-mx-close]');
    await click('.mx-actions-left [data-mx-new-document]');f=await form('[data-mx-form=document]',{type:'image',name:'Scan indépendant '+width});
    await f.locator('[name=fichier]').setInputFiles({name:'scan-recherche.png',mimeType:'image/png',buffer:image});await save(f);await click('[data-mx-close]');
    let notes=(await api('notes.php')).notes;const sous=notes.find(n=>n.titre==='Sous dossier '+width),doc=notes.find(n=>n.titre==='Note indépendante '+width),scan=notes.find(n=>n.titre==='Scan indépendant '+width);
    assert(sous&&doc&&scan);assert.equal(Number(doc.parent_id),Number(sous.id));assert.equal(Number(scan.parent_id),Number(sous.id));
    const classement=(await api('classement.php')).classement;assert.equal(classement['n'+sous.id].dossier,adresse);assert.deepEqual(classement['n'+doc.id]?.personnes??[],[]);assert.deepEqual(classement['n'+scan.id]?.personnes??[],[]);
    assert.equal(await ged(),avant,'aucune attribution ni modification de l’arbre');
    await go('notes&f='+adresse);await p.locator('[data-mx-search]').fill('indépendante '+width);await p.locator('[data-mx-file="n'+doc.id+'"]').first().waitFor();
    await click('[data-mx-file="n'+doc.id+'"]');await p.locator('[data-mx-editor]').fill('Note modifiée');await click('[data-mx-save-note]');
    await p.waitForFunction(async id=>(await fetch('../api/notes.php?id='+id).then(r=>r.json())).note?.contenu?.includes('Note modifiée'),doc.id);
    await go('media');await p.locator('[data-mx-search]').fill('indépendante '+width);assert.equal(await p.locator('[data-mx-file="n'+doc.id+'"]').count(),0);
    await fiche('media');await click('[data-mx-contenu=tous]');assert.equal(await p.locator('[data-mx-file="n'+doc.id+'"]').count(),0);
    await go('notes&f=note-'+sous.id);await click('.mx-actions-left [data-mx-new-document]');f=await form('[data-mx-form=document]',{type:'source',name:'Source indépendante '+width,lien:'https://example.invalid/enquete',texte:'Transcription indépendante'});
    assert.equal(await f.locator('.mx-editor-sharing').count(),0);await save(f);await click('[data-mx-close]');
    const apres=await ged(),ref=apres.match(new RegExp('0 (@S[^@]+@) SOUR\\n1 TITL Source indépendante '+width))?.[1];assert(ref);
    const personnesFamilles=g=>g.split(/(?=^0 )/m).filter(r=>/^0 @[^@]+@ (?:INDI|FAM)\b/.test(r));
    assert.deepEqual(personnesFamilles(apres),personnesFamilles(avant));
    assert.deepEqual((await api('classement.php')).classement['s'+ref].personnes,[]);
    await go('notes&f=note-'+sous.id);await click('[data-mx-file="s'+ref+'"]');await click('.mx-inspector [data-source-catalogue="'+ref+'"]');assert.match(await p.locator('.jg-modal').innerText(),/Transcription indépendante/);
    await click('.jg-modal header [data-acte-fermer]');await click('[data-mx-close]');
    await go('media');await p.locator('[data-mx-search]').fill('Source indépendante '+width);assert.equal(await p.locator('[data-mx-file="s'+ref+'"]').count(),0);
    await go('research&f=d-'+dossier.id);await click('.sv-explorer-main [data-sv-menu="'+dossier.id+'"]');await click('[data-sv-jeter="'+dossier.id+'"]');
    await p.waitForFunction(async id=>!(await fetch('../api/suivi.php').then(r=>r.json())).suivi.some(d=>d.id===id),dossier.id);
    await go('notes');const archive=p.locator('.mx-main [data-mx-folder="'+adresse+'"]');assert.match(await archive.innerText(),/Dossier archivé/);await archive.click();await click('.mx-main [data-mx-folder="note-'+sous.id+'"]');
    assert(await p.locator('[data-mx-file="s'+ref+'"]').isVisible());assert(await p.locator('[data-mx-file="n'+doc.id+'"]').isVisible());assert(await p.locator('[data-mx-file="n'+scan.id+'"]').isVisible());
  });
  await check('import de document réel',async()=>{await go('media');await p.locator('[data-mx-file-input]').setInputFiles({name:'document'+width+'.png',mimeType:'image/png',buffer:image});await p.waitForFunction(async w=>(await fetch('../api/notes.php').then(r=>r.json())).notes.some(n=>n.titre==='document'+w+'.png'),width).catch(async e=>{throw new Error('Dépôt non enregistré : '+await p.locator('#page').innerText()+' '+e.message);});await go('media');await p.locator('[data-mx-search]').fill('document'+width+'.png');await p.getByText('document'+width+'.png',{exact:true}).first().waitFor();});
  await check('tâche : création, action terminée et relecture',async()=>{await go('tasks');await click('[data-sv-nouveau=tache]');await save(await form('[data-sv-form]',{titre:task,details:'Détail '+width,echeance:'2027-01-05'}));taskId=(await api('suivi.php')).suivi.find(t=>t.titre===task)?.id;assert(taskId);await click(`[data-sv-cocher="${taskId}"]`);await p.waitForFunction(async id=>(await fetch('../api/suivi.php').then(r=>r.json())).suivi.some(t=>t.id==id&&t.statut==='fait'),taskId);await click('[data-sv-faites="1"]');await p.getByText(task,{exact:true}).waitFor();});
  await check('dossier de recherche et piste',async()=>{await go('research');await click('[data-sv-nouveau=dossier]');await save(await form('[data-sv-form]',{titre:track}));const d=(await api('suivi.php')).suivi.find(t=>t.titre===track);assert(d);await click(`[data-sv-depot="${d.id}"] [data-sv-nouveau=piste]`);await save(await form('[data-sv-form]',{titre:'Piste'+width}));assert((await api('suivi.php')).suivi.some(t=>t.titre==='Piste'+width&&t.parent_id==d.id));});
  await check('sauvegarde réelle depuis interface',async()=>{await go('backup');const f=p.frameLocator('iframe:visible');await f.locator('[data-sauver]').click();await f.locator('[data-restaurer]').first().waitFor();assert((await api('backups.php')).sauvegardes.length>0);});
  await check('partage et accès visiteur sans édition',async()=>{await go('share');const f=p.frameLocator('iframe:visible');await f.locator('[name=mot]').fill('lien-test-'+width);await f.locator('form button[type=submit]').click();await f.locator('a.lien').waitFor();const l=(await api('lien.php')).lien;assert(l);const url=await f.locator('a.lien').getAttribute('href');assert.equal(url,base+'/?lien='+l);const guest=await contexte(browser,width);try{const g=await guest.newPage();await g.goto(url);await g.locator('form[data-entree=acces] [name=mot]').fill('lien-test-'+width);await g.locator('form[data-entree=acces] button').click();await g.locator('.jg-shell').waitFor();await g.goto(base+'/?lien='+l+'#p=persons');await g.locator('.pf-list-heading').waitFor();assert.equal(await g.locator('[data-pf-new]').count(),0);assert.equal(await g.getByText('Promotion FICTIVE',{exact:true}).count(),0);const r=await guest.request.post(base+'/api/modifier.php',{headers:{'X-Requested-With':'genea'},data:{operations:[]}});assert.equal(r.status(),401);assert.equal((await guest.request.get(base+'/api/entourage.php')).status(),401);}finally{await guest.close();}});
  await check('suppression personne avec sauvegarde',async()=>{assert(id);await fiche();await click('.pf-head-actions [data-pf-edit]');await click('[data-pf-supprimer]');await p.locator('[data-pf-form]').waitFor({state:'detached'});assert(!(await ged()).includes('0 '+id+' INDI'));const proche=(await api('entourage.php')).entourage.find(r=>r.prenom==='Proche'+width);assert(proche&&proche.liens[0].personne===null&&proche.liens[0].nomPersonne.includes(prenom));assert((await api('backups.php')).sauvegardes.some(s=>s.nom.includes('avant-suppression')));});
  await check('arbre et navigation vers les fiches',async()=>{await go('tree');const f=p.frameLocator('iframe:visible');await f.locator('.arbre-plan [data-noeud]').first().waitFor({state:'attached',timeout:45000});await f.locator('[data-voir]').click();assert.equal(await f.locator('.arbre-attente').count(),0);});
  await check('document : renommer, déplacer, corbeille et restaurer',async()=>{const doc=(await api('notes.php')).notes.find(n=>n.titre==='document'+width+'.png');assert(doc&&folderId);await go('media');await click(`[data-mx-file="n${doc.id}"]`);await click('[data-mx-rename-file]');await save(await form('[data-mx-form]',{name:'Renomme'+width+'.png'}));assert((await api('notes.php')).notes.some(n=>n.id==doc.id&&n.titre==='Renomme'+width+'.png'));await go('media');await click(`[data-mx-file="n${doc.id}"]`);await click('[data-mx-move-file]');await save(await form('[data-mx-form]',{destination:'note-'+folderId}));assert((await api('notes.php')).notes.some(n=>n.id==doc.id&&n.parent_id==folderId));await go('media');await click(`[data-mx-folder="note-${folderId}"]`);await click(`[data-mx-file="n${doc.id}"]`);await click('[data-mx-trash-file]');await p.waitForFunction(async id=>(await fetch('../api/classement.php').then(r=>r.json())).classement['n'+id]?.corbeille,doc.id);await go('media');if(!await p.locator('[data-mx-folder=trash]').first().isVisible())await p.locator('[data-mx-tree-toggle]').click();await click('[data-mx-folder=trash]');await click(`[data-mx-file="n${doc.id}"]`);await click('[data-mx-restore]');await p.waitForFunction(async id=>!(await fetch('../api/classement.php').then(r=>r.json())).classement['n'+id]?.corbeille,doc.id);});
  await check('export GEDCOM et ZIP depuis interface',async()=>{await go('import');const f=p.frameLocator('iframe:visible');for(const [sel,ext] of [['[data-ged]','.ged'],['[data-zip]','.zip']]){const [dl]=await Promise.all([p.waitForEvent('download'),f.locator(sel).click()]);assert(dl.suggestedFilename().endsWith(ext));assert.equal(await dl.failure(),null);}});
  await check('archive JigoGen entière : export puis import privé dans un nouvel arbre',async()=>{
    const sourceAvant=await api('tree.php'), notesAvant=await api('notes.php'), classementAvant=await api('classement.php'), suiviAvant=await api('suivi.php');
    await go('import');let f=p.frameLocator('iframe:visible');
    await f.locator('[data-ged]').waitFor();await f.locator('[data-zip]').waitFor();
    const [dl]=await Promise.all([p.waitForEvent('download'),f.locator('[data-zip-complet]').click()]);
    assert(dl.suggestedFilename().endsWith('.zip'));assert.equal(await dl.failure(),null);
    const archive={name:'arbre-jigogen.zip',mimeType:'application/zip',buffer:fs.readFileSync(await dl.path())};
    // Une archive native ne doit jamais pouvoir écraser l’arbre par le chemin d’import GEDCOM.
    await f.locator('#corps-importer input[type=file]').setInputFiles(archive);
    await f.locator('#message').filter({hasText:/archive.*JigoGen|archive complète/i}).waitFor();
    assert(await f.locator('[data-importer]').isDisabled());assert.deepEqual(await api('tree.php'),sourceAvant);
    const importer=f.locator('[data-import-complet]');
    await importer.locator('[name=nom]').fill('Copie complète recette '+width);
    await importer.locator('[name=fichier]').setInputFiles(archive);
    await importer.locator('button[type=submit]').click();
    const ouvrir=importer.locator('[data-arbre-importe]');
    try { await ouvrir.waitFor({timeout:20000}); }
    catch (e) { throw new Error('Résultat de l’import : '+await importer.locator('[data-import-complet-etat]').innerText().catch(()=>'(interface disparue)')+' ; '+e.message); }
    const id=Number(await ouvrir.getAttribute('data-arbre-importe'));assert(id>0&&id!==sourceAvant.user);
    const copie=await api('tree.php?arbre='+id);
    assert.equal(copie.gedcom,sourceAvant.gedcom);assert.equal(copie.user,id);
    const titres=d=>d.notes.map(n=>n.titre).sort();
    assert.deepEqual(titres(await api('notes.php?arbre='+id)),titres(notesAvant));
    const taches=d=>d.suivi.map(t=>[t.genre,t.titre,t.statut].join('|')).sort();
    const tachesCopie=taches(await api('suivi.php?arbre='+id));assert(taches(suiviAvant).every(t=>tachesCopie.includes(t)), 'toutes les recherches et tâches d’origine sont conservées');
    assert.deepEqual(await api('tree.php'),sourceAvant);assert.deepEqual(await api('notes.php'),notesAvant);assert.deepEqual(await api('classement.php'),classementAvant);
    await ouvrir.click();await p.waitForURL(new RegExp('arbre='+id));await p.locator('.jg-shell').waitFor();
    assert.equal(await p.evaluate(()=>V4.compteId),id);
    await go('home'); // l’arbre principal reste intact pour la suite de la recette.
  });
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
