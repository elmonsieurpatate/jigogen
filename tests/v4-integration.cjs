const { lancer, contexte, nom: navigateur }=require('./navigateur.cjs');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const ged=['0 HEAD','1 GEDC','2 VERS 5.5.1','1 CHAR UTF-8','0 @I1@ INDI','1 NAME Marie Anne /TEST/','1 SEX F','1 BIRT','2 DATE 1838','2 PLAC Scaër, Finistère, France','2 SOUR @S1@','3 PAGE 1','3 QUAY 3','1 DEAT','2 DATE 1891','2 SOUR @S1@','3 PAGE 22','3 QUAY 1','1 FAMC @F1@','0 @I2@ INDI','1 NAME Henri /TEST/','1 SEX M','1 FAMS @F1@','0 @I3@ INDI','1 NAME Renée /TEST/','1 SEX F','1 FAMS @F1@','0 @F1@ FAM','1 HUSB @I2@','1 WIFE @I3@','1 CHIL @I1@','0 @S1@ SOUR','1 TITL Registre fictif','1 TEXT Transcription unique','1 OBJE @O1@','0 @O1@ OBJE','1 FILE media/a.jpg','2 TITL Pièce fictive','1 NOTE recherche unique','0 TRLR'].join('\n')+'\n';
// Jeu synthétique représentatif d'un arbre d'environ 430 personnes ; pas de données privées.
const grandGed=(()=>{
 const lignes=ged.trim().split('\n');lignes.pop();
 for(let i=4;i<=431;i++){
  const annee=1580+Math.round((i-4)*437/427), famille=i<=405?'@F'+(2+Math.floor((i-4)/3))+'@':'';
  lignes.push('0 @I'+i+'@ INDI','1 NAME Prénom '+i+' /LE GRAND PATRONYME DE LA FAMILLE FICTIVE/','1 SEX '+(i%2?'M':'F'),'1 BIRT','2 DATE '+annee,'2 PLAC Saint-Commune, Finistère, France');
  if(i<=261)lignes.push('2 SOUR @S'+(i-2)+'@','3 PAGE Vue précise '+i);
  if(i<=238)lignes.push('1 OBJE @O'+(i-2)+'@');
  if(famille)lignes.push((i-4)%3===2?'1 FAMC '+famille:'1 FAMS '+famille);
 }
 for(let f=2;f<=135;f++){const i=4+3*(f-2);lignes.push('0 @F'+f+'@ FAM','1 HUSB @I'+i+'@','1 WIFE @I'+(i+1)+'@','1 CHIL @I'+(i+2)+'@');}
 for(let i=2;i<=259;i++)lignes.push('0 @S'+i+'@ SOUR','1 TITL Registre fictif '+i,'1 TEXT Transcription du registre '+i+' avec un nom long');
 for(let i=2;i<=236;i++)lignes.push('0 @O'+i+'@ OBJE','1 FILE media/acte-fictif-'+i+'.jpg','2 TITL Pièce fictive '+i);
 return lignes.concat('0 TRLR').join('\n')+'\n';
})();
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg','.jpg':'image/jpeg','.woff2':'font/woff2'};
const requests=[];
const server=http.createServer((q,r)=>{
 const u=new URL(q.url,'http://localhost'),f=path.resolve(root,'.'+u.pathname);
 if(u.pathname.startsWith('/api/')){
  requests.push({url:q.url,method:q.method});
  let d={};
  if(q.method==='POST'){r.writeHead(403,{'Content-Type':'application/json'});r.end(JSON.stringify({message:'Écritures désactivées dans le test'}));return;}
  const guest=u.searchParams.has('lien'); const large=q.headers['x-jigo-test-role']==='large';
  const multi=q.headers['x-jigo-test-role']==='multi',arbre=multi&&u.searchParams.get('arbre')==='3'?3:1;
  const espaces=[{id:1,nom:'Mon arbre TEST',role:'owner'},{id:3,nom:'Famille BOURGAIN TEST',role:'owner'}];
  const contenu=large?grandGed:arbre===3?ged.replaceAll('/TEST/','/BOURGAIN/'):ged;
  const empty=q.headers['x-jigo-test-role']==='empty';const verrou=q.headers['x-jigo-test-role']==='locked';
  const api=u.pathname.split('/').pop();
  if(verrou&&api==='me.php'){r.writeHead(401,{'Content-Type':'application/json'});r.end('{}');return;}
  const data={'me.php':{id:1,email:'test@example.invalid',admin:true,...(multi?{espace:espaces.find(e=>e.id===arbre),espaces}: {})},'espaces.php':{membres:[]},'tree.php':guest?{public:true,gedcom:contenu,centre:'@I1@',marque:{}} :{user:arbre,gedcom:contenu,version:1,filename:'test.ged',marque:{}},'vues.php':{vues:{}},'settings.php':{reglages:{moi:'@I1@'}},'media.php':{chemins:large?['media/a.jpg',...Array.from({length:235},(_,i)=>'media/acte-fictif-'+(i+2)+'.jpg')]:['media/a.jpg']},'notes.php':{notes:[]},'classement.php':{classement:{}},'suivi.php':{suivi:[]},'lien.php':{lien:'',masquer:true},'backups.php':{sauvegardes:[]},'admin.php':{},'comptes.php':{comptes:[]},'arbres-admin.php':{arbres:[]},'dot-admin.php':{acces:{enabled:1,last_used_at:'2026-12-30 12:00:00'},secrets:null,journal:[{id:1,created_at:'2026-12-30 12:00:00',resume:'Note de recherche fictive enregistrée',annule_at:null}]}};
  d=data[api]??{};if(api==='tree.php'&&(empty||verrou))d=empty?{user:1,gedcom:null,version:0}:{public:true,gedcom:null};
  r.writeHead(200,{'Content-Type':'application/json'});r.end(JSON.stringify(d));return;
 }
 const file=fs.existsSync(f)&&fs.statSync(f).isDirectory()?path.join(f,'index.html'):f;
 if(!file.startsWith(root+'/')||!fs.existsSync(file)){r.writeHead(404);r.end();return}
 r.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});r.end(fs.readFileSync(file));
});
let browser;
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 browser=await lancer();
 const base='http://127.0.0.1:'+server.address().port+'/';
 // Les favoris V4 gardent leurs paramètres et la fiche en redirigeant vers /.
 const ancien=await browser.newPage();
 await ancien.goto(base+'v4/?recette=redirection#p=persons&q=%40I1%40&t=profile');
 await ancien.locator('.jg-shell').waitFor();
 assert.equal(new URL(ancien.url()).pathname,'/');
 assert.equal(new URL(ancien.url()).searchParams.get('recette'),'redirection');
 assert.match(await ancien.locator('.pf-heading').innerText(),/Marie Anne TEST/);
 await ancien.goto(base+'?recette=ancienne#personnes/fiche%3A%40I1%40');
 await ancien.locator('.pf-heading').waitFor();
 assert.equal(new URLSearchParams(new URL(ancien.url()).hash.slice(1)).get('q'),'@I1@');
 await ancien.close();
 // Recette des retours et dialogues mobiles réels, sans page HTML de maquette.
 const mobile=await contexte(browser,390);await mobile.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const mn=await mobile.newPage();mn.on('pageerror',e=>console.log('Navigation pageerror',e.message));mn.setDefaultTimeout(12000);await mn.goto(base+'#p=tree');await mn.locator('.jg-shell').waitFor();
 const cadre=mn.frameLocator('#v4-arbre');await cadre.locator('.arbre-plan [data-menu]').first().waitFor({state:'attached',timeout:45000});
 const entreInfos=await mn.evaluate(()=>history.state.v4.n);
 await cadre.locator('[data-menu="@I1@"]').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:100,clientY:100})));
 await cadre.locator('dialog.menu[open] [value="infos"]').click();
 const info=cadre.locator('dialog.menu-informations[open]');await info.waitFor();
 assert.match(await info.locator('.info-hero h2').innerText(),/Marie Anne TEST/);assert.match(await info.locator('.menu-titre').innerText(),/Informations/);assert.equal(await cadre.locator('[value=apercu]').count(),0);
 assert.match(await info.innerText(),/Naissance/i);assert.match(await info.innerText(),/Parents/);assert.match(await info.innerText(),/Conjoints/);assert.match(await info.innerText(),/Enfants/);assert.match(await info.innerText(),/1838/);
 assert.equal(await mn.evaluate(()=>history.state.v4.n),entreInfos,'Informations restent dans l’arbre');
 assert.equal(await mn.locator('.pf-heading').count(),0);
 const dimension=await info.evaluate(d=>({w:d.clientWidth,sw:d.scrollWidth,h:d.getBoundingClientRect().height,limite:innerHeight}));assert(dimension.sw<=dimension.w+1&&dimension.h<=dimension.limite,JSON.stringify(dimension));
 if(process.env.JIGO_SCREENSHOTS)await mn.screenshot({path:process.env.JIGO_SCREENSHOTS+'/informations-mobile.png'});
 await info.locator('[value="@I2@"]').click();await info.locator('.info-hero h2').filter({hasText:'Henri TEST'}).waitFor();
 assert.match(await info.locator('.info-groupe').nth(1).innerText(),/Renée TEST/);assert.match(await info.locator('.info-groupe').nth(2).innerText(),/Marie Anne TEST/);
 if(process.env.JIGO_SCREENSHOTS)await mn.screenshot({path:process.env.JIGO_SCREENSHOTS+'/informations-mobile-famille.png'});
 await info.locator('[data-fermer-menu]').click();await info.waitFor({state:'detached'});
 assert(await cadre.locator('.arbre-plan').isVisible());
 for(const action of ['page']){
   const entre=await mn.evaluate(()=>history.state.v4.n);
   // Le bouton SVG est parfois très petit avant tout-voir ; la vraie boîte et ses clics sont ensuite testés.
   await cadre.locator('[data-menu="@I1@"]').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:100,clientY:100})));
   await cadre.locator('dialog.menu[open] [value="'+action+'"]').evaluate(b=>{
     window.__testMenuClick=null;
     b.addEventListener('click',()=>{window.__testMenuClick=b.value;},{capture:true,once:true});
   });
   await cadre.locator('dialog.menu[open] [value="'+action+'"]').click();
   try{await mn.locator('.pf-heading').waitFor();}catch(e){
     console.log('Diagnostic menu',action,await mn.evaluate(()=>({hash:location.hash,history:history.state,frame:document.querySelector('#v4-arbre')&&getComputedStyle(document.querySelector('#v4-arbre')).visibility})),await cadre.locator('body').evaluate(()=>({click:window.__testMenuClick,bridge:typeof parent.V4ouvrirDepuisCadre,frameElement:window.frameElement?.id,dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.className),hash:location.hash})));throw e;
   }assert.match(await mn.locator('.pf-heading h1').innerText(),/Marie Anne TEST/);
   assert.equal(await mn.evaluate(()=>history.state.v4.n),entre+1,'Une seule entrée de navigation pour la fiche');
   await mn.locator('[data-retour]').click();await mn.locator('[data-v4-cadre="arbre"]').waitFor();
 }
 // Un dialogue natif sans bouton data-fermer doit se fermer par le Retour navigateur.
 await mn.evaluate(()=>{const d=document.createElement('dialog');d.id='test-sans-fermer';d.innerHTML='<p>Homonymes</p>';document.body.append(d);d.showModal();});
 await mn.waitForFunction(()=>history.state?.couche===1);await mn.goBack();await mn.locator('#test-sans-fermer[open]').waitFor({state:'detached'});
 assert.equal(await mn.evaluate(()=>document.body.classList.contains('v4-modal-ouverte')),false);
 // Aller directement à un média, puis fermer et vérifier que le menu reste cliquable.
 await mn.goto(base+'#p=media&d=o%40O1%40');await mn.locator('.mx-inspector').waitFor();await mn.locator('[data-mx-close]').click();await mn.locator('.mx-inspector').waitFor({state:'detached'});
 await mn.goto(base+'#p=persons&q=%40I1%40&t=media');await mn.locator('.mx-main-toolbar').waitFor();
 const dossier=mn.locator('.mx-main [data-mx-folder*="person-@I1@:"]').first();
 await dossier.click();
 assert(await mn.locator('.mx-main-toolbar').isVisible());assert(await mn.locator('[data-mx-view=list]').isVisible());
 await mn.locator('[data-mx-view=grid]').click();
 await mn.locator('[data-retour]').click();await mn.waitForFunction(()=>!new URLSearchParams(location.hash.slice(1)).has('f'));
 await dossier.click();await mn.goBack();await mn.waitForFunction(()=>!new URLSearchParams(location.hash.slice(1)).has('f'));
 assert.equal(await mn.evaluate(()=>document.querySelectorAll('#jigo [inert]').length),0);
 await mn.locator('#jigo-mobile-menu').click();await mn.locator('#jigo-mobile-drawer [data-mobile-page=persons]').click();await mn.locator('.pf-people').waitFor();
 assert.equal(await mn.locator('#jigo-mobile-drawer[open]').count(),0);
 assert.equal(await mn.evaluate(()=>document.body.classList.contains('v4-modal-ouverte')),false);
 console.log('Navigation mobile réelle : Informations, fiche, retour, dialogue natif, média et récupération OK');await mobile.close();
 // Parcours impératif signalé par Julien : navigation complète après avoir changé d'arbre, sur iPhone et PC.
 for(const width of [320,390,1280]){
  const ctx=await contexte(browser,width);await ctx.setExtraHTTPHeaders({'X-Jigo-Test-Role':'multi'});
  await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(12000);
  await p.goto(base);await p.locator('.jg-shell').waitFor();
  const tel=width<900,volet=p.locator('#jigo-mobile-drawer'),menu=p.locator('#jigo-mobile-menu'),liens=['home','tree','search','persons','families','relatives','places','acts','sources','media','notes','tasks','quality','share','import','backup','admin','account'];
  async function ouvrirMenu(){if(tel){await menu.click();await volet.waitFor({state:'visible'});assert.deepEqual(await volet.locator('[data-mobile-page]').evaluateAll(es=>es.map(e=>e.dataset.mobilePage)),liens);assert.equal(await volet.locator('[data-espaces]').count(),0,'aucun sélecteur redondant dans le menu mobile');assert.equal(await p.locator('#jigo-mobile-header [data-espaces]').count(),1);}else assert.deepEqual(await p.locator('.jg-sidebar [data-page]').evaluateAll(es=>es.map(e=>e.dataset.page)),liens);}
  async function aller(page){await ouvrirMenu();await p.locator(tel?`#jigo-mobile-drawer [data-mobile-page="${page}"]`:`.jg-sidebar [data-page="${page}"]`).click();await volet.waitFor({state:'hidden'});assert.equal(await p.locator('#jigo-mobile-dock').count(),0);}
  async function changer(id,nom,depuisMenu=true){if(tel){if(depuisMenu){await ouvrirMenu();await volet.locator('[data-fermer]').click();await volet.waitFor({state:'hidden'});await p.waitForFunction(()=>!history.state?.couche);}await p.locator('#jigo-mobile-header [data-espaces]').click();}else await p.locator('.jg-workspace').click();
    const choix=p.locator('.jg-arbres-dialog[open]');await choix.waitFor();
    const mesure=await choix.evaluate(d=>{const r=d.getBoundingClientRect();return {left:r.left,right:innerWidth-r.right,width:r.width,rows:[...d.querySelectorAll('.jg-arbre-ligne')].map(e=>{const r=e.getBoundingClientRect(),ic=Array.from(e.querySelectorAll(':scope > .jg-icon'),n=>n.getBoundingClientRect().width),label=e.querySelector(':scope > span:not(.jg-icon)').getBoundingClientRect();return {w:r.width,h:r.height,ic,label:label.width};})};});
    assert(Math.abs(mesure.left-mesure.right)<3&&mesure.left>=10,JSON.stringify(mesure));
    assert(mesure.rows.every(r=>r.ic.length===2&&r.ic.every(w=>w<=24&&w>=16)&&r.label>=r.w*.63&&r.h>=44),JSON.stringify(mesure));
    assert(await choix.locator('[data-action=creer] button').isVisible());
    if(process.env.JIGO_UX_SCREENSHOTS&&depuisMenu){fs.mkdirSync(process.env.JIGO_UX_SCREENSHOTS,{recursive:true});if(width===390)await p.evaluate(()=>document.documentElement.dataset.theme='dark');await p.screenshot({path:path.join(process.env.JIGO_UX_SCREENSHOTS,navigateur+'-selecteur-arbre-'+width+'.png')});}
    await p.locator(`.jg-arbres-dialog [data-arbre="${id}"]`).click();
    await p.waitForFunction(({id,nom})=>window.V4?.compteId===id&&V4.famille===nom,{id,nom});await p.locator('.jg-shell').waitFor();
    assert.equal(await p.locator('dialog[open]').count(),0);assert.equal(await p.locator('#jigo-mobile-dock').count(),0);
  }
  await aller('tree');await p.locator('#v4-arbre:visible').waitFor();
  if(tel){await ouvrirMenu();await volet.locator('[data-fermer]').click();await volet.waitFor({state:'hidden'});await p.waitForFunction(()=>!history.state?.couche);assert(await p.locator('#v4-arbre:visible').isVisible());}
  await changer(3,'Famille BOURGAIN TEST');
  await aller('persons');await p.locator('.pf-people').waitFor();assert.match(await p.locator('.pf-people').innerText(),/BOURGAIN/);
  await aller('media');await p.locator('.mx-main').waitFor();assert(await p.locator('.mx-main [data-mx-folder=sources-catalogue]').isVisible());
  await aller('tasks');await p.locator('.sv-explorer-main').waitFor();
  await changer(1,'Mon arbre TEST',false);
  await aller('persons');await p.locator('.pf-people').waitFor();assert.match(await p.locator('.pf-people').innerText(),/TEST/);
  assert(!await p.locator('.pf-people').innerText().then(s=>s.includes('BOURGAIN')));
  await aller('tree');await p.locator('#v4-arbre:visible').waitFor();assert.deepEqual(errors,[]);
  console.log('Navigation et changement de deux arbres réussis – '+width+' px');await ctx.close();
 }
 if(process.env.JIGO_SCREENSHOTS){const d=await contexte(browser,1280);await d.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await d.newPage();await p.goto(base+'#p=tree');const f=p.frameLocator('#v4-arbre');await f.locator('.arbre-plan [data-menu]').first().waitFor({state:'attached',timeout:45000});await f.locator('[data-menu="@I1@"]').evaluate(e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX:300,clientY:100})));await f.locator('[value=infos]').click();await f.locator('.menu-informations[open]').waitFor();await p.screenshot({path:process.env.JIGO_SCREENSHOTS+'/informations-desktop.png'});await f.locator('[data-fermer-menu]').click();await d.close();}
 for(const width of [390,1280]){
  const ctx=await contexte(browser,width); await ctx.setExtraHTTPHeaders({'X-Jigo-Test-Role':'large'});
  await ctx.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  for(const name of ['home','search','persons','persons&q=%40I1%40&t=profile','persons&q=%40I1%40&t=family','persons&q=%40I1%40&t=timeline','persons&q=%40I1%40&t=sources','persons&q=%40I1%40&t=media','persons&q=%40I1%40&t=notes','families','tree','places','relatives','acts','media','sources','research','tasks','notes','quality','share','import','backup','admin','account']){
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'#p='+name);await p.locator('.jg-shell').waitFor({timeout:10000});
   const main=await p.locator('#page').innerText();const frame=p.frames()[1];if(frame)await frame.waitForFunction(()=>document.querySelector('#ecran')?.innerText.trim()!=='Chargement…',null,{timeout:10000});
   const corps=frame?await frame.locator('body').innerText().catch(()=>'?'):'';
   const mesure=await p.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth}));
   assert.equal(await p.evaluate(()=>V4.personnes.length),431);
   if(frame){
    if(name==='tree'){
     await frame.locator('.arbre-plan [data-noeud]').first().waitFor({timeout:45000,state:'attached'});
     assert(await frame.locator('.arbre-attente').count()===0);
     await frame.locator('[data-voir]').click();
     // Affichage : aperçu en direct, contrôles accessibles et aucun débordement.
     await frame.locator('[data-options]').click();
     const panneau=frame.locator('dialog.panneau');
     assert(await panneau.isVisible());
     assert.match(await panneau.locator('.affichage-reference').innerText(),/Marie Anne TEST/);
     const mesures=await panneau.evaluate(d=>({w:innerWidth,sw:d.scrollWidth,cw:d.clientWidth,backdrop:getComputedStyle(d,'::backdrop').backgroundColor,accent:getComputedStyle(d).getPropertyValue('--accent').trim()}));
     assert(mesures.sw<=mesures.cw+1,JSON.stringify(mesures));
     if(mesures.w>=900)assert.equal(mesures.backdrop,'rgba(0, 0, 0, 0)');
     assert(mesures.accent.includes('--c-accent')||mesures.accent.includes('6653bf'));
     await panneau.locator('[data-prereglage=ascendance]').click();
     await frame.waitForFunction(()=>document.querySelector('.arbre-compte')?.textContent.includes('3 personnes'));
     assert(await panneau.isVisible());
     await panneau.locator('[data-affichage-onglet=proches]').click();
     assert(await panneau.getByText('Conjoints de la famille élargie').isVisible());
     await panneau.locator('[data-affichage-onglet=apparence]').click();
     await panneau.locator('[data-reglage=colorerPar]').selectOption('generation');
     await frame.waitForFunction(()=>document.querySelector('.affichage-etat')?.textContent==='Arbre actualisé');
     await panneau.locator('[data-zero]').click();
     await frame.waitForFunction(()=>document.querySelector('.arbre-compte')?.textContent.includes('431 personnes'));
     await panneau.locator('.panneau-pied [data-fermer]').click();
     await panneau.waitFor({state:'detached',timeout:10000});
     assert.equal(await panneau.count(),0);

    }
    const interne=await frame.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
    assert(interne.sw<=interne.w+1,JSON.stringify({name,width,interne}));
    if(['admin','account','backup'].includes(name)){
     const onglets=await frame.locator('[data-onglet]').all();
     for(const tab of onglets){
      const id=await tab.getAttribute('data-onglet');
      await frame.locator('[data-onglet="'+id+'"]').click();
      await frame.waitForFunction(id=>document.querySelector('[data-onglet="'+id+'"]')?.getAttribute('aria-selected')==='true'&&!!document.querySelector('#ecran > div')?.innerText.trim(),id);
      const m=await frame.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth}));
      assert(m.sw<=m.w+1,JSON.stringify({name,id,width,m}));
      if(id==='dot'){await frame.getByText('Note de recherche fictive enregistrée').waitFor();assert(await frame.locator('[data-annuler]').isVisible());}console.log('Sous-écran',width,name,id);
     }
    }
    if(width<900){const cadre=await p.locator('iframe:visible').boundingBox(),h=await p.evaluate(()=>innerHeight);assert(cadre.y+cadre.height<=h+2,JSON.stringify({name,cadre,h}));}
   }
   if(name==='home'){assert.match(await p.locator('.jg-chart-meta').innerText(),/1580–2017/);assert.equal(await p.locator('.acc-chart-col').count(),22);}
   if(name==='media'&&width===390){const row=p.locator('.mx-folder-row').first();if(await row.count()){assert(await row.locator('[data-label]').first().isHidden());assert((await row.boundingBox()).height<=88);}}
   if(name==='search'){await p.locator('[data-recherche=globale]').fill('Prénom 431');assert.match(await p.locator('.rg-section').first().innerText(),/Prénom 431/);}

   console.log(JSON.stringify({width,name,main:main.slice(0,100),frame:corps.slice(0,220),mesure,errors}));assert.deepEqual(errors,[]);assert(mesure.sw<=mesure.w);
   if(process.env.JIGO_UX_SCREENSHOTS&&navigateur==='webkit'){const d=process.env.JIGO_UX_SCREENSHOTS;fs.mkdirSync(d,{recursive:true});await p.screenshot({path:path.join(d,`audit-reel-${name.replace(/[^a-z0-9-]+/gi,'-')}-${width}.png`)});}
   await p.close();
  }
  await ctx.close();
 }
 // Référence : les deux accès agissent sur la même préférence, conservée après rechargement.
 for(const width of [390,1280]){
  const ctx=await contexte(browser,width);let moi='@I1@',ecritures=0;
  await ctx.route('**/api/settings.php',async route=>{
   if(route.request().method()==='POST'){
    moi=route.request().postDataJSON().reglages.moi;ecritures++;
    return route.fulfill({json:{}});
   }
   return route.fulfill({json:{reglages:{moi,autre:'conservé'}}});
  });
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'#p=tree');
  const tree=page.frameLocator('#v4-arbre'), frame=()=>page.frames().find(f=>f.url().includes('ecran.html?vue=arbre'));
  await tree.locator('.arbre-plan [data-noeud]').first().waitFor({timeout:45000,state:'attached'});
  assert.match(await tree.locator('[data-reference]').innerText(),/Marie Anne TEST/);
  // La mise à jour du cadre déclenche aussi une relecture asynchrone du parent.
  // Attendre cet événement réel avant la prochaine action ou un rechargement.
  await page.evaluate(()=>{window.__relus=0;addEventListener('v4-relu',()=>{window.__relus++;});});
  await tree.locator('[data-reference]').click();
  const dlg=tree.locator('.reference-dialog');
  await dlg.locator('[data-choix-texte]').fill('Henri');
  await dlg.getByRole('option',{name:/TEST Henri/}).click();
  await dlg.getByRole('button',{name:'Définir la référence'}).click();
  await frame().waitForFunction(()=>document.querySelector('[data-reference] strong')?.textContent==='Henri TEST'&&!!document.querySelector('.noeud.moi[data-noeud="@I2@"]'));
  assert.equal(moi,'@I2@');
  assert.equal(ecritures,1);
  await page.waitForFunction(()=>window.__relus>=1);
  await tree.locator('[data-voir]').click();
  await tree.locator('[data-menu="@I1@"]').click({timeout:10000});
  await tree.getByRole('button',{name:/Définir comme personne de référence/}).click();
  await frame().waitForFunction(()=>document.querySelector('[data-reference] strong')?.textContent==='Marie Anne TEST'&&!!document.querySelector('.noeud.moi[data-noeud="@I1@"]'));
  assert.equal(moi,'@I1@');assert.equal(ecritures,2);
  await page.waitForFunction(()=>window.__relus>=2);
  await page.reload();
  await tree.locator('.noeud.moi[data-noeud="@I1@"]').waitFor({state:'attached',timeout:45000});
  assert.match(await tree.locator('[data-reference]').innerText(),/Marie Anne TEST/);
  assert.deepEqual(errors,[]);await ctx.close();
 }
 // share token propagated to frame, no account requests.
 const p=await browser.newPage();await p.goto(base+'?lien=factice#p=tree');await p.waitForTimeout(700);
 console.log(JSON.stringify({test:'partage',frame:p.frames()[1]?.url(),requests:requests.filter(r=>r.url.includes('lien=factice')).map(r=>r.url)}));assert(p.frames()[1].url().includes('lien=factice'));await p.close();
 const mainCtx=await contexte(browser,390);
 const main=await mainCtx.newPage();
 await main.goto(base+'#p=persons&q=%40I1%40&t=timeline');await main.locator('[data-pf-event=new]').last().click();
 await main.locator('[name=date]').fill('2026-02-31');const avant=requests.filter(r=>r.method==='POST').length;
 await main.locator('[data-pf-form] button[type=submit]').click();
 assert.match(await main.locator('.pf-erreur').innerText(),/impossible/i);
 assert.equal(requests.filter(r=>r.method==='POST').length,avant);
 await mainCtx.close();
 const vide=await browser.newPage({extraHTTPHeaders:{'X-Jigo-Test-Role':'empty'}});
 await vide.goto(base);await vide.locator('[data-premier]').waitFor();await vide.close();
 const verrou=await browser.newPage({extraHTTPHeaders:{'X-Jigo-Test-Role':'locked'}});
 await verrou.goto(base+'?lien=factice');await verrou.locator('form[data-entree=acces]').waitFor();await verrou.close();
 console.log('Entrée et cadres V4, date invalide, partage : OK');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{try{await browser?.close();}finally{server.close();}});
