const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const ged=['0 HEAD','1 GEDC','2 VERS 5.5.1','1 CHAR UTF-8','0 @I1@ INDI','1 NAME Marie Anne /TEST/','1 SEX F','1 BIRT','2 DATE 1838','2 PLAC Scaër, Finistère, France','2 SOUR @S1@','3 PAGE 1','3 QUAY 3','1 DEAT','2 DATE 1891','2 SOUR @S1@','3 PAGE 22','3 QUAY 1','1 FAMC @F1@','0 @I2@ INDI','1 NAME Henri /TEST/','1 SEX M','1 FAMS @F1@','0 @I3@ INDI','1 NAME Renée /TEST/','1 SEX F','1 FAMS @F1@','0 @F1@ FAM','1 HUSB @I2@','1 WIFE @I3@','1 CHIL @I1@','0 @S1@ SOUR','1 TITL Registre fictif','1 TEXT Transcription unique','1 OBJE @O1@','0 @O1@ OBJE','1 FILE media/a.jpg','2 TITL Pièce fictive','1 NOTE recherche unique','0 TRLR'].join('\n')+'\n';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.svg':'image/svg','.jpg':'image/jpeg','.woff2':'font/woff2'};
const requests=[];
const server=http.createServer((q,r)=>{
 const u=new URL(q.url,'http://localhost'),f=path.resolve(root,'.'+u.pathname);
 if(u.pathname.startsWith('/api/')){
  requests.push({url:q.url,method:q.method});
  let d={};
  if(q.method==='POST'){r.writeHead(403,{'Content-Type':'application/json'});r.end(JSON.stringify({message:'Écritures désactivées dans le test'}));return;}
  const guest=u.searchParams.has('lien');
  const empty=q.headers['x-jigo-test-role']==='empty';const verrou=q.headers['x-jigo-test-role']==='locked';
  const api=u.pathname.split('/').pop();
  const data={'me.php':{id:1,email:'test@example.invalid',admin:true},'tree.php':guest?{public:true,gedcom:ged,centre:'@I1@',marque:{}}:{user:1,gedcom:ged,version:1,filename:'test.ged',marque:{}},'vues.php':{vues:{}},'settings.php':{reglages:{moi:'@I1@'}},'media.php':{chemins:['media/a.jpg']},'notes.php':{notes:[]},'classement.php':{classement:{}},'suivi.php':{suivi:[]},'lien.php':{lien:'',masquer:true},'backups.php':{sauvegardes:[]},'admin.php':{},'comptes.php':{comptes:[]},'arbres-admin.php':{arbres:[]},'dot-admin.php':{assistant:null}};
  d=data[api]??{};if(api==='tree.php'&&(empty||verrou))d=empty?{user:1,gedcom:null,version:0}:{public:true,gedcom:null};
  r.writeHead(200,{'Content-Type':'application/json'});r.end(JSON.stringify(d));return;
 }
 const file=fs.existsSync(f)&&fs.statSync(f).isDirectory()?path.join(f,'index.html'):f;
 if(!file.startsWith(root+'/')||!fs.existsSync(file)){r.writeHead(404);r.end();return}
 r.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream'});r.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const browser=await chromium.launch({executablePath:process.env.JIGO_CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const base='http://127.0.0.1:'+server.address().port+'/v4/';
 for(const width of [390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width<600,hasTouch:width<600});
  await ctx.route('**/*',route=>route.request().url().startsWith(base.split('/v4/')[0])?route.continue():route.abort());
  for(const name of ['home','persons&q=%40I1%40&t=sources','tree','places','relatives','share','import','backup','admin','media','sources']){
   const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(base+'#p='+name);await p.locator('.jg-shell').waitFor({timeout:10000});
   const main=await p.locator('#page').innerText();const frame=p.frames()[1];if(frame)await frame.waitForFunction(()=>document.querySelector('#ecran')?.innerText.trim()!=='Chargement…',null,{timeout:10000});
   const corps=frame?await frame.locator('body').innerText().catch(()=>'?'):'';
   const mesure=await p.evaluate(()=>({w:innerWidth,sw:document.documentElement.scrollWidth}));
   console.log(JSON.stringify({width,name,main:main.slice(0,100),frame:corps.slice(0,220),mesure,errors}));assert.deepEqual(errors,[]);assert(mesure.sw<=mesure.w);
   await p.close();
  }
  await ctx.close();
 }
 // share token propagated to frame, no account requests.
 const p=await browser.newPage();await p.goto(base+'?lien=factice#p=tree');await p.waitForTimeout(700);
 console.log(JSON.stringify({test:'partage',frame:p.frames()[1]?.url(),requests:requests.filter(r=>r.url.includes('lien=factice')).map(r=>r.url)}));assert(p.frames()[1].url().includes('lien=factice'));await p.close();
 const main=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 await main.goto(base+'#p=persons&q=%40I1%40&t=timeline');await main.locator('[data-pf-event=new]').last().click();
 await main.locator('[name=date]').fill('2026-02-31');const avant=requests.filter(r=>r.method==='POST').length;
 await main.locator('[data-pf-form] button[type=submit]').click();
 assert.match(await main.locator('.pf-erreur').innerText(),/impossible/i);
 assert.equal(requests.filter(r=>r.method==='POST').length,avant);
 await main.close();
 const vide=await browser.newPage({extraHTTPHeaders:{'X-Jigo-Test-Role':'empty'}});
 await vide.goto(base);await vide.locator('[data-premier]').waitFor();await vide.close();
 const verrou=await browser.newPage({extraHTTPHeaders:{'X-Jigo-Test-Role':'locked'}});
 await verrou.goto(base+'?lien=factice');await verrou.locator('form[data-entree=acces]').waitFor();await verrou.close();
 await browser.close();server.close();console.log('Entrée et cadres V4, date invalide, partage : OK');
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
