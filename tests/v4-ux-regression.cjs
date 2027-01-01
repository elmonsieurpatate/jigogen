/* Régressions UX de la deuxième passe : vraies vues V4, données entièrement fictives. */
const {lancer,contexte,nom}=require('./navigateur.cjs');
const assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg','.jpg':'image/jpeg','.woff2':'font/woff2'};
const ged='0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 @I1@ INDI\n1 NAME Marie /TEST/\n1 SEX F\n0 @I2@ INDI\n1 NAME Henri /TEST/\n1 SEX M\n0 TRLR\n';
let loggedIn=true;
const serveur=http.createServer((q,r)=>{
 const u=new URL(q.url,'http://localhost'),f=path.resolve(root,'.'+u.pathname);
 if(u.pathname.startsWith('/api/')){
   const api=u.pathname.split('/').pop();let status=200,d={};
   if(q.method==='POST'){
     if(api==='logout.php')loggedIn=false;
     else {status=403;d={message:'Écritures désactivées'};}
   }else{
     const data={'me.php':{id:1,email:'test@example.invalid',admin:true},'tree.php':{user:1,gedcom:ged,version:1,filename:'test.ged',marque:{}},'vues.php':{vues:{}},'settings.php':{reglages:{moi:'@I1@'}},'media.php':{chemins:[]},'notes.php':{notes:[]},'classement.php':{classement:{}},'suivi.php':{suivi:[]}};
     d=data[api]??{};
     if(!loggedIn&&api==='me.php'){status=401;d={message:'Non connecté'};}
     if(!loggedIn&&api==='tree.php')d={public:true,gedcom:null};
   }
   r.writeHead(status,{'Content-Type':'application/json'});r.end(JSON.stringify(d));return;
 }
 const file=u.pathname==='/v4/audit-fixture.html'?path.join(root,'tests/fixtures/v4-browser.html'):fs.existsSync(f)&&fs.statSync(f).isDirectory()?path.join(f,'index.html'):f;
 if(!file.startsWith(root+'/')||!fs.existsSync(file)){r.writeHead(404);r.end();return;}
 r.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});r.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(ok=>serveur.listen(0,'127.0.0.1',ok));const browser=await lancer(), base='http://127.0.0.1:'+serveur.address().port+'/v4/';
 let count=0;
 async function scenario(titre,route,fn,{width=390,role='member',fixture=true}={}){
  const ctx=await contexte(browser,width),p=await ctx.newPage(),errors=[];p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>r.request().url().startsWith(base.split('/v4/')[0])?r.continue():r.abort());
  try{await p.goto(base+(fixture?'audit-fixture.html?role='+role:'')+'#p='+route);await p.locator('.jg-shell').waitFor();await fn(p);assert.deepEqual(errors,[]);count++;console.log(`OK ${nom} ${width} — ${titre}`);}finally{await ctx.close();}
 }
 try {
 const ecartsComposants=[];
 for(const width of [320,390,1280])try{await scenario('composants communs : fiche, accueil et documents','persons',async p=>{
   await p.getByRole('button',{name:'Ajouter à l’arbre',exact:true}).click();
   const fiche=p.locator('[data-pf-form]');
   assert(await fiche.evaluate(f=>f.classList.contains('ui-form')));
   const premier=fiche.locator('[name=first]'), nom=fiche.locator('[name=last]');
   const style=el=>el.evaluate(n=>{const s=getComputedStyle(n);return [s.borderRadius,s.borderColor,s.fontFamily,s.fontSize,s.minHeight];});
   assert.deepEqual(await style(premier),await style(nom));
   const soumettre=fiche.locator('button[type=submit]');
   assert(await soumettre.evaluate(n=>n.classList.contains('ui-button')));
   const actionStyle=await style(soumettre), fieldStyle=await style(premier);
   if(process.env.JIGO_UX_SCREENSHOTS){fs.mkdirSync(process.env.JIGO_UX_SCREENSHOTS,{recursive:true});await p.screenshot({path:path.join(process.env.JIGO_UX_SCREENSHOTS,`${nom}-composants-fiche-${width}.png`)});}
   await fiche.locator('[data-pf-cancel]').first().click();
   await p.locator('[data-pf-form]').waitFor({state:'detached'});
   await p.waitForFunction(()=>!history.state?.couche);
   await p.goto(new URL(p.url()).href.split('#')[0]+'#p=media');
   await p.locator('[data-mx-new-document]').first().click();
   const doc=p.locator('[data-mx-form=document]');
   assert(await doc.evaluate(f=>f.classList.contains('ui-form')));
   const titre=doc.locator('[name=name]');
   assert.deepEqual(await style(titre),fieldStyle);
   const actionDoc=doc.locator('button[type=submit]');
   assert(await actionDoc.evaluate(n=>n.classList.contains('ui-button')));
   assert.equal((await style(actionDoc))[0],actionStyle[0]);
   assert.equal(await p.locator('#jigo [style]').count(),0);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(process.env.JIGO_UX_SCREENSHOTS)await p.screenshot({path:path.join(process.env.JIGO_UX_SCREENSHOTS,`${nom}-composants-document-${width}.png`)});
 },{width});}catch(e){ecartsComposants.push(`${width} px : ${e.message}`);console.error('Composants',width,e);}
 await scenario('menu membre et sortie mobile','home',async p=>{await p.locator('#jigo-mobile-menu').click();assert.equal(await p.locator('[data-mobile-page=admin]').count(),0);assert(await p.locator('[data-mobile-page=account]').isVisible());assert(await p.locator('[data-mobile-sortir]').isVisible());});
 await scenario('menu membre bureau','home',async p=>{assert.equal(await p.locator('[data-page=admin]').count(),0);await p.locator('.jg-workspace').click();assert(await p.locator('.jg-menu [data-page=account]').isVisible());},{width:1280});

 for(const width of [390,1280])await scenario('dossiers de thèmes, six palettes sombres et persistance','home',async p=>{
   const bouton=p.locator('[data-menu=theme]'), clair=p.locator('[data-theme-group=light]'), sombre=p.locator('[data-theme-group=dark]');
   await bouton.click();
   assert(await p.locator('[data-choisir-theme=systeme]').isVisible());
   assert(await clair.locator('summary').isVisible());assert(await sombre.locator('summary').isVisible());
   assert.equal(await clair.locator('[data-choisir-theme]').count(),8);assert.equal(await sombre.locator('[data-choisir-theme]').count(),8);
   assert.equal(await clair.getAttribute('open'),null);assert.equal(await sombre.getAttribute('open'),null);
   await clair.locator('summary').click();await clair.locator('[data-choisir-theme=v8-atlas]').click();
   assert.equal(await p.locator('html').getAttribute('data-palette'),'v8-atlas');assert.equal(await p.locator('html').getAttribute('data-theme'),'light');
   const palettes=[['v4-graphite','#101318','#65d5c5'],['v4-ardoise','#15181d','#82b1ff'],['v4-minuit','#0c1424','#64cefa'],['v4-foret','#101915','#8ce6a7'],['v4-carbone','#111111','#f5ce80'],['v4-terre-brulee','#191412','#f2a38a']];
   for(const [id,fond,accent] of palettes){
     await bouton.click();await sombre.locator('summary').click();await sombre.locator('[data-choisir-theme='+id+']').click();
     assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');assert.equal(await p.locator('html').getAttribute('data-palette'),id);
     assert.deepEqual(await p.locator('html').evaluate(e=>{const s=getComputedStyle(e);return ['--c-fond','--c-accent'].map(k=>s.getPropertyValue(k).trim().toLowerCase());}),[fond,accent]);
   }
   await p.reload();await p.locator('.jg-shell').waitFor();assert.equal(await p.locator('html').getAttribute('data-palette'),'v4-terre-brulee');
   await bouton.click();await sombre.locator('summary').click();assert.equal(await sombre.locator('[data-choisir-theme=v4-terre-brulee]').getAttribute('aria-pressed'),'true');
   await sombre.locator('[data-choisir-theme=sombre]').click();assert.equal(await p.locator('html').getAttribute('data-palette'),null);assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');
 },{width,fixture:false});
 for(const width of [390,1280])await scenario('deux explorateurs avec classement commun','research',async p=>{
   await p.evaluate(()=>{V4.suivi.push({id:100,genre:'dossier',titre:'Dossier secondaire',details:'Détail',statut:'en_cours',parent_id:null,personne:null},{id:101,genre:'piste',titre:'Piste fictive',details:'À contrôler',statut:'a_faire',parent_id:100,personne:null},{id:102,genre:'tache',titre:'Tâche secondaire',details:'Document fictif',statut:'a_faire',parent_id:100,personne:null});V4redessiner();});
   const tree=p.locator('.sv-explorer-sidebar'),main=p.locator('.sv-explorer-main');
   const montrerArbre=async()=>{if(width===390&&!await tree.locator('details').evaluate(e=>e.open))await tree.locator('summary').click();};
   await montrerArbre();
   assert.equal(await tree.locator('[data-sv-expand=root]').getAttribute('aria-expanded'),'true');
   await tree.locator('[data-sv-expand=root]').click();assert.equal(await tree.locator('[data-sv-nav=d-100]').count(),0);
   await tree.locator('[data-sv-expand=root]').click();assert(await tree.locator('[data-sv-nav=d-100]').isVisible());
   assert.equal(await main.locator('.sv-carpeta').count(),2);
   await tree.locator('[data-sv-nav=d-100]').click();assert(await main.locator('[data-sv-ouvrir="101"]').isVisible());assert.equal(await main.locator('[data-sv-ouvrir="102"],[data-sv-cocher]').count(),0);
   await montrerArbre();await tree.locator('[data-sv-nav=d-1]').click();
   await p.goBack();await main.locator('[data-sv-ouvrir="101"]').waitFor();
   await main.locator('[data-sv-recherche]').fill('introuvable');assert.equal(await main.locator('[data-sv-ouvrir="101"]').count(),0);await main.locator('[data-sv-recherche]').fill('');assert(await main.locator('[data-sv-ouvrir="101"]').isVisible());
   await p.locator('.jg-espace-tabs [data-page=tasks]').click();await main.locator('[data-sv-faites]').first().waitFor();
   await montrerArbre();await tree.locator('[data-sv-nav=d-100]').click();assert(await main.locator('[data-sv-cocher="102"]').isVisible());assert.equal(await main.locator('[data-sv-ouvrir="101"]').count(),0);
   await montrerArbre();await tree.locator('[data-sv-nav=d-1]').click();assert(await main.locator('[data-sv-cocher="2"]').isVisible());
   assert.match(new URL(p.url()).hash,/f=d-1/);await p.reload();await p.locator('.jg-shell').waitFor();assert(await main.locator('[data-sv-cocher="2"]').isVisible());
   assert.equal(await p.locator('.jg-espace-tabs [data-page=tasks]').count(),1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 },{width});

 for(const width of [390,1280])await scenario('entourage hors arbre, fiche, preuves et médias','persons&q=%40I1%40&t=entourage',async p=>{
   const initial=await p.evaluate(()=>V4.ids.length);
   await p.locator('[data-ent-ajouter]').click();
   await p.locator('[data-ent-form] [name=prenom]').fill('Jeanne');
   await p.locator('[data-ent-form] [name=nom]').fill('TEST HORS ARBRE');
   await p.locator('[data-ent-form] [name=type]').selectOption('voisin');
   await p.locator('[data-ent-form] [name=date]').fill('1866');
   await p.locator('[data-ent-form] details').last().locator('summary').click();
   await p.locator('[data-ent-form] [name=media]').selectOption('@O1@');
   await p.locator('[data-ent-form] button[type=submit]').click();
   await p.locator('.pf-heading').getByText('Jeanne TEST HORS ARBRE',{exact:true}).waitFor();
   assert.equal(await p.evaluate(()=>V4.ids.length),initial+1);assert(await p.locator('.pf-categorie-ent').isVisible());
   await p.locator('[role=tab][data-person-tab=entourage]').click();
   assert.match(await p.locator('.ent-relations-directes .ent-observation').innerText(),/Jeanne.*serait voisin\(e\) de.*Marie.*1866/s);
   assert.match(await p.locator('.ent-relations-directes .ent-observation [data-ent-media]').getAttribute('aria-label'),/Acte numéro 98/);
   assert.equal(await p.evaluate(()=>V4.ids.length),initial+1);
   await p.evaluate(()=>V4ouvrir(0,'media'));
   assert.match(await p.locator('.ent-medias').innerText(),/1 personne/);
   await p.locator('.ent-medias [data-person-tab=entourage]').click();
   assert.match(await p.locator('.ent-relations-directes').innerText(),/Jeanne TEST HORS ARBRE/);
   await p.locator('.ent-ensemble > summary').click();await p.locator('.ent-carte > summary').click();assert.match(await p.locator('.ent-centre').innerText(),/Marie/);assert.match(await p.locator('.ent-ensemble .ent-branche').innerText(),/Jeanne.*serait voisin\(e\) de.*Marie/s);
   await p.locator('.ent-ensemble > summary').click();
   await p.locator('.ent-relations-directes [data-ent-ouvrir]').first().click();
   await p.locator('.pf-heading').getByText('Jeanne TEST HORS ARBRE',{exact:true}).waitFor();
   assert.equal(await p.locator('.jg-modal').count(),0);
   await p.locator('.pf-head-actions [data-pf-edit]').click();
   await p.locator('[data-pf-form] [name=occupation]').fill('Cultivatrice');
   await p.locator('[data-pf-form] [name=situation]').selectOption('veuf');
   await p.locator('[data-pf-form] button[type=submit]').click();
   await p.locator('[data-pf-form]').waitFor({state:'detached'});
   assert.match(await p.locator('.pf-overview').innerText(),/Cultivatrice/);assert.match(await p.locator('.pf-overview').innerText(),/Veuf/);
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.screenshot({path:path.join(d,nom+'-entourage-'+width+'.png')});}
   await p.locator('[data-menu=recherche]').click();await p.locator('[data-global]').fill('TEST HORS ARBRE');
   assert(await p.locator('.jg-menu [data-person]').isVisible());
 },{width});

 for(const width of [390,1280])await scenario('chronologie commune : famille, entourage, dates et preuves','persons&q=%40I1%40&t=entourage',async p=>{
   await p.evaluate(()=>{
     const ev=(id,type,date,certainty='Prouvée',source='')=>({id,type,date,place:'Commune fictive',certainty,source});
     V4.personnes[0].events=[ev('a','Naissance','1838-01-06'),ev('m','Mariage','1866-10-01')];
     V4.personnes[1].sex='Homme';V4.personnes[1].events=[ev('b','Décès','1866-02-13')];
     V4.personnes[2].events=[ev('c','Naissance','1866-01-19')];V4.liens.push({type:'parent',a:0,b:2,certainty:'Prouvée'});
     V4.catalogueSources=[{id:'@S9@',title:'Recensement témoin',mediaIds:['@O1@'],transcription:'Ligne de transcription fictive très longue\n'.repeat(500)}];
     V4.entourage=[
       {id:1,prenom:'Jeanne',nom:'TEST',liens:[
          {personne:'@I1@',type:'domestique',date:'1866-08-06',certitude:'atteste',source:'@S9@'},
          {personne:'@I1@',type:'voisin',date:'vers 1866',certitude:'probable'},
          {personne:'@I1@',type:'temoin',date:'',certitude:'a_verifier'}]},
       {id:2,prenom:'Jean',nom:'TEST',liens:[{personne:'@I1@',type:'cohabitant',date:'entre 1866 et 1867',certitude:'atteste'},{proche:1,type:'conjoint',date:'1866-12-01',certitude:'atteste'}]},
     ];
     V4redessiner();
   });
   await p.locator('.ent-ensemble > summary').click();
   const frise=p.locator('.ent-frise'),carte=p.locator('.ent-carte');
   const signe=async d=>d.locator(':scope > summary').evaluate(e=>getComputedStyle(e,'::after').content);
   assert.match(await signe(frise),/\+/);assert.match(await signe(carte),/\+/);
   await frise.locator(':scope > summary').click();assert.match(await signe(frise),/−/);
   assert.equal(await carte.getAttribute('open'),null);
   await carte.locator(':scope > summary').click();assert.match(await signe(carte),/−/);
   await carte.locator(':scope > summary').click();assert.match(await signe(carte),/\+/);assert.notEqual(await frise.getAttribute('open'),null);
   const annee=frise.locator('.ent-frise-annee').filter({has:p.locator('h4',{hasText:'1866'})});
   const lignes=await annee.locator('.ent-frise-row').allTextContents();
   assert.match(lignes[0],/1866-01-19.*Naissance.*Enfant/s);
   assert.match(lignes[1],/1866-02-13.*Décès.*Père/s);
   assert.match(lignes[2],/1866-08-06.*Jeanne.*est domestique chez.*Marie.*Attesté/s);
   assert.match(lignes[3],/1866-10-01.*Mariage/s);
   assert.equal(lignes.length,6);
   assert.match(lignes[4],/vers 1866.*Jeanne.*serait voisin\(e\) de.*Marie.*Probable/s);
   assert.match(lignes[5],/entre 1866 et 1867.*Jean.*vit dans le même foyer que.*Marie/s);
   assert.doesNotMatch(await frise.innerText(),/Jean TEST est en couple avec Jeanne TEST/);
   const interne=p.locator('.ent-frise-interne');assert.equal(await interne.getAttribute('open'),null);
   await interne.locator(':scope > summary').click();assert.match(await interne.innerText(),/1866-12-01.*Jean TEST est en couple avec Jeanne TEST/s);
   await interne.locator(':scope > summary').click();
   assert.equal(await frise.locator('.ent-hypothese').filter({hasText:'voisin(e)'}).count(),1);
   assert(await frise.locator('[data-ent-source="@S9@"]').isVisible());
   const sans=frise.locator('details').filter({has:p.locator('summary',{hasText:'Dates inconnues'})}).last();
   await sans.locator('summary').first().click();assert.match(await sans.innerText(),/Jeanne.*serait témoin pour.*Marie/s);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.screenshot({path:path.join(d,nom+'-entourage-frise-'+width+'.png')});}
   const btn=frise.locator('[data-ent-source="@S9@"]');
   // scrollIntoViewIfNeeded peut laisser la cible sous l’en-tête sticky.
   // Positionner le bouton comme un utilisateur avant de mémoriser le scroll.
   await btn.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
   await p.waitForFunction(()=>{const e=document.querySelector('.ent-frise [data-ent-source="@S9@"]');const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));});
   const adresse=p.url(),position=await p.evaluate(()=>scrollY);assert(position>0);
   await btn.click();const dialogue=p.locator('.ent-consultation[open]');assert.match(await dialogue.innerText(),/Recensement témoin/);
   const corps=dialogue.locator('.ent-consultation-corps');
   assert(await corps.evaluate(e=>e.scrollHeight>e.clientHeight+100));await corps.evaluate(e=>e.scrollTop=e.scrollHeight);
   assert(await corps.evaluate(e=>e.scrollTop>100));
   assert.equal(await dialogue.locator('[data-ent-voir-scan]').count(),1);assert(await dialogue.locator('[data-ent-voir-scan="o@O1@"]').isVisible());
   await dialogue.locator('[data-ent-voir-scan="o@O1@"]').click();assert.match(await dialogue.innerText(),/Acte numéro 98/);
   await dialogue.locator('[data-ent-preuve-retour]').click();assert.match(await dialogue.innerText(),/Recensement témoin/);
   await dialogue.locator('header [data-ent-preuve-fermer]').click();
   await dialogue.waitFor({state:'detached'});
   await p.waitForFunction(y=>Math.abs(scrollY-y)<3,position);
   assert.equal(p.url(),adresse);assert.notEqual(await frise.getAttribute('open'),null);assert.equal(await carte.getAttribute('open'),null);

 },{width});

 for(const width of [320,390,1280])await scenario('liens directionnels et fusion sans perte de preuves','persons&q=%40I1%40&t=entourage',async p=>{
   await p.evaluate(()=>{
     V4.catalogueSources=[{id:'@S9@',title:'Acte de naissance fictif'}];
     V4.personnes[2].sex='Femme';V4.personnes[2].events=[{id:'s',type:'Naissance',date:'1832-04-02',certainty:'Prouvée',source:'@S9@',details:'Détail de l’acte'}];
     V4.personnes[1].events=[{id:'c',type:'Naissance',date:'1810-01-02',certainty:'Prouvée',source:'@S9@'}];
     V4.entourage=[
       {id:1,prenom:'Anne',nom:'TEST',naissance:'2 avril 1832',integration:{personne:'@I3@'},liens:[{personne:'@I1@',type:'frere_soeur',date:'1832-04-02',certitude:'atteste',source:'@S9@',media:'@O1@',notes:'Note de fratrie'}]},
       {id:2,prenom:'Jean',nom:'TEST',liens:[{personne:'@I1@',type:'domestique',date:'1861',certitude:'atteste'},{proche:1,type:'enfant',date:'1861',certitude:'a_verifier'}]},
       {id:3,prenom:'Pierre',nom:'TEST',naissance:'1811-01-02',integration:{personne:'@I2@'},liens:[{personne:'@I1@',type:'parent',date:'',certitude:'probable'}]},
     ];
     V4redessiner();
   });
   await p.locator('.ent-ensemble > summary').click();await p.locator('.ent-frise > summary').click();
   const frise=p.locator('.ent-frise'),fusion=frise.locator('.ent-frise-row').filter({hasText:'Naissance de Anne TEST'});
   assert.equal(await fusion.count(),1);
   assert.match(await fusion.innerText(),/Anne TEST.*est la sœur de.*Marie.*Prouvée/s);
   assert.doesNotMatch(await fusion.innerText(),/Fiche de recherche · à vérifier/);
   assert.equal(await fusion.locator('[data-ent-source="@S9@"]').count(),1);
   assert.equal(await fusion.locator('[data-ent-media]').count(),1);
   await fusion.locator('.ent-frise-note summary').click();assert.match(await fusion.innerText(),/Détail de l’acte.*Note de fratrie/s);
   const rows=frise.locator('.ent-frise-row');assert.equal(await rows.filter({hasText:'Naissance de Pierre TEST'}).count(),2);
   assert.match(await rows.filter({hasText:'Date de la fiche de recherche différente'}).innerText(),/1811.*à contrôler/s);
   const suite=frise.locator('details').filter({has:p.locator('summary',{hasText:'Afficher la suite'})}).last();
   if(await suite.count())await suite.locator('summary').first().click();
   assert.match(await frise.innerText(),/Jean TEST est domestique chez Marie/s);
   assert.doesNotMatch(await frise.innerText(),/Jean TEST serait l’enfant d’Anne TEST/s);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await p.locator('.ent-carte > summary').click();assert.doesNotMatch(await p.locator('.ent-carte').innerText(),/Jean TEST serait l’enfant d’Anne TEST/s);await p.locator('.ent-frise-interne > summary').click();assert.match(await p.locator('.ent-frise-interne').innerText(),/Jean TEST serait l’enfant d’Anne TEST/s);
   const scan=fusion.locator('[data-ent-media]');await scan.evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForFunction(()=>!history.state?.couche&&history.state?.v4?.scrollY===scrollY);const avant=p.url(),y=await p.evaluate(()=>scrollY);
   assert((await scan.boundingBox()).y>=60,'le bouton doit être réellement cliquable, sous l’en-tête fixe');
   await scan.click();const doc=p.locator('.ent-consultation[open]');await doc.waitFor();assert.match(await doc.innerText(),/Acte numéro 98/);
   await doc.locator('header [data-ent-preuve-fermer]').click();await doc.waitFor({state:'detached'});
   await p.waitForFunction(pos=>Math.abs(scrollY-pos)<3,y);assert.equal(p.url(),avant);assert.notEqual(await frise.getAttribute('open'),null);
   const nomLie=fusion.locator('[data-ent-ouvrir="1"]').first();await nomLie.evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForFunction(()=>!history.state?.couche&&history.state?.v4?.scrollY===scrollY);const yFiche=await p.evaluate(()=>scrollY);await nomLie.click();
   await p.waitForURL(/q=%40I3%40/);assert.equal(await p.locator('.jg-modal').count(),0);
   await p.locator('[role=tab][data-person-tab=entourage]').click();
   assert.match(await p.locator('.ent-relations-directes').innerText(),/Anne TEST est la sœur de Marie/s);
   assert.match(await p.locator('.ent-relations-directes [data-ent-media]').first().getAttribute('aria-label'),/Voir le scan/);
   await p.goBack();await p.goBack();await p.waitForURL(/q=%40I1%40/);await p.waitForFunction(y=>Math.abs(scrollY-y)<3,yFiche);
   assert.notEqual(await p.locator('.ent-ensemble').getAttribute('open'),null);assert.notEqual(await frise.getAttribute('open'),null);assert.notEqual(await p.locator('.ent-frise-interne').getAttribute('open'),null);assert.notEqual(await p.locator('.ent-carte').getAttribute('open'),null);assert.notEqual(await fusion.locator('.ent-frise-note').getAttribute('open'),null);
   assert.equal(await p.locator('.jg-modal').count(),0);
 },{width});

 for(const width of [320,390,1280])await scenario('créer preuve depuis Entourage sans perdre le brouillon','persons&q=%40I1%40&t=entourage',async p=>{
   await p.locator('[data-ent-ajouter]').click();const f=p.locator('[data-ent-form]');
   await f.locator('[name=prenom]').fill('Jeanne');await f.locator('[name=nom]').fill('TEST AUTONOME');
   await f.locator('[name=date]').fill('1861');await f.locator('[name=type]').selectOption('domestique');
   await f.locator('details').last().locator('summary').click();await f.locator('[name=lieu]').fill('Un lieu conservé');
   await f.locator('[name=lien-notes]').fill('Une note conservée');
   await f.locator('[data-ent-creer-preuve="source"]').click();
   let dlg=p.locator('.ent-creation-preuve[open]');await dlg.waitFor();
   await dlg.locator('[name=titre]').fill('Source fictive');await dlg.locator('[name=cote]').fill('Vue 12');
   await dlg.locator('[name=scan]').setInputFiles({name:'image-test.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')});
   const overflow=await dlg.locator('.ent-consultation-corps').evaluate(e=>({w:e.clientWidth,scroll:e.scrollWidth,off:[...e.querySelectorAll('*')].filter(n=>n.getBoundingClientRect().right>e.getBoundingClientRect().right+1).map(n=>n.tagName+':'+n.className)}));assert(overflow.scroll<=overflow.w+1,JSON.stringify(overflow));
   await dlg.locator('button[type=submit]').click();await dlg.waitFor({state:'detached'});
   assert.equal(await f.locator('[name=prenom]').inputValue(),'Jeanne');assert.equal(await f.locator('[name=date]').inputValue(),'1861');
   assert.equal(await f.locator('[name=lieu]').inputValue(),'Un lieu conservé');assert.equal(await f.locator('[name=lien-notes]').inputValue(),'Une note conservée');
   assert.equal(await f.locator('[name=source]').inputValue(),'@S99@');assert.equal(await f.locator('[name=media]').inputValue(),'@O99@');
   assert.match(await f.locator('[data-ent-preuve-selection="source"]').innerText(),/Source fictive.*image-test.png/s);
   assert.match(await f.locator('[data-ent-direction]').innerText(),/Jeanne TEST AUTONOME serait domestique chez Marie/);
   await f.locator('[data-ent-creer-preuve="source"]').click();dlg=p.locator('.ent-creation-preuve[open]');assert.equal(await dlg.locator('[name=source]').inputValue(),'@S99@');assert(await dlg.locator('[name=titre]').isDisabled());
   await dlg.locator('header [data-ent-preuve-annuler]').click();await dlg.waitFor({state:'detached'});assert.equal(await f.locator('[name=source]').inputValue(),'@S99@');
   await f.locator('button[type=submit]').click();await p.locator('.pf-heading').getByText('Jeanne TEST AUTONOME',{exact:true}).waitFor();await p.locator('[role=tab][data-person-tab=entourage]').click();
   assert.match(await p.locator('.ent-relations-directes .ent-observation').innerText(),/domestique chez Marie/);
   assert.equal(await p.locator('.ent-relations-directes .ent-observation [data-ent-source="@S99@"]').count(),1);
   assert.equal(await p.locator('.ent-relations-directes .ent-observation [data-ent-media="o@O99@"]').count(),1);
 },{width});

 for(const width of [320,390,1280])await scenario('menu Ajouter : même fiche hors arbre et relations réciproques multiples','home',async p=>{
   await p.locator('[data-menu=nouveau]').filter({visible:true}).first().click();
   assert(await p.locator('[data-create-person]').isVisible());await p.locator('[data-create-entourage]').click();
   const f=p.locator('[data-pf-form]');await f.waitFor();assert.equal(await f.locator('[name=categorie]').inputValue(),'entourage');
   await f.locator('[name=first]').fill('Autonome');await f.locator('[name=last]').fill('TEST CATÉGORIE');await f.locator('[name=occupation]').fill('Journalière');
   await f.locator('button[type=submit]').click();await p.locator('.pf-heading').getByText('Autonome TEST CATÉGORIE',{exact:true}).waitFor();assert(await p.locator('.pf-categorie-ent').isVisible());
   assert(await p.locator('[role=tab][data-person-tab=media]').isVisible());await p.locator('[role=tab][data-person-tab=entourage]').click();
   assert.match(await p.locator('.ent-panel').innerText(),/Aucune personne liée/);
   await p.locator('[data-ent-lier-personne]').click();const lie=p.locator('[data-ent-form]');
   await lie.locator('[data-choix-texte]').fill('Inconnu');await lie.locator('[data-choisir="1"]').click();
   await lie.locator('[data-choix-texte]').fill('Marie Anne');await lie.locator('[data-choisir="0"]').click();
   await lie.locator('[name=type]').selectOption('voisin');await lie.locator('[name=date]').fill('1861');await lie.locator('button[type=submit]').click();await lie.waitFor({state:'detached'});
   assert.equal(await p.locator('.ent-relations-directes article').count(),2);
   const id=await p.evaluate(()=>V4.ids[V4.personnes.findIndex(q=>q.first==='Autonome')]);
   for(const i of [0,1]){await p.evaluate(i=>V4ouvrir(i,'entourage'),i);assert.equal(await p.locator('.ent-relations-directes article').count(),1);assert.match(await p.locator('.ent-relations-directes').innerText(),/Autonome TEST CATÉGORIE/);}
   await p.evaluate(id=>V4ouvrir(V4.ids.indexOf(id),'entourage'),id);p.once('dialog',d=>d.accept());await p.locator('.ent-relations-directes [data-ent-retirer-ref]').first().click();await p.waitForFunction(()=>document.querySelectorAll('.ent-relations-directes article').length===1);
 },{width});
 for(const width of [320,390,1280])await scenario('catégorie réversible : fiche et liste, mêmes identifiants','persons&q=%40I2%40&t=profile',async p=>{
   p.on('dialog',d=>d.accept());
   const onglets=await p.locator('.pf-tabs [role=tab]').allTextContents();
   await p.locator('.pf-head-actions [data-pf-edit]').click();const form=p.locator('[data-pf-form]');
   assert.equal(await form.locator('[name=categorie]').inputValue(),'famille');
   await form.locator('[name=categorie]').selectOption('entourage');await form.locator('button[type=submit]').click();await p.locator('.pf-categorie-ent').waitFor();
   assert(await p.locator('[data-pf-tree]').isDisabled());assert.deepEqual(await p.locator('.pf-tabs [role=tab]').allTextContents(),onglets);
   assert.equal(await p.locator('.pf-heading').getByText('Dossier de recherche',{exact:true}).count(),0);
   assert.equal(await p.locator('.pf-heading h1').innerText(),'Inconnu');assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await p.evaluate(()=>V4aller('persons'));await p.locator('[data-pf-categorie]').selectOption('entourage');
   assert.equal(await p.locator('.pf-table tbody tr').count(),1);assert.match(await p.locator('.pf-table tbody').innerText(),/Inconnu.*Entourage/s);
   await p.locator('.pf-table [data-person]').first().click();await p.locator('.pf-head-actions [data-pf-edit]').click();
   assert.equal(await form.locator('[name=categorie]').inputValue(),'entourage');
   await form.locator('[name=categorie]').selectOption('famille');await form.locator('button[type=submit]').click();await p.locator('.pf-head-status .pf-categorie:not(.pf-categorie-ent)').waitFor();
   assert.equal(await p.locator('.pf-heading h1').innerText(),'Inconnu');assert.equal(await p.evaluate(()=>V4.ids[1]),'@I2@');
   assert.equal(await p.locator('[data-pf-tree]').count(),1);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 },{width});
 await scenario('connexion visiteur et avatar lecture seule','persons&q=%40I1%40&t=profile',async p=>{assert.equal(await p.locator('[data-pf-photo],[data-pf-edit]').count(),0);await p.locator('#jigo-mobile-menu').click();assert(await p.locator('a[href="?connexion=1"]').isVisible());},{role:'visitor'});
 await scenario('recherche globale et détail média','home',async p=>{await p.locator('.jg-search').click();await p.locator('[data-global]').fill('introuvable par titre');const hit=p.locator('[data-global-media="o@O2@"]');assert(await hit.isVisible());await hit.click();assert(await p.locator('.mx-inspector').isVisible());assert.match(await p.locator('.mx-inspector h3').innerText(),/Référence avec source/);});
 await scenario('recherche aucun résultat et bouton nommé','home',async p=>{assert.equal(await p.locator('.jg-top [data-menu=nouveau]').getAttribute('aria-label'),'Nouveau');await p.locator('.jg-search').click();await p.locator('[data-global]').fill('zzzzzz');assert.match(await p.locator('.jg-menu-resultats [role=status]').innerText(),/Aucun résultat/);});
 await scenario('brouillon protégé et focus rendu','persons&q=%40I1%40&t=profile',async p=>{const ouvrir=p.locator('.pf-head-actions [data-pf-edit]');await ouvrir.click();const champ=p.locator('[name=occupation]');await champ.fill('Brouillon test');await p.keyboard.press('Control+k');assert.equal(await champ.inputValue(),'Brouillon test');assert.equal(await p.locator('.jg-menu').count(),0);p.once('dialog',d=>d.dismiss());await p.keyboard.press('Escape');assert.equal(await champ.inputValue(),'Brouillon test');p.once('dialog',d=>d.accept());await p.keyboard.press('Escape');await p.locator('.jg-modal').waitFor({state:'detached'});await p.waitForTimeout(100);assert.equal(await ouvrir.evaluate(e=>document.activeElement===e),true);});
 await scenario('sélecteur homonymes, clavier et Escape','persons&q=%40I2%40&t=family',async p=>{await p.locator('[data-pf-link=partner]').click();const champ=p.locator('[data-choix-texte]');await champ.fill('Marie');const options=p.locator('[data-choisir]');assert.equal(await options.count(),2);await champ.press('Enter');assert.equal(await p.locator('select[name=target]').inputValue(),'');await champ.press('ArrowDown');await champ.press('ArrowDown');assert.match(await p.locator('[data-choisir][aria-selected=true]').innerText(),/1900/);await champ.press('Enter');assert.equal(await p.locator('select[name=target]').inputValue(),'2');await champ.click();await champ.fill('Marie');await champ.press('Escape');assert.equal(await p.locator('.jg-modal').count(),1);assert.equal(await champ.getAttribute('aria-expanded'),'false');});
 await scenario('identité stable après relecture','persons&q=%40I2%40&t=profile',async p=>{assert.equal(await p.locator('.pf-heading h1').innerText(),'Inconnu');await p.evaluate(()=>{const anciensIds=[...V4.ids];dispatchEvent(new CustomEvent('v4-avant-relecture',{detail:{anciensIds}}));V4.personnes.splice(0,1);V4.ids.splice(0,1);dispatchEvent(new CustomEvent('v4-relu',{detail:{anciensIds}}));V4redessiner();});assert.equal(await p.locator('.pf-heading h1').innerText(),'Inconnu');assert.match(new URL(p.url()).hash,/%40I2%40/);});
 await scenario('onglet invalide restauré','persons&q=%40I1%40&t=foobar',async p=>{assert.equal(await p.locator('[role=tab][aria-selected=true]').getAttribute('data-person-tab'),'profile');assert(await p.locator('.pf-card').count()>0);});
 for(const width of [390,1280])await scenario('classement automatique par personne, acte partagé','persons&q=%40I1%40&t=media',async p=>{
   await p.evaluate(()=>{V4.fichiers.find(x=>x.id==='o@O1@').people.push(1);dispatchEvent(new Event('v4-relu'));V4redessiner();});
   const main=p.locator('.mx-main');const naissance=main.locator('[data-mx-folder="person-@I1@:actes"]');
   assert(await naissance.isVisible());assert.match(await naissance.innerText(),/Actes/);
   await naissance.click();assert.equal(await main.locator('[data-mx-file="o@O1@"]').count(),0);
   await main.locator('[data-mx-folder="person-@I1@:naissance"]').click();
   assert.equal(await main.locator('[data-mx-file="o@O1@"]').count(),1);
   assert.equal(await main.locator('[data-mx-file="n2"]').count(),0);
   await p.locator('[data-mx-file="o@O1@"]').click();assert(await p.locator('.mx-inspector').isVisible());
   assert.match(await p.locator('.mx-file-details').innerText(),/Inconnu/);
   await p.locator('[data-mx-close]').click();
   // Fermer l’inspecteur recule dans history : attendre la fin du retour
   // avant d’ouvrir un autre écran (notamment dans Firefox).
   await p.locator('.mx-inspector').waitFor({state:'detached'});
   await p.waitForFunction(()=>!new URLSearchParams(location.hash.slice(1)).has('d'));
   await p.goto(new URL(p.url()).href.split('#')[0]+'#p=media');
   await p.locator('.mx-main [data-mx-folder=people]').waitFor();
   await p.evaluate(()=>{V4.fichiers.find(x=>x.id==='o@O1@').people.push(1);dispatchEvent(new Event('v4-relu'));V4redessiner();});
   await p.locator('.mx-main [data-mx-folder=people]').click();
   await p.locator('.mx-main [data-mx-folder="person-@I2@"]').click();
   await p.locator('.mx-main [data-mx-folder="person-@I2@:actes"]').click();
   await p.locator('.mx-main [data-mx-folder="person-@I2@:naissance"]').click();
   assert.equal(await p.locator('.mx-main [data-mx-file="o@O1@"]').count(),1);
   assert.equal(await p.evaluate(()=>V4.fichiers.filter(f=>f.id==='o@O1@').length),1);
   assert.deepEqual(await p.evaluate(()=>auditCalls),[]);
 },{width});
 for(const width of [390,1280])await scenario('restauration des dossiers historiques et personnalisés','persons&q=%40I1%40&t=media',async p=>{
   await p.evaluate(()=>{
     V4.dossiers.push({id:'note-998',name:'Mon dossier conservé',parent:'person-@I1@:pistes-naissance',note:998});
     V4.fichiers.push({id:'n999',name:'Mon texte conservé',folder:'note-998',kind:'note',format:'Texte',body:'Texte intact',people:[]});
     dispatchEvent(new Event('v4-relu'));V4redessiner();
   });
   const main=p.locator('.mx-main');
   await main.locator('[data-mx-folder="person-@I1@:pistes"]').click();
   await main.locator('[data-mx-folder="person-@I1@:pistes-naissance"]').click();
   assert.equal(await main.locator('[data-mx-file="n999"]').count(),0);
   await main.locator('[data-mx-folder="note-998"]').click();
   assert.equal(await main.locator('[data-mx-file="n999"]').count(),1);
   await main.locator('[data-mx-file="n999"]').click();
   assert.match(await p.locator('[data-mx-editor]').innerText(),/Texte intact/);
   assert.equal(await p.evaluate(()=>V4.fichiers.filter(f=>f.id==='n999').length),1);
   assert.deepEqual(await p.evaluate(()=>auditCalls),[]);
 },{width});
 for(const width of [320,390,1280])await scenario('sources comptées et affichées comme les autres documents','persons&q=%40I1%40&t=media',async p=>{
   await p.evaluate(()=>{V4.catalogueSources=Array.from({length:6},(_,i)=>({id:'@S'+(910+i)+'@',title:'Source commune '+i,notes:'Référence conservée'}));
     for(const [i,s] of V4.catalogueSources.entries()){V4.personnes[0].sources.push({id:'c'+i,ref:s.id,title:s.title,reference:'Vue '+i});V4.fichiers.push({id:'s'+s.id,source:s.id,folder:'sources-catalogue',kind:'source',name:s.title,format:'Source',people:[0],texte:'Transcription '+i});}dispatchEvent(new Event('v4-relu'));V4redessiner();});
   const main=p.locator('.mx-main');const folder=main.locator('[data-mx-folder="sources-person-@I1@"]');assert.match(await folder.innerText(),/7 documents/);assert.doesNotMatch(await folder.innerText(),/0 fichiers/);
   await folder.click();await main.locator('[data-mx-view=list]').click();assert.equal(await main.locator('.mx-file-row [data-source-catalogue]').count(),6);assert.match(await main.locator('.mx-list-heading').first().innerText(),/7 documents/);
   const doc=main.locator('[data-source-catalogue="@S910@"]');await doc.click();assert.match(await p.locator('.jg-modal').innerText(),/Référence conservée/);assert.equal(await p.locator('.jg-modal [data-person-source]').count(),1);await p.locator('.jg-modal header [data-acte-fermer]').click();
   await main.locator('[data-mx-view=grid]').click();assert.equal(await main.locator('.mx-grid [data-source-catalogue]').count(),6);assert.equal(await main.locator('[data-source-catalogue="@S910@"]').count(),1);
   await main.locator('[data-mx-contenu=tous]').click();assert.equal(await main.locator('[data-mx-file="s@S910@"]').count(),1);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 },{width});
 for(const width of [390,1280])await scenario('Sources et Notes réunies dans Documents sans duplication','media',async p=>{
   await p.evaluate(()=>{
     V4.catalogueSources=[{id:'@S88@',title:'Registre commun TEST',notes:'Note source intacte',transcription:'Transcription source intacte',mediaIds:['@O1@']},{id:'@S89@',title:'Registre non cité TEST'}];
     V4.personnes[0].sources.push({id:'c88a',ref:'@S88@',title:'Registre commun TEST',reference:'Vue 1'});
     V4.personnes[1].sources.push({id:'c88b',ref:'@S88@',title:'Registre commun TEST',reference:'Vue 2'});
     V4.fichiers.push({id:'n988',folder:'person-@I1@:notes',name:'Note personnelle TEST',kind:'note',format:'Texte',body:'Texte personnel intact',people:[0]});
     dispatchEvent(new Event('v4-relu'));V4redessiner();
   });
   const main=p.locator('.mx-main');
   await main.locator('[data-mx-folder="sources-catalogue"]').click();
   assert.equal(await main.locator('[data-source-catalogue="@S88@"]').count(),1);
   assert.equal(await main.locator('[data-source-catalogue="@S89@"]').count(),1);
   await main.locator('[data-source-catalogue="@S88@"]').click();
   assert.match(await p.locator('.jg-modal').innerText(),/Note source intacte/);
   assert.equal(await p.locator('.jg-modal [data-person-source]').count(),2);
   await p.locator('.jg-modal header [data-acte-fermer]').click();
   assert(await main.locator('[data-source-catalogue="@S88@"]').isVisible());
   await p.locator('.mx-breadcrumb [data-mx-folder="root"]').click();
   assert(await main.locator('[data-mx-file="n2"]').isVisible());
   assert.equal(await main.locator('[data-mx-folder="research"]').count(),0);
   await p.goto(new URL(p.url()).href.split('#')[0]+'#p=notes');
   await main.locator('[data-mx-folder=enquete-1]').waitFor();
   assert.equal(await main.locator('[data-mx-file="n2"]').count(),0);
   assert.equal(await main.locator('[data-mx-file="n988"]').count(),0);
   await p.goto(new URL(p.url()).href.split('#')[0]+'#p=persons&q=%40I1%40&t=media');
   await main.locator('[data-mx-folder="person-@I1@:notes"]').click();
   await main.locator('[data-mx-file="n988"]').click();
   assert.match(await p.locator('[data-mx-editor]').innerText(),/Texte personnel intact/);
   await p.locator('[data-mx-close]').click();
   await p.locator('.mx-inspector').waitFor({state:'detached'});
   await p.goto(new URL(p.url()).href.split('#')[0]+'#p=persons&q=%40I1%40&t=media');
   await main.locator('[data-mx-folder="sources-person-@I1@"]').click();
   assert.equal(await main.locator('[data-source-catalogue="@S88@"]').count(),1);
   assert.equal(await main.locator('[data-source-catalogue="@S89@"]').count(),0);
   assert.equal(await p.evaluate(()=>V4.fichiers.filter(f=>f.id==='n988').length),1);
   assert.deepEqual(await p.evaluate(()=>auditCalls),[]);
 },{width});
 for(const width of [320,390,1280])await scenario('fermer Nouveau et reprendre les Documents sans recharger','persons&q=%40I1%40&t=media',async p=>{
   const ouvrir=p.locator('.jg-top [data-menu=nouveau]'),menu=p.locator('.jg-menu');
   await ouvrir.click();await menu.locator('[data-menu-fermer]').click();assert.equal(await menu.count(),0);
   await ouvrir.click();await ouvrir.click();assert.equal(await menu.count(),0);
   await ouvrir.click();await p.keyboard.press('Escape');assert.equal(await menu.count(),0);
   await ouvrir.click();const zone=await menu.boundingBox();await p.mouse.click(2,Math.round(zone.y+Math.min(zone.height/2,200)));assert.equal(await menu.count(),0);
   await ouvrir.click();await menu.locator('[data-menu-fermer]').click();
   assert(await p.locator('.jg-top [data-menu=nouveau]').isEnabled());
 },{width});
 for(const width of [320,390,430,1280])await scenario('Médiathèque : en-tête compact, actions lisibles, dossier long','media',async p=>{
   await p.evaluate(()=>{V4.dossiers.push({id:'note-997',note:997,parent:'root',name:'Actes et fichiers',version:1});V4redessiner();});
   const main=p.locator('.mx-main');
   await main.locator('[data-mx-folder=note-997]').click();
   const nav=p.locator('.mx-breadcrumb'), contexte=p.locator('.mx-context-actions'), barre=p.locator('.mx-main-toolbar');
   assert.match(await nav.locator('[aria-current=location]').innerText(),/Actes et fichiers/);
   assert((await nav.boundingBox()).height<=64, 'le fil d’Ariane ne doit pas prendre deux lignes de boutons');
   if(width<900){
      assert((await contexte.boundingBox()).height<=64,'les modes de vue et les actions tiennent sur une seule rangée');
      assert((await barre.boundingBox()).height<=112,'recherche et personne sur deux rangées compactes');
   }
   for(const selector of ['[data-mx-parent]','[data-mx-new-folder]','[data-mx-new-document]','[data-mx-contenu=dossier]','[data-mx-contenu=tous]']){
     const b=p.locator(selector).filter({visible:true}).first();const box=await b.boundingBox();assert(box&&box.height>=(width<900?44:32)&&box.x>=0&&box.x+box.width<=width+1,selector);
   }
   if(width<900)assert(await nav.locator('[data-mx-tree-toggle]').isVisible());
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.evaluate(()=>document.documentElement.dataset.theme='dark');await p.screenshot({path:path.join(d,`audit-fil-ariane-${nom}-${width}.png`)});}
   await nav.locator('[data-mx-parent]').click();
   await main.locator('[data-mx-folder=note-997]').waitFor();
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 },{width});
 for(const width of [320,390,1280])await scenario('Médiathèque : accès unique aux archives, recherche directe par personne et cartes lisibles','media',async p=>{
   const main=p.locator('.mx-main'),cherche=main.getByRole('combobox',{name:'Rechercher par personne…'});
   assert(await cherche.isVisible());
   assert.equal(await main.locator('.mx-advanced').count(),0);
   assert.equal(await p.locator('.jg-sidebar [data-page=acts],.jg-sidebar [data-page=sources]').count(),0);
   await p.evaluate(()=>{V4.fichiers.push(
     {id:'n981',note:981,kind:'note',format:'Texte',folder:'person-@I1@:notes',name:'Document lié à Marie',body:'Texte A',people:[0]},
     {id:'n982',note:982,kind:'note',format:'Texte',folder:'person-@I2@:notes',name:'Document lié à Henri',body:'Texte B',people:[1]}
   );V4redessiner();});
   await cherche.fill('Marie Anne');
   await main.locator('.mx-person-filter [data-choisir="0"]').click();
   assert(await main.locator('[data-mx-file=n981]').isVisible());
   assert.equal(await main.locator('[data-mx-file=n982]').count(),0);
   await main.locator('.mx-person-filter [aria-label="Effacer la personne"]').click();
   assert.equal(await cherche.inputValue(),'');
   assert(await main.locator('[data-mx-folder=people]').isVisible());
   await main.locator('[data-mx-view=grid]').click();
   const nomDossier=main.locator('[data-mx-folder=people] .mx-tile-name');
   assert((await nomDossier.boundingBox()).height<=25,'Personnes tient sur une ligne');
   assert((await main.locator('[data-mx-folder=people]').boundingBox()).height<=160,'un dossier ne doit pas prendre la hauteur d’une vignette de document');
   assert.equal(await main.locator('.mx-folder-grid .mx-file-grid').count(),0);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.evaluate(()=>document.documentElement.dataset.theme='dark');await p.screenshot({path:path.join(d,`audit-media-personne-${nom}-${width}.png`)});}
   await main.locator('[data-mx-folder=branches]').click();
   await main.getByRole('button',{name:'Registre des actes'}).click();
   assert.match(new URL(p.url()).hash,/p=acts/);
   assert(await p.locator('.jg-sidebar [data-page=media]').getAttribute('aria-current')==='page');
   await p.goBack();await main.locator('[data-page=acts]').waitFor();
   await p.locator('.mx-breadcrumb [data-mx-parent]').click();
   await main.locator('[data-mx-folder=sources-catalogue]').click();
   assert.match(await p.locator('.mx-breadcrumb').innerText(),/Sources/);
 },{width});
 for(const width of [320,375,390,430,768,1280])await scenario('Dossiers de recherche : mêmes commandes compactes que la médiathèque','notes',async p=>{
   const contexte=p.locator('.mx-context-actions'), barre=p.locator('.mx-main-toolbar');
   const enquete=contexte.getByRole('button',{name:'Nouvelle enquête',exact:true});
   const dossier=contexte.getByRole('button',{name:'Nouveau dossier',exact:true});
   const ajouter=contexte.getByRole('button',{name:'Ajouter',exact:true});
   const boutons=[contexte.getByRole('button',{name:'Par dossier',exact:true}),contexte.getByRole('button',{name:'Tous les fichiers',exact:true}),enquete,dossier,ajouter];
   const boxes=await Promise.all(boutons.map(b=>b.boundingBox()));
   for(const box of boxes)assert(box&&box.height>=(width<900?44:32)&&box.x>=0&&box.x+box.width<=width+1,'commande accessible dans la largeur');
   assert((await contexte.boundingBox()).height<=64,'une seule rangée de commandes');
   assert(Math.max(...boxes.map(b=>b.y))-Math.min(...boxes.map(b=>b.y))<=4,'même alignement');
   assert((await barre.boundingBox()).height<=64);
   assert.equal(await enquete.getAttribute('title'),'Nouvelle enquête');
   if(width<700){assert(await enquete.locator('span:not(.jg-icon)').isHidden());assert(await dossier.locator('span:not(.jg-icon)').isHidden());}
   if(width<360)assert(await boutons[0].locator('span:not(.jg-icon)').isHidden());
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.evaluate(()=>document.documentElement.dataset.theme='dark');await p.screenshot({path:path.join(d,`audit-dossiers-commandes-${nom}-${width}.png`)});}
   await enquete.click();assert(await p.locator('[data-sv-form]').isVisible());
   await p.locator('.jg-modal header [data-sv-fermer]').click();await p.locator('[data-sv-form]').waitFor({state:'detached'});
   assert.match(new URL(p.url()).hash,/p=notes/,'annuler reste dans les dossiers');
   await dossier.click();assert(await p.locator('[data-mx-form=folder]').isVisible());
   await p.locator('[data-mx-form=folder] [data-mx-cancel]').first().click();await p.locator('[data-mx-form=folder]').waitFor({state:'detached'});
   await ajouter.click();assert(await p.locator('[data-mx-form=document]').isVisible());
 },{width});
 for(const width of [320,390,1280])await scenario('Médias : navigation lisible, parent et arborescence sans doublon','persons&q=%40I1%40&t=media',async p=>{
   const nav=p.locator('.mx-navigation'),main=p.locator('.mx-main');
   await p.evaluate(()=>{V4.dossiers.push({id:'note-991',note:991,parent:'person-@I1@:divers',name:'Sous dossier de recherche',version:1});V4redessiner();});
   assert.equal(await p.locator('[role=tab][data-person-tab=media]').getAttribute('aria-label'),'Médias');
   assert(await p.locator('.ent-medias').isVisible());assert.equal(await nav.count(),1);
   await main.locator('[data-mx-folder="person-@I1@:divers"]').click();
   assert.equal(await p.locator('.ent-medias').count(),0);
   assert.match(await nav.innerText(),/Divers/);
   assert(await nav.locator('[data-mx-parent]').isVisible());
   assert(await nav.locator('[data-mx-parent] svg').count());
   assert.equal(await p.locator('.mx-main [data-mx-new-document]').count(),1);
   await main.locator('[data-mx-folder=note-991]').click();assert.match(await nav.innerText(),/Divers.*Sous dossier de recherche/s);
   await nav.locator('[data-mx-parent]').click();assert.match(await nav.locator('[aria-current=location]').innerText(),/Divers/);
   if(width<900){
      assert(!await p.locator('.mx-sidebar').isVisible());
      await nav.locator('[data-mx-tree-toggle]').click();assert(await p.locator('.mx-sidebar').isVisible());
      assert.equal(await nav.locator('[data-mx-tree-toggle]').getAttribute('aria-expanded'),'true');
      await p.locator('.mx-sidebar [data-mx-folder="person-@I1@:images"]').click();
      assert(!await p.locator('.mx-sidebar').isVisible());assert.match(await nav.innerText(),/Images/);
   }else assert(await p.locator('.mx-sidebar').isVisible());
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});if(width===390)await p.evaluate(()=>document.documentElement.dataset.theme='dark');await p.screenshot({path:path.join(d,nom+'-media-navigation-'+width+'.png')});}
   await nav.locator('[data-mx-parent]').click();await main.locator('[data-mx-folder="person-@I1@:divers"]').waitFor();assert(await nav.locator('[data-mx-parent]').count()===0);
   await p.goBack();await nav.locator('[data-mx-parent]').waitFor();
   await main.locator('[data-mx-contenu=tous]').click();assert.match(await nav.innerText(),/Tous les fichiers/);
   await main.locator('[data-mx-contenu=dossier]').click();assert(await nav.locator('[data-mx-parent]').isVisible());
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 },{width});
 for(const width of [320,390,1280])await scenario('explorateur : mêmes ajouts dans tous les dossiers et type libre','persons&q=%40I1%40&t=media',async p=>{
   const main=p.locator('.mx-main');
   await p.evaluate(()=>{window.mxTrace=[];for(const type of ['pointerdown','pointerup','click','submit','invalid','input','focusin','popstate','hashchange'])document.addEventListener(type,e=>{const el=e.target?.closest?.('button,input,textarea,select,form,[contenteditable]');mxTrace.push({type,el:el?.outerHTML?.slice(0,200),url:location.hash,couche:history.state?.couche,valeur:el?.name==='name'?el.value:undefined});if(mxTrace.length>80)mxTrace.shift();},true);});
   const dossiers=[['person-@I1@:images','image'],['person-@I1@:liens','lien'],['person-@I1@:notes','texte'],['person-@I1@:actes','fichier'],['person-@I1@:pistes','fichier'],['person-@I1@:divers','fichier'],['sources-person-@I1@','source']];
   for(const [dossier,preset] of dossiers){
     await main.locator('[data-mx-folder="'+dossier+'"]').click();
     const actions=p.locator('.mx-actions-left > button');assert.equal(await actions.count(),2);
     assert.deepEqual(await actions.allTextContents(),['Nouveau dossier','Ajouter']);
     assert(await actions.evaluateAll(es=>es.every(e=>{const r=e.getBoundingClientRect();return r.height>=36&&r.height<=60&&r.right<=innerWidth+1&&e.querySelector('svg')?.getBoundingClientRect().width>0;})));
     await p.locator('.mx-actions-bar [data-mx-new-document]').click();
     const form=p.locator('[data-mx-form=document]');assert.equal(await form.locator('[name=type]').inputValue(),preset);
     assert.deepEqual(await form.locator('[name=type] option').evaluateAll(es=>es.map(e=>e.value)),['fichier','image','texte','lien','source']);
     await form.locator('[name=type]').selectOption(preset==='lien'?'texte':'lien');
     assert(await form.locator('[name=description]').isVisible());assert(await form.locator('[name=texte]').isVisible());
     assert.equal(await form.locator('[name=lien]').isVisible(),preset!=='lien');
     p.once('dialog',d=>d.accept());await form.locator('header [data-mx-cancel]').click();await form.waitFor({state:'detached'});
     await p.locator('.mx-breadcrumb [data-mx-folder="person-@I1@"]').click();
   }
   await main.locator('[data-mx-folder="sources-person-@I1@"]').click();
   await p.locator('.mx-actions-bar [data-mx-new-document]').click();
   const form=p.locator('[data-mx-form=document]');await form.locator('[name=type]').selectOption('texte');
   await form.locator('[name=name]').fill('Texte mis dans Sources');await form.locator('[name=description]').fill('Description');await form.locator('[name=texte]').fill('Contenu');
   assert.equal(await form.locator('[name=name]').inputValue(),'Texte mis dans Sources','le titre saisi immédiatement reste présent');
   await form.locator('button[type=submit]').click();
   try{await form.waitFor({state:'detached'});}catch(e){console.error(JSON.stringify(await p.evaluate(()=>({trace:window.mxTrace,appels:auditCalls,adresse:location.hash,histoire:history.state,formulaire:[...document.querySelectorAll('[data-mx-form=document] :invalid')].map(e=>[e.name,e.validationMessage]),erreur:document.querySelector('.pf-erreur')?.textContent,actif:document.activeElement?.outerHTML?.slice(0,200)}))));throw e;}
   assert(await p.locator('[data-mx-editor]').isVisible());assert.match(await p.locator('[data-mx-editor]').innerText(),/Contenu/);
   await p.locator('[data-mx-close]').click();
   assert(await main.getByText('Texte mis dans Sources',{exact:true}).isVisible());
   assert.equal(await p.evaluate(()=>V4.fichiers.filter(f=>f.name==='Texte mis dans Sources').length),1);
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.screenshot({path:path.join(d,nom+'-explorateur-'+width+'.png')});}
 },{width});
 // Régression du nom complet : les deux mots doivent identifier la personne,
 // pas une autre fiche dont les notes mentionnent ces prénoms.
 for(const width of [320,390,1280])await scenario('personnes : recherche Louis Joseph, identité exacte et variantes','persons',async p=>{
   await p.evaluate(()=>{const base=V4.personnes[0],mk=(first,last,other={})=>({...base,first,last,alias:'',birthName:'',variants:[],occupation:'',residence:'',events:[],sources:[],...other});
     V4.personnes.push(mk('Louis Joseph','Z TEST',{alias:'L. J. Gôapper',events:[{type:'Naissance',date:'1866',place:'Scaër'}]}),mk('Louis','A TEST',{residence:'Chez Joseph'}),mk('Louise Joséphine','B TEST'),mk('Marie','C TEST',{bio:'Louis Joseph'}));
     V4.ids.push('@I901@','@I902@','@I903@','@I904@');V4.entourage.push({id:900,prenom:'Marie Louise',nom:'D TEST',nomNaissance:'',alias:'',notes:'Louis Joseph',metier:'',liens:[],archive:false});dispatchEvent(new Event('v4-relu'));V4redessiner();});
   const search=p.locator('[data-recherche=personnes]'),rows=p.locator('.pf-table tbody tr');
   for(const q of ['Louis Joseph','Joseph Louis','Lóuis Jose','Goapper','Louis 1866','Louis Scaer']){await search.fill(q);assert.equal(await rows.count(),1,q);assert.match(await rows.innerText(),/Louis Joseph Z TEST/,q);}
   await search.fill('Lou');assert((await rows.count())>=2);await search.fill('introuvable');assert.equal(await rows.count(),0);
   await search.fill('Louis Joseph');await p.locator('[data-pf-categorie]').selectOption('entourage');assert.equal(await rows.count(),0,'une mention dans les notes ne suffit pas');
   await p.locator('[data-pf-categorie]').selectOption('all');await search.fill('Louis Joseph');assert.equal(await rows.count(),1);await rows.locator('.pf-person-cell').click();assert.match(await p.locator('.pf-heading').innerText(),/Louis Joseph Z TEST/);
 },{width});
 for(const width of [320,390,1280])await scenario('documents : vue tous les fichiers, origine et destinataires du partage','persons&q=%40I1%40&t=media',async p=>{
   await p.evaluate(()=>{V4.fichiers.push({id:'n951',note:951,version:1,folder:'person-@I1@:divers',kind:'note',name:'Document du propriétaire TEST',format:'Texte',body:'Texte partagé',people:[0,1,2],directPeople:[0,1,2],classementExplicite:true},{id:'s@S901@',source:'@S901@',folder:'sources-catalogue',kind:'source',name:'Source commune TEST',format:'Source',people:[0,1,2]},{id:'n952',note:952,version:1,folder:'person-@I2@:divers',kind:'note',name:'Document privé autre personne',format:'Texte',body:'Autre',people:[1],directPeople:[1],classementExplicite:true},{id:'n953',note:953,version:1,folder:'trash',kind:'note',name:'Document supprimé',format:'Texte',body:'Corbeille',people:[0]});dispatchEvent(new Event('v4-relu'));V4redessiner();});
   await p.locator('.mx-main [data-mx-folder="person-@I1@:divers"]').click();
   await p.locator('[data-mx-contenu=tous]').click();assert.equal(await p.locator('[data-mx-file="n951"]').count(),1);assert.equal(await p.locator('[data-mx-file="n952"],[data-mx-file="n953"]').count(),0);assert(await p.locator('[data-mx-file="s@S901@"]').isVisible());
   await p.locator('[data-mx-contenu=dossier]').click();assert.match(await p.locator('.mx-breadcrumb').innerText(),/Divers/);assert.equal(await p.locator('[data-mx-file="n951"]').count(),1);
   await p.evaluate(()=>V4ouvrir(1,'media'));await p.locator('.mx-main [data-mx-folder="shared-person-@I2@"]').click();await p.locator('[data-mx-view=list]').click();
   const ligne=p.locator('.mx-file-row').filter({has:p.locator('[data-mx-file="n951"]')});assert.match(await ligne.innerText(),/Origine :.*Marie Anne.*Divers/s);assert.match(await ligne.innerText(),/Partagé avec : Inconnu/);
   const commune=p.locator('.mx-file-row').filter({has:p.locator('[data-mx-file="s@S901@"]')});assert.match(await commune.innerText(),/Origine : Médiathèque \/ Sources/);assert.match(await commune.innerText(),/Associé à : Inconnu/);
   await ligne.locator('[data-mx-file]').click();const detail=p.locator('.mx-partage-details');assert.match(await detail.locator('summary').innerText(),/Partagé avec \(2\)/);await detail.locator('summary').click();assert.equal(await detail.locator('[data-person]').count(),2);await p.locator('[data-mx-close]').click();
   await p.locator('[data-mx-view=grid]').click();assert.match(await p.locator('[data-mx-file="n951"]').innerText(),/Origine.*Partagé avec/s);
   if(width<900){await p.locator('#jigo-mobile-menu').click();await p.locator('[data-mobile-page=media]').click();}else await p.locator('.jg-sidebar [data-page=media]').click();
   await p.locator('[data-mx-contenu=tous]').click();assert.equal(await p.locator('[data-mx-file="n951"]').count(),1);assert.equal(await p.locator('[data-mx-file="n952"]').count(),1);assert.equal(await p.locator('[data-mx-file="n953"]').count(),0);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 },{width});
 for(const width of [390,1280])await scenario('partage : un document unique dans le dossier d’origine et chez le destinataire','persons&q=%40I1%40&t=media',async p=>{
   await p.evaluate(()=>{V4.fichiers.push({id:'n950',note:950,version:1,folder:'person-@I1@:divers',kind:'note',name:'Document partagé TEST',format:'Texte',body:'Texte partagé',people:[0],directPeople:[0],classementExplicite:true});dispatchEvent(new Event('v4-relu'));V4redessiner();});
   await p.locator('.mx-main [data-mx-folder="person-@I1@:divers"]').click();
   await p.locator('[data-mx-file="n950"]').click();await p.locator('[data-mx-associate]').click();
   const form=p.locator('[data-mx-form=associate]');
   const nom=await p.evaluate(()=>V4.personnes[1].first+' '+V4.personnes[1].last);
   await form.locator('[data-choix-texte]').fill(nom.trim());await form.locator('[data-choisir="1"]').click();
   await form.locator('button[type=submit]').click();await form.waitFor({state:'detached'});
   await p.locator('[data-mx-close]').click();
   assert(await p.locator('[data-mx-file="n950"]').isVisible());
   await p.locator('#jigo-mobile-menu').isVisible().then(async mobile=>{if(mobile){await p.locator('#jigo-mobile-menu').click();await p.locator('[data-mobile-page=media]').click();}else await p.locator('.jg-sidebar [data-page=media]').click();});
   await p.locator('.mx-main [data-mx-folder=shared]').click();
   await p.locator('.mx-main [data-mx-folder="shared-recipient-@I2@"]').click();
   assert(await p.locator('[data-mx-file="n950"]').isVisible());
   await p.locator('[data-mx-file="n950"]').click();assert.match(await p.locator('[data-mx-editor]').innerText(),/Texte partagé/);
   assert.equal(await p.evaluate(()=>V4.fichiers.filter(f=>f.id==='n950').length),1);
   assert.equal(await p.evaluate(()=>V4.fichiers.find(f=>f.id==='n950').folder),'person-@I1@:divers');
   await p.locator('[data-mx-close]').click();
   await p.evaluate(()=>V4ouvrir(1,'media'));await p.locator('.mx-main [data-mx-folder="shared-person-@I2@"]').click();
   assert(await p.locator('[data-mx-file="n950"]').isVisible());
 },{width});
 // Reproduire les captures de production : fiche individuelle, thème sombre,
 // nouveau formulaire, choix d’un fichier par un clic réel puis envoi.
 for(const width of [320,390,1280])await scenario('page document autonome depuis une fiche, choix du fichier et retour aux tâches','persons&q=%40I1%40&t=media',async p=>{
   await p.evaluate(()=>{document.documentElement.dataset.theme='dark';});
   await p.locator('.mx-actions-bar [data-mx-new-document]').click();const form=p.locator('[data-mx-form=document]');
   await form.waitFor();assert.equal(await p.locator('.jg-shell,.pf-header,.jg-modal-back,.jg-sidebar,.jg-top').count(),0,'aucun écran derrière l’éditeur');
   assert.equal(await p.locator('#jigo-mobile-header').isVisible(),false);
   assert.equal(await form.locator('header').evaluate(e=>getComputedStyle(e).display),'flex');
   const champs=await form.locator('.mx-editor-screen-fields label:visible').evaluateAll(es=>es.map(e=>{const c=e.querySelector('input,select,textarea');if(!c)return true;const a=e.getBoundingClientRect(),b=c.getBoundingClientRect();return getComputedStyle(e).display==='flex'&&b.width>=a.width-2&&b.right<=innerWidth+1;}));assert(champs.every(Boolean));
   await form.locator('[name=type]').selectOption('image');
   await form.locator('button[type=submit]').click();assert(await form.locator('[data-mx-attachment-error]').isVisible());
   const [chooser]=await Promise.all([p.waitForEvent('filechooser'),form.locator('[data-mx-choose-file]').click()]);
   await chooser.setFiles({name:'preuve-photo.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64')});
   assert.match(await form.locator('[data-mx-attachment-name]').innerText(),/preuve-photo.png/);
   assert.equal(await form.locator('[name=name]').inputValue(),'preuve-photo.png');
   assert.equal(await form.locator('[data-mx-attachment-error]').isVisible(),false);
   await form.locator('[name=description]').fill('Un document de test');
   await form.locator('[data-mx-create-editor]').fill('Transcription');
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:path.join(d,nom+'-fiche-ajout-photo-'+width+'.png')});}
   await form.locator('button[type=submit]').click();await p.locator('.mx-inspector').waitFor();assert.match(await p.locator('.mx-inspector').innerText(),/preuve-photo.png/);
   assert.equal(await p.evaluate(()=>auditCalls.find(c=>c.name==='ajouterDocument').args[2].fichier),'preuve-photo.png');
   await p.locator('[data-mx-close]').click();assert(await p.locator('.pf-header').isVisible());
   if(width<900){await p.locator('#jigo-mobile-menu').click();await p.locator('[data-mobile-page=tasks]').click();}else await p.locator('.jg-sidebar [data-page=tasks]').click();
   await p.locator('.sv-explorer-main').waitFor();assert(await p.locator('[data-sv-faites]').first().isVisible());
 },{width});
 // La vraie entrée (index.html) ne doit pas demander l'ancienne feuille CSS.
 await scenario('entrée principale : CSS et scripts versionnés ensemble après actualisation','home',async p=>{
   const revision=await p.evaluate(()=>new URL(document.querySelector('script[type=module]').src).searchParams.get('v'));assert(revision);
   const css=await p.evaluate(()=>performance.getEntriesByType('resource').map(e=>e.name).find(u=>new URL(u).pathname.endsWith('/styles/mediatheque.css')));assert(css);assert.equal(new URL(css).searchParams.get('v'),revision);
   const script=await p.evaluate(()=>Array.from(document.scripts).find(e=>new URL(e.src||location.href).pathname.endsWith('/media.js')).src);assert.equal(new URL(script).searchParams.get('v'),revision);
   await p.reload();await p.locator('.jg-shell').waitFor();assert(await p.locator('#jigo-mobile-menu').isVisible());
 },{fixture:false,width:390});
 for(const width of [320,390,1280])await scenario('édition riche dès la création, clavier mobile et persistance','media',async p=>{
   await p.locator('.mx-actions-bar [data-mx-new-document]').click();const form=p.locator('[data-mx-form=document]');
   await p.waitForFunction(()=>document.activeElement?.matches('.mx-editor-screen-head [data-mx-cancel]'));
   assert(await form.locator('[data-mx-cancel] svg').isVisible(),'le bouton Retour doit afficher son icône');
   await form.locator('[name=type]').selectOption('texte');
   await form.locator('[name=name]').fill('Note avec mise en forme');
   if(width<600)await p.setViewportSize({width,height:330});
   const editor=form.locator('[data-mx-create-editor]');
   assert.equal(await p.locator('.jg-modal-back').count(),0,'page autonome et non fenêtre superposée');
   const dim=await form.evaluate(e=>({h:e.getBoundingClientRect().height,v:visualViewport?.height||innerHeight,document:document.documentElement.scrollHeight,scroll:getComputedStyle(document.body).overflowY}));
   if(width<600)assert(dim.h>dim.v&&dim.document>dim.v&&dim.scroll!=='hidden',JSON.stringify(dim));
   await editor.fill('Gras Italique lien');
   const select=async mot=>editor.evaluate((e,mot)=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const i=n.nodeValue.indexOf(mot);if(i>=0){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+mot.length);const s=getSelection();s.removeAllRanges();s.addRange(r);return;}}throw Error('Mot introuvable : '+mot);},mot);
   await select('Gras');await form.locator('[data-mx-format=bold]').click();
   await select('Italique');await form.locator('[data-mx-format=italic]').click();
   await select('lien');p.once('dialog',d=>d.accept('https://example.invalid/preuve'));await form.locator('[data-mx-format=createLink]').click();
   assert.match(await editor.innerHTML(),/<(?:b|strong)[^>]*>Gras<\/(?:b|strong)>/i);
   assert.match(await editor.innerHTML(),/<(?:i|em)[^>]*>Italique<\/(?:i|em)>/i);
   assert.equal(await editor.locator('a').getAttribute('href'),'https://example.invalid/preuve');
   if(width<600){
     await p.waitForFunction(()=>{const e=document.querySelector('[data-mx-create-editor] a');const r=e.getBoundingClientRect(),t=e.closest('.mx-rich-block').querySelector('.mx-editor-toolbar').getBoundingClientRect();return r.top>=t.bottom-1&&r.bottom<=innerHeight+1;},null,{timeout:1500});
   }
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.screenshot({path:path.join(d,nom+'-editeur-clavier-'+width+'.png')});}
   await form.locator('button[type=submit]').click();await form.waitFor({state:'detached'});
   const relu=p.locator('[data-mx-editor]');await relu.waitFor();assert.match(await relu.innerHTML(),/<(?:b|strong)[^>]*>Gras<\/(?:b|strong)>/i);
   assert.equal(await relu.locator('a').getAttribute('href'),'https://example.invalid/preuve');
   const payload=await p.evaluate(()=>auditCalls.find(c=>c.name==='ajouterDocument').args[2]);
   assert.match(payload.texteHtml,/<(?:i|em)>Italique/i);assert.match(payload.texte,/https:\/\/example.invalid\/preuve/);
   await p.locator('[data-mx-close]').click();
   await p.locator('.mx-actions-bar [data-mx-new-document]').click();await p.locator('[data-mx-create-editor]').fill('Brouillon à préserver');
   p.once('dialog',d=>d.dismiss());await p.goBack();await p.locator('[data-mx-create-editor]').waitFor();assert.match(await p.locator('[data-mx-create-editor]').innerText(),/Brouillon à préserver/);
   p.once('dialog',d=>d.accept());await p.goBack();await p.locator('.mx-editor-screen').waitFor({state:'detached'});
 },{width});
 // Reproduit les captures iPhone avec une source très citée et un écran utile réduit.
 for(const width of [320,390,1280])await scenario('lecture et défilement d’une source longue, puis citation sans double fenêtre','persons&q=%40I1%40&t=media',async p=>{
   await p.setViewportSize({width,height:width<600?620:800});
   await p.evaluate(()=>{
     const titre='Un article dans les archives : histoire familiale et documents';
     const texte=Array.from({length:18},(_,i)=>'Paragraphe '+i+' : texte intégral de la source, avec une longue référence archivistique.').join('\n');
     V4.catalogueSources=[{id:'@S88@',title:titre,type:'Autre',notes:texte+'\nFIN DES NOTES',transcription:texte+'\nFIN TRANSCRIPTION',mediaIds:['@O1@']}];
     for(let i=0;i<18;i++)V4.personnes[i%V4.personnes.length].sources.push({id:'c88-'+i,ref:'@S88@',title:titre,reference:i===0?'':i===3?'Information familiale communiquée le 26 DEC 2026':'Citation '+i,contexte:'Fiche',cible:i===3?'@F7@':'@I'+(i%V4.personnes.length+1)+'@',transcription:'Citation intégrale '+i});
     dispatchEvent(new Event('v4-relu'));V4redessiner();
   });
   const main=p.locator('.mx-main');await main.locator('[data-mx-folder="sources-person-@I1@"]').click();
   assert.equal(await main.locator('.mx-source-row').filter({has:main.locator('[data-source-catalogue="@S88@"]')}).locator('[data-person-source]').count(),0);
   await main.locator('[data-source-catalogue="@S88@"]').click();
   const modal=p.locator('.jg-modal'), corps=modal.locator('.jg-modal-corps');
   assert.equal(await modal.count(),1);
   assert.match(await modal.innerText(),/Fiche personnelle/);assert.match(await modal.innerText(),/Union · Information familiale/);
   const mesures=await corps.evaluate(e=>({h:e.clientHeight,scroll:e.scrollHeight,cards:[...e.querySelectorAll(':scope > .pf-card')].map(c=>({titre:c.querySelector('h3')?.textContent,h:c.clientHeight,scroll:c.scrollHeight}))}));
   assert(mesures.scroll>mesures.h+200,JSON.stringify(mesures));
   assert(mesures.cards.every(c=>c.h+2>=c.scroll),JSON.stringify(mesures));
   const initial=await p.evaluate(()=>scrollY);
   // Geste utilisateur réel pour Chromium mobile, molette pour ordinateur.
   const rect=await corps.boundingBox();
   if(width<600&&nom==='chromium'){
     const session=await p.context().newCDPSession(p),x=Math.round(rect.x+rect.width/2);
     await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y:Math.round(rect.y+rect.height*.8)}]});
     for(let i=1;i<=8;i++){await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(rect.y+rect.height*(.8-i*.07))}]});await p.waitForTimeout(15);}
     await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await session.detach();
     await p.waitForFunction(()=>document.querySelector('.jg-modal-corps').scrollTop>80);
   }else if(width>=600){
     await p.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);await p.mouse.wheel(0,600);
     await p.waitForFunction(()=>document.querySelector('.jg-modal-corps').scrollTop>80);
   }
   assert.equal(await p.evaluate(()=>scrollY),initial);
   const fin=corps.locator('.pf-card').last();
   await corps.evaluate(e=>e.scrollTop=e.scrollHeight);
   assert(await corps.evaluate(e=>e.scrollTop>100));
   assert(await fin.evaluate(e=>{const r=e.getBoundingClientRect(),b=e.closest('.jg-modal-corps').getBoundingClientRect();return r.bottom<=b.bottom+2&&r.bottom>b.top;}));
   assert(await modal.locator('header [data-acte-fermer]').isVisible());
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.screenshot({path:path.join(d,nom+'-source-longue-fin-'+width+'.png')});}
   const citation=corps.locator('[data-person-source="0"]').last();
   await citation.evaluate(e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
   await citation.click();
   assert.equal(await modal.count(),1,'une citation ne doit pas laisser une seconde fenêtre ouverte');
   assert(await modal.locator('header [data-pf-cancel]').isVisible());
   await modal.locator('header [data-pf-cancel]').click();
   await modal.waitFor({state:'detached'});
   assert(await main.locator('[data-source-catalogue="@S88@"]').isVisible());
   assert.equal(await p.evaluate(()=>document.body.classList.contains('v4-modal-ouverte')),false);
 },{width});
 await scenario('Sources visiteurs en lecture seule','media',async p=>{
   await p.evaluate(()=>{V4.catalogueSources=[{id:'@S88@',title:'Source de démonstration'}];dispatchEvent(new Event('v4-relu'));V4redessiner();});
   const main=p.locator('.mx-main');await main.locator('[data-mx-folder="sources-catalogue"]').click();
   assert(await main.locator('[data-source-catalogue="@S88@"]').isVisible());
   assert.equal(await p.locator('[data-create-action=source],[data-pf-source=new],[data-mx-upload],[data-mx-new-document],[data-mx-new-folder]').count(),0);
   assert.deepEqual(await p.evaluate(()=>auditCalls),[]);
 },{role:'visitor'});
 await scenario('filtre efface la sélection hors résultat','media',async p=>{await p.locator('[data-mx-cocher="n2"]').click();await p.locator('[data-mx-search]').fill('introuvable par titre');assert.equal(await p.locator('.mx-lot').count(),0);assert.deepEqual(await p.evaluate(()=>auditCalls),[]);});
 await scenario('inspecteur modal accessible et Escape','media',async p=>{await p.locator('[data-mx-file="n2"]').click();assert.equal(await p.locator('.mx-inspector').getAttribute('aria-modal'),'true');assert(await p.locator('.mx-main').evaluate(e=>e.inert));assert(await p.locator('.mx-inspector').evaluate(e=>e.contains(document.activeElement)));await p.keyboard.press('Escape');assert.equal(await p.locator('.mx-inspector').count(),0);assert.equal(await p.locator('.mx-main').evaluate(e=>e.inert),false);});
 await scenario('brouillon note, avertissement fermeture','media&d=n2',async p=>{await p.locator('[data-mx-editor]').fill('Brouillon note');assert.match(await p.locator('[data-mx-brouillon]').innerText(),/Brouillon non enregistré/);assert.equal(await p.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented;}),true);await p.locator('[data-mx-close]').click();await p.locator('[data-mx-file="n2"]').click();assert.equal(await p.locator('[data-mx-editor]').innerText(),'Brouillon note');});
 await scenario('deux unions du même couple','persons&q=%40I1%40&t=family',async p=>{await p.evaluate(()=>{V4.liens.push({type:'partner',fam:'@F2@',a:0,b:2,date:'1850',place:'Brest',certainty:'Prouvée'},{type:'partner',fam:'@F3@',a:0,b:2,date:'1877',place:'Scaër',certainty:'Prouvée'});V4redessiner();});const g=p.locator('.pf-family-group').nth(1);assert.match(await g.innerText(),/Conjoints \/ unions 2/);assert.equal(await g.locator('[data-pf-link-edit]').count(),2);});
 await scenario('famille monoparentale dédiée','families',async p=>{await p.evaluate(()=>{V4.familles=[{id:'@F9@',conjoints:[{id:'@I1@',i:0,nom:'Marie TEST'}],enfants:[{id:'@I2@',i:1,nom:'Enfant TEST'}],mariage:null,sources:[]}];V4.tables.families.push(['Marie TEST','—','Famille','—','1 enfant','famille:@F9@']);V4redessiner();});await p.locator('[data-famille="@F9@"]').click();assert.match(await p.locator('.jg-modal').innerText(),/Autre parent non renseigné/);assert.match(await p.locator('.jg-modal').innerText(),/Enfant TEST/);});
 await scenario('réutiliser une source existante','persons&q=%40I1%40&t=sources',async p=>{await p.evaluate(()=>{V4.catalogueSources=[{id:'@S9@',title:'Catalogue TEST'}];V4redessiner();});await p.locator('[data-pf-source=new]').click();await p.locator('[name=sourceRef]').selectOption('@S9@');assert.equal(await p.locator('[name=title]').isDisabled(),true);await p.locator('[name=reference]').fill('Vue 22');await p.locator('[name=transcriptionCitation]').fill('Transcription ciblée');await p.locator('[data-pf-form] button[type=submit]').click();await p.waitForTimeout(100);const calls=await p.evaluate(()=>auditCalls);assert.equal(calls[0].args[2].sourceRef,'@S9@');assert.equal(calls[0].args[2].transcriptionCitation,'Transcription ciblée');});
 await scenario('plusieurs pièces du même média','media',async p=>{await p.evaluate(()=>{const f=V4.fichiers.find(x=>x.id==='o@O2@');f.pieces=[{name:'Lien original',lien:'https://example.invalid/a'},{name:'Pièce manquante',manquant:true}];V4redessiner();});await p.locator('[data-mx-file="o@O2@"]').click();assert.equal(await p.locator('.mx-pieces .mx-piece').count(),2);assert.match(await p.locator('.mx-pieces').innerText(),/Original manquant/);});
 await scenario('retour navigateur protège un brouillon','persons&q=%40I1%40&t=profile',async p=>{await p.locator('.pf-head-actions [data-pf-edit]').click();await p.locator('[name=occupation]').fill('Brouillon retour');await p.waitForTimeout(100);p.once('dialog',d=>d.dismiss());await p.goBack();await p.waitForTimeout(100);assert.equal(await p.locator('[name=occupation]').inputValue(),'Brouillon retour');p.once('dialog',d=>d.accept());await p.goBack();await p.locator('.jg-modal').waitFor({state:'detached'});assert.match(new URL(p.url()).hash,/%40I1%40/);});
 await scenario('formulaire périmé bloque écriture et conserve brouillon','persons&q=%40I2%40&t=profile',async p=>{await p.locator('.pf-head-actions [data-pf-edit]').click();await p.locator('[name=occupation]').fill('Brouillon stable');await p.evaluate(()=>{const anciensIds=[...V4.ids];dispatchEvent(new CustomEvent('v4-avant-relecture',{detail:{anciensIds}}));V4.personnes.splice(0,1);V4.ids.splice(0,1);dispatchEvent(new CustomEvent('v4-relu',{detail:{anciensIds}}));V4redessiner();});assert.equal(await p.locator('[name=occupation]').inputValue(),'Brouillon stable');assert(await p.locator('[data-pf-form] button[type=submit]').isDisabled());assert.match(await p.locator('.pf-erreur').innerText(),/relu/);assert.deepEqual(await p.evaluate(()=>auditCalls),[]);});
 await scenario('intitulés de médiathèque sans troncature','media',async p=>{const nom=p.locator('[data-mx-file="o@O1@"] .mx-tile-name');assert(await nom.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&getComputedStyle(e).whiteSpace==='normal'));},{width:768});
 // Régression des captures iPhone avec noms, métadonnées et cases.
 for(const width of [320,390,768,1280])await scenario('intitulés des sources dans Documents : lisibilité et clic','sources',async p=>{
   await p.evaluate(()=>{const a=V4.personnes[0],b=V4.personnes[2];const title='Acte de mariage n 1, '+a.first+' '+a.last+' et '+b.first+' '+b.last+', Coray, 10 janvier 1919';V4.catalogueSources=[{id:'@S9@',title}];V4redessiner();});
   const title=p.locator('.mx-main [data-source-catalogue="@S9@"]');
   assert(await title.isVisible());
   const m=await title.locator('b').evaluate(el=>({w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,sw:el.scrollWidth}));
   assert(m.w>100,JSON.stringify(m));assert(m.h<230,JSON.stringify(m));assert(m.sw<=m.w+2,JSON.stringify(m));
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.screenshot({path:path.join(d,nom+'-sources-'+width+'.png')});}
   await title.click();assert(await p.locator('.jg-modal').isVisible());
 },{width});
 await scenario('média mobile : métadonnées compactes et case carrée','media',async p=>{
   await p.locator('[data-mx-view=list]').click();
   const row=p.locator('.mx-file-row').first(),check=row.locator('.mx-coche');
   assert(await row.locator('[data-label="Type"]').isHidden());assert(await row.locator('[data-label="Modification"]').isHidden());
   assert(await row.locator('.mx-compact-meta').isVisible());
   const m=await check.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e,'::before');return {w:r.width,h:r.height,pw:s.width,ph:s.height};});assert(m.w>=42&&m.h>=42&&m.pw===m.ph,JSON.stringify(m));
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.screenshot({path:path.join(d,nom+'-medias-390.png')});}
   await check.click();assert.equal(await check.getAttribute('aria-checked'),'true');
 },{width:390});
 await scenario('retour source vers Documents sans détour par Informations','sources',async p=>{
   await p.evaluate(()=>{const s=V4.personnes[0].sources[0];V4.catalogueSources=Array.from({length:35},(_,i)=>({id:'@S'+(100+i)+'@',title:'Registre '+i+' '+s.title}));V4redessiner();});
   const dernier=p.locator('.mx-main [data-source-catalogue]').last();await dernier.scrollIntoViewIfNeeded();const y=await p.evaluate(()=>scrollY);assert(y>0);
   await dernier.click();await p.locator('.jg-modal').waitFor();
   assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('f'),'sources-catalogue');
   await p.goBack();await p.locator('.jg-modal').waitFor({state:'detached'});
   await dernier.waitFor();
   assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('p'),'media');
   await p.waitForFunction(y=>Math.abs(scrollY-y)<80,y);
 },{width:390});
 await scenario('retour dossier depuis document via navigateur','media',async p=>{
   await p.locator('[data-mx-file="n2"]').click();await p.locator('.mx-inspector').waitFor();
   await p.goBack();await p.locator('.mx-inspector').waitFor({state:'detached'});
   assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('p'),'media');
   await p.locator('[data-mx-file="n2"]').click();await p.locator('.mx-inspector').waitFor();await p.locator('[data-mx-close]').click();assert.equal(await p.locator('.mx-inspector').count(),0);
 },{width:390});
 // Captures et mesures des deux éléments de fiche signalés sur iPhone.
 for(const width of [320,375,390,430,768,1280])await scenario('fiche : onglets compacts et compteurs alignés','persons&q=%40I1%40&t=profile',async p=>{
   await p.evaluate(()=>{V4.liens.splice(0);const a=V4.personnes[0],s=a.sources[0];a.sources=Array.from({length:7},(_,i)=>({...s,id:'@S'+(i+10)+'@'}));V4.fichiers.splice(0,V4.fichiers.length,...Array.from({length:8},(_,i)=>({id:'o@O'+(i+20)+'@',kind:'file',folder:'root',name:'Document fictif '+i,people:[0],format:'jpg'})));V4redessiner();});
   const tabs=p.locator('.pf-tabs'),rows=tabs.locator('[role=tab]'),metrics=p.locator('.pf-suivi-items');
   assert.equal(await rows.count(),5);assert.equal(await tabs.locator('[data-person-tab=entourage]').count(),1);const ts=await rows.evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),s=e.querySelector('.pf-tab-short'),b=(getComputedStyle(s).display==='none'?e.querySelector('.pf-tab-full'):s).getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,right:r.right,label:b.width};}));
   assert(ts.every(t=>t.x>=0&&t.right<=width+1&&t.label<=t.w+1),JSON.stringify(ts));
   if(width<900){
     assert.equal(new Set(ts.map(t=>Math.round(t.y))).size,1,'cinq onglets sur une ligne lisible');
     assert(ts.every(t=>t.h>=44));
     const actions=await p.locator('.pf-head-actions button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,height:r.height,scroll:e.scrollWidth,width:e.clientWidth};}));
     assert(actions.every(r=>r.left>=0&&r.right<=width+1&&r.height>=44&&r.scroll<=r.width+2),JSON.stringify(actions));
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   }else assert(ts.every(t=>Math.abs(t.y-ts[0].y)<1));
   assert.deepEqual(await metrics.locator('b').allTextContents(),['0','7','8']);
   const m=await metrics.locator('b').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().toJSON()));const labels=await metrics.locator('small').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().toJSON()));
   if(width<600){assert(m.every(x=>Math.abs(x.y-m[0].y)<1));assert(labels.every(x=>Math.abs(x.y-labels[0].y)<1&&x.height<=16));assert((await metrics.boundingBox()).height<=65);}
   if(process.env.JIGO_UX_SCREENSHOTS){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await tabs.screenshot({path:path.join(d,nom+'-fiche-onglets-'+width+'.png')});await p.screenshot({path:path.join(d,nom+'-fiche-mobile-'+width+'.png')});await metrics.screenshot({path:path.join(d,nom+'-fiche-compteurs-'+width+'.png')});}
   await rows.filter({has:p.locator('.pf-tab-full', {hasText:'Chronologie'})}).click();assert.equal(await p.locator('[data-person-tab=timeline][role=tab]').getAttribute('aria-selected'),'true');
 },{width});
 await scenario('ancien lien sources ouvre le dossier Documents','sources',async p=>{assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('p'),'media');assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('f'),'sources-catalogue');},{width:1280});
 await scenario('déconnexion dans cadre purge la coquille','account',async p=>{await p.frameLocator('iframe').getByText('Se déconnecter',{exact:true}).click();await p.locator('form[data-entree=login]').waitFor();assert.equal(loggedIn,false);assert.equal(await p.locator('.jg-shell').count(),0);assert.equal(await p.locator('iframe').count(),0);assert.equal(await p.evaluate(()=>typeof window.V4),'undefined');},{fixture:false});
 for(const width of [320,390,768,1280]){
 await scenario('431 personnes, 1580–2017, 22 périodes sans chiffres verticaux','home',async p=>{
  await p.evaluate(()=>{V4.stats={personnes:431,generations:15,sources:259,verifier:87,debut:1580,fin:2017};V4.debut=1580;V4.barres=[4,4,2,1,2,12,16,11,22,17,31,31,46,23,31,31,12,12,7,9,5,12];V4redessiner();});
  assert.equal(await p.locator('.acc-chart-col').count(),22);
  const labels=await p.locator('.acc-chart-axe span:visible').evaluateAll(es=>es.map(e=>({text:e.textContent,nowrap:getComputedStyle(e).whiteSpace,rect:e.getBoundingClientRect().toJSON()})));
  assert.equal(labels.length,width<=600?3:5);
  for(const l of labels){assert.equal(l.nowrap,'nowrap');assert(l.rect.width>l.rect.height);assert(l.rect.left>=0&&l.rect.right<=width+1);}
  for(let i=1;i<labels.length;i++)assert(labels[i-1].rect.right<=labels[i].rect.left);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.match(await p.locator('.jg-chart-meta').innerText(),/1580–2017/);
  await p.locator('.acc-chart-detail summary').click();assert.equal(await p.locator('.acc-chart-detail dl div').count(),22);
  if(width===390&&process.env.JIGO_UX_CAPTURE){await p.locator('.acc-chart-detail summary').click();await p.locator('.jg-chart-content').screenshot({path:process.env.JIGO_UX_CAPTURE});}
 },{width});
 }
 await scenario('parcours accueil → recherche → fiche → retour','home',async p=>{
   await p.locator('[data-accueil-recherche] input').fill('Kerguélen');await p.locator('[data-accueil-recherche] button').click();
   await p.locator('.rg-page').waitFor();assert.match(await p.locator('.rg-section').first().innerText(),/KERGUÉLEN/);
   await p.locator('.rg-section [data-person="0"]').click();await p.locator('.pf-heading').waitFor();
   assert.match(await p.locator('.pf-suivi').innerText(),/Un seul parent/);assert.match(await p.locator('.pf-preuve-lien').first().innerText(),/citation/);
   await p.goBack();await p.locator('.rg-page').waitFor();assert.equal(await p.locator('[data-recherche=globale]').inputValue(),'Kerguélen');
 });
 for(const width of [320,390])await scenario('menu principal complet, fermeture et navigation mobile','home',async p=>{
   const bouton=p.locator('#jigo-mobile-menu'),volet=p.locator('#jigo-mobile-drawer');
   assert.equal(await p.locator('#jigo-mobile-dock').count(),0);
   const ouvrir=async()=>{await bouton.click();await volet.waitFor({state:'visible'});};
   const fermer=async()=>{await volet.waitFor({state:'hidden'});await p.waitForFunction(()=>!history.state?.couche);};
   await ouvrir();
   assert.deepEqual(await volet.locator('[data-mobile-page]').evaluateAll(es=>es.map(e=>e.dataset.mobilePage)),['home','tree','search','persons','families','relatives','places','media','notes','tasks','quality','share','import','backup','account']);
   assert(await volet.locator('[data-fermer]').isVisible());
   assert.equal(await volet.locator('i[data-lucide]').count(),0,'Toutes les icônes du menu sont rendues');
   await p.waitForFunction(()=>Math.abs(document.getElementById('jigo-mobile-drawer').getBoundingClientRect().left)<1);
   await p.mouse.click(width-5,200);await fermer();
   await ouvrir();await volet.locator('[data-fermer]').click();await fermer();
   assert.equal(await bouton.getAttribute('aria-expanded'),'false');
   await ouvrir();await p.keyboard.press('Escape');await fermer();
   await ouvrir();await p.goBack();await fermer();
   assert(await p.locator('.accueil-metier').isVisible());
   await ouvrir();await volet.locator('[data-mobile-page=media]').click();await fermer();
   assert.equal(await p.locator('.jg-espace-tabs').count(),0);
   assert(await p.locator('.mx-main [data-mx-folder=sources-catalogue]').isVisible());
   assert.equal(await p.locator('.mx-main [data-mx-folder=research]').count(),0);
   await ouvrir();await volet.locator('[data-mobile-page=notes]').click();await fermer();
   assert.deepEqual(await p.locator('.jg-espace-tabs button').allTextContents(),['Documents','Pistes','Tâches']);
   await p.goBack();await p.locator('.mx-main').waitFor();
   await ouvrir();await volet.locator('[data-mobile-page=home]').click();await fermer();
   assert(await p.locator('.accueil-metier').isVisible());
 },{width});
 for(const width of [320,390,1280])await scenario('Dossiers et médiathèque séparés : recherche, ajout, partage absent et retour','notes',async p=>{
   await p.evaluate(()=>{
     V4.suivi.push({id:900,genre:'dossier',titre:'Enquête fictive 900',statut:'a_faire',personne:'@I1@'});
     V4.fichiers.push({id:'n900',name:'Note enquete spéciale',kind:'note',format:'Texte',folder:'enquete-900',people:[],body:'Recherche'},
       {id:'n901',name:'Note personnelle spéciale',kind:'note',format:'Texte',folder:'person-@I1@:notes',people:[0],body:'Texte personnel'},
       {id:'o900',name:'Acte spécial',kind:'file',format:'PDF',categorie:'naissance',folder:'enquete-900',people:[]});
     V4redessiner();
   });
   const main=p.locator('.mx-main');
   await main.locator('[data-mx-folder=enquete-900]').click();
   assert(await main.getByText('Note enquete spéciale',{exact:true}).isVisible());
   assert.equal(await main.getByText('Note personnelle spéciale',{exact:true}).count(),0);
   await main.locator('[data-mx-search]').fill('spéciale');
   assert.equal(await main.locator('[data-mx-file=n900]').count(),1);
   assert.equal(await main.locator('[data-mx-file=n901]').count(),0);
   await main.locator('[data-mx-search]').fill('');
   await main.locator('[data-mx-filtres]').click();
   assert.equal(await main.locator('[data-mx-person-filter]').count(),0);
   await main.locator('[data-mx-type]').selectOption('acte');
   assert.equal(await main.locator('[data-mx-file=o900]').count(),1);
   assert.equal(await main.locator('[data-mx-file=n900]').count(),0);
   await main.locator('[data-mx-type]').selectOption('');
   await p.locator('.mx-actions-left [data-mx-new-document]').click();const form=p.locator('[data-mx-form=document]');
   await form.locator('[name=type]').selectOption('texte');assert.equal(await form.locator('.mx-editor-sharing').count(),0);
   await form.locator('[name=name]').fill('Note indépendante');await form.locator('[name=texte]').fill('Texte indépendant');
   await form.locator('button[type=submit]').click();await form.waitFor({state:'detached'});
   assert.deepEqual(await p.evaluate(()=>auditCalls.filter(c=>c.name==='ajouterDocument').at(-1).args.slice(0,2)),['enquete-900',[]]);
   await p.locator('[data-mx-close]').click();
   await p.locator('[data-dossier-pistes]').click();await p.locator('.sv-explorer-main').waitFor();
   await p.locator('[data-dossier-docs="900"]').click();await main.getByText('Note indépendante',{exact:true}).waitFor();
   await p.goBack();await p.locator('.sv-explorer-main').waitFor();
   await p.evaluate(()=>V4redessiner());await p.goto(new URL(p.url()).href.split('#')[0]+'#p=media');
   await main.locator('[data-mx-search]').fill('spéciale');
   assert.equal(await main.locator('[data-mx-file=n901]').count(),1);
   assert.equal(await main.locator('[data-mx-file=n900]').count(),0);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 },{width});
 for(const width of [320,390,1280])await scenario('créer enquête, source indépendante, archiver sans perdre les documents','notes',async p=>{
   const main=p.locator('.mx-main');
   await p.locator('[data-sv-documents]').click();const enquete=p.locator('[data-sv-form]');await enquete.locator('[name=titre]').fill('Nouvelle enquête fonctionnelle');await enquete.locator('button[type=submit]').click();await enquete.waitFor({state:'detached'});
   await p.locator('.mx-breadcrumb').getByText('Nouvelle enquête fonctionnelle',{exact:true}).waitFor();assert.match(new URL(p.url()).hash,/p=notes.*f=enquete-/);
   const id=await p.evaluate(()=>V4.suivi.find(d=>d.titre==='Nouvelle enquête fonctionnelle').id);
   await p.locator('[data-mx-new-document]').click();const form=p.locator('[data-mx-form=document]');await form.locator('[name=type]').selectOption('source');await form.locator('[name=name]').fill('Registre indépendant');
   await form.locator('[name=lien]').fill('https://example.invalid/registre');await form.locator('[name=texte]').fill('Transcription d’enquête');assert.equal(await form.locator('.mx-editor-sharing').count(),0);
   await form.locator('button[type=submit]').click();await form.waitFor({state:'detached'});const ref=await p.evaluate(()=>V4.catalogueSources.find(s=>s.title==='Registre indépendant').id);
   await p.locator('[data-mx-close]').click();assert.equal(await main.locator('[data-mx-file="s'+ref+'"]').count(),1);
   assert.deepEqual(await p.evaluate(()=>auditCalls.filter(c=>c.name==='ajouterDocument').at(-1).args[1]),[]);
   await p.locator('[data-dossier-pistes]').click();await p.locator('.sv-explorer-main').waitFor();
   await p.locator('.sv-explorer-main [data-sv-menu="'+id+'"]').click();p.once('dialog',d=>d.accept());await p.locator('[data-sv-jeter="'+id+'"]').click();await p.waitForFunction(t=>!V4.suivi.some(d=>d.id===t),id);
   await p.locator('.jg-espace-tabs [data-page=notes]').click();const arch=p.locator('.mx-main [data-mx-folder="enquete-'+id+'"]');await arch.waitFor();assert.match(await arch.innerText(),/Dossier archivé/);await arch.click();
   assert.equal(await main.locator('[data-mx-file="s'+ref+'"]').count(),1);assert.equal(await p.locator('[data-dossier-pistes]').count(),0);
   await p.reload(); // Fixture state resets after reload; real persistence tested in server recipe.
 },{width});
 for(const width of [390,1280])await scenario('filtre Sources par personne et recherche des citations','media',async p=>{
   await p.evaluate(()=>{
     V4.catalogueSources=[{id:'@S940@',title:'Registre commun',type:'Naissance',notes:'Description source'},{id:'@S941@',title:'Registre Henri',type:'Décès'}];
     V4.personnes[0].sources.push({id:'c940',ref:'@S940@',title:'Registre commun',reference:'Vue ciblée 177'});
     V4.personnes[1].sources.push({id:'c941',ref:'@S941@',title:'Registre Henri',reference:'Vue distincte 200'},{id:'inline941',title:'Référence sans fichier',ref:'inline:941',reference:'Page 201'});
     V4.fichiers.push({id:'s@S940@',source:'@S940@',kind:'source',name:'Registre commun',format:'Source',folder:'sources-catalogue',people:[0]},
       {id:'s@S941@',source:'@S941@',kind:'source',name:'Registre Henri',format:'Source',folder:'sources-catalogue',people:[1]});
     V4redessiner();
   });
   const main=p.locator('.mx-main');await main.locator('[data-mx-filtres]').click();await main.locator('[data-mx-type]').selectOption('source');
   assert.equal(await main.locator('[data-mx-file^="s@S94"]').count(),2);
   await main.locator('.mx-person-filter [data-choix-texte]').fill('Marie Anne');await main.locator('.mx-person-filter [data-choisir="0"]').click();
   assert.equal(await main.locator('[data-mx-file="s@S940@"]').count(),1);assert.equal(await main.locator('[data-mx-file="s@S941@"]').count(),0);
   await main.locator('[data-mx-search]').fill('vue ciblée 177');assert.equal(await main.locator('[data-mx-file="s@S940@"]').count(),1);
   await main.locator('[data-mx-search]').fill('Vue distincte 200');assert.equal(await main.locator('[data-mx-file^="s@S94"]').count(),0);
   await main.locator('[data-mx-search]').fill('');await main.locator('[data-mx-file="s@S940@"]').click();await p.locator('.mx-inspector [data-source-catalogue="@S940@"]').click();
   assert.match(await p.locator('.jg-modal').innerText(),/Vue ciblée 177/);
   await p.locator('.jg-modal header [data-acte-fermer]').click();await p.waitForFunction(()=>!history.state?.couche);await p.locator('[data-mx-close]').click();
   await p.waitForFunction(()=>!history.state?.couche&&!document.querySelector('.mx-inspector'));
   await p.goto(new URL(p.url()).href.split('#')[0]+'#p=media&f=sources-catalogue');
   await p.waitForFunction(()=>history.state?.v4?.folder==='sources-catalogue');
   const filtres=main.locator('[data-mx-filtres]');if(await filtres.getAttribute('aria-expanded')==='false')await filtres.click();
   const totalAvant=await main.locator('.mx-file-row,.mx-source-row,.mx-grid-tile[data-source-catalogue]').count();assert.match(await main.locator('.mx-list-heading').first().innerText(),new RegExp(totalAvant+' documents?'));
   await main.locator('.mx-person-filter [data-choix-texte]').fill('Marie Anne');await main.locator('.mx-person-filter [data-choisir="0"]').click();
   const totalApres=await main.locator('.mx-file-row,.mx-source-row,.mx-grid-tile[data-source-catalogue]').count();assert(totalApres<totalAvant);assert.match(await main.locator('.mx-list-heading').first().innerText(),new RegExp(totalApres+' documents?'));
   assert.equal(await main.locator('[data-source-catalogue="@S940@"]').count(),1);assert.equal(await main.locator('[data-source-catalogue="@S941@"]').count(),0);
   assert.equal(await main.getByText('Référence sans fichier',{exact:true}).count(),0);

 },{width});
 await scenario('médiathèque de 431 personnes : navigation sans blocage','media',async p=>{
   await p.evaluate(()=>{
     const exemple=V4.personnes[1];
     for(let i=3;i<431;i++){V4.ids.push('@I'+(i+1)+'@');V4.personnes.push({...exemple,first:'Personne '+i,last:'FICTIVE'});}
     for(let i=0;i<900;i++)V4.fichiers.push({id:'charge'+i,folder:'root',name:'Document '+i,kind:'file',format:'JPG',categorie:'naissance',people:[i%431]});
     dispatchEvent(new Event('v4-relu'));V4redessiner();
   });
   const debut=Date.now();
   await p.locator('.mx-main [data-mx-folder=people]').click();
   assert.equal(await p.locator('.mx-main [data-mx-folder^="person-"]').count(),431);
   await p.locator('.mx-main [data-mx-folder="person-@I431@"]').click();
   assert.equal(await p.locator('.mx-main [data-mx-folder^="person-@I431@:"]').count(),6);
   await p.locator('.mx-main [data-mx-folder="person-@I431@:actes"]').click();
   await p.locator('.mx-main [data-mx-folder="person-@I431@:naissance"]').click();
   assert.equal(await p.locator('.mx-main [data-mx-file^=charge]').count(),2);
   assert(Date.now()-debut<8000,'navigation bibliothèque trop lente');
   await p.goBack();await p.locator('.mx-main [data-mx-folder="person-@I431@:naissance"]').waitFor();
 });
 for(const width of [320,390])await scenario('barre de Documents compacte, filtres accessibles','media',async p=>{
   const toolbar=p.locator('.mx-main-toolbar'),f=p.locator('[data-mx-filtres]');
   assert.equal(await p.locator('.mx-advanced').count(),0);
   assert((await toolbar.boundingBox()).height<=112);
   assert.equal(await toolbar.locator('[data-mx-view] svg').count(),2);
   await f.click();assert(await p.locator('.mx-advanced').isVisible());
   await p.locator('[data-mx-sort]').selectOption('date');
   assert.equal(await p.locator('[data-mx-sort]').inputValue(),'date');
   await f.click();assert.equal(await p.locator('.mx-advanced').count(),0);
   assert(await p.locator('[data-mx-view=list]').isVisible());
 },{width});
 await scenario('dossiers mobiles compacts et contrôles accessibles','media',async p=>{
   const row=p.locator('.mx-folder-row').first();assert(await row.count());assert(await row.locator('[data-label]').first().isHidden());assert((await row.boundingBox()).height<=88);
   await row.locator('[data-mx-folder]').click();assert.match(await p.locator('.mx-breadcrumb').innerText(),/Actes et fichiers/);
 });
 for(const width of [320,390])for(const page of ['media','notes','research','tasks'])await scenario('navigation dossier garde les commandes accessibles — '+page,page,async p=>{
   const suivi=['research','tasks'].includes(page);
   await p.evaluate(({suivi,page})=>{
     if(suivi){
       for(let i=100;i<130;i++)V4.suivi.push({id:i,genre:'dossier',titre:'Dossier '+i,details:'',statut:'a_faire',parent_id:null,personne:null});
       for(let i=200;i<250;i++)V4.suivi.push({id:i,genre:page==='tasks'?'tache':'piste',titre:'Entrée '+i,details:'',statut:'a_faire',parent_id:129,personne:null});
     }else{
       for(let i=100;i<130;i++)V4.dossiers.push({id:'note-'+i,note:i,parent:page==='notes'?'research':'root',name:'Dossier '+i,version:1});
       for(let i=200;i<250;i++)V4.fichiers.push({id:'n'+i,note:i,kind:'note',format:'Texte',folder:'note-129',name:'Entrée '+i,body:'',people:[]});
     }
     V4redessiner();
   },{suivi,page});
   if(page==='tasks')await p.locator('.sv-explorer-tree summary').click().then(()=>p.locator('.sv-explorer-tree [data-sv-nav=root]').click());
   const folder=p.locator(suivi?'.sv-explorer-main [data-sv-nav=d-129]':'.mx-main [data-mx-folder=note-129]').first();
   await folder.scrollIntoViewIfNeeded();const y=await p.evaluate(()=>scrollY);assert(y>500,'le dossier de départ est parcouru en profondeur');
   await folder.click();await p.waitForFunction(()=>scrollY<=2);
   const actions=p.locator('.mx-actions-left > button');assert((await actions.count())>=2);
   assert(await actions.evaluateAll(es=>es.every(e=>{const r=e.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight&&e.querySelector('svg');})));
   if(!suivi){const icones=p.locator('.mx-tools-right [data-mx-view] svg');assert.equal(await icones.count(),2);assert(await icones.evaluateAll(es=>es.every(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight;})));}
   await p.goBack();await folder.waitFor();await p.waitForFunction(expected=>Math.abs(scrollY-expected)<120,y);
 },{width});
 await scenario('accueil ouvre exactement la tâche et ne modifie pas sans enregistrer','home',async p=>{
   await p.evaluate(()=>{V4.afaire=[{id:2,titre:'Tâche à reprendre',qui:'Marie TEST',personne:'@I1@'}];V4redessiner();});
   await p.locator('[data-acc-tache="2"]').click();const champ=p.locator('[data-sv-form] [name=titre]');assert.match(await champ.inputValue(),/Tâche très longue/);
   await champ.fill('Brouillon');p.once('dialog',d=>d.accept());await p.locator('.jg-modal header [data-sv-fermer]').click();
   assert.match(await p.evaluate(()=>V4.suivi.find(x=>x.id===2).titre),/Tâche très longue/);assert.deepEqual(await p.evaluate(()=>auditCalls),[]);
 });
 await scenario('liste des personnes lisible et compacte','persons',async p=>{
   const ligne=p.locator('.pf-table tbody tr').filter({has:p.locator('.pf-person-cell[data-person="0"]')});assert(await ligne.locator('.pf-liste-resume').isVisible());assert.match(await ligne.locator('.pf-liste-resume').innerText(),/1838/);
   assert((await ligne.boundingBox()).height<=180);await ligne.locator('.pf-person-cell').click();assert.match(await p.locator('.pf-heading').innerText(),/KERGUÉLEN/);
 });
 await scenario('recherche des actes accessible sans troisième rangée','acts',async p=>{
   const q=p.locator('[data-recherche=liste]');assert(await q.isVisible());assert((await p.locator('.jg-toolbar').boundingBox()).height<=125);
   await q.fill('aucune-correspondance');assert.match(await p.locator('[data-resultats]').innerText(),/Aucun résultat/);
 });
 assert.deepEqual(ecartsComposants,[],'Tous les parcours des composants communs doivent réussir');
 console.log(`${count} régressions UX corrigées (${nom})`);
 }finally{await browser.close();serveur.close();}
})().catch(e=>{console.error(e);serveur.close();process.exitCode=1;});
