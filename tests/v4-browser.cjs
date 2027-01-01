const { lancer, contexte, nom }=require('./navigateur.cjs');
const assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const s=http.createServer((q,r)=>{const root=path.resolve(__dirname,'..');const url=new URL(q.url,'http://localhost').pathname;const f=url==='/v4/audit-fixture.html'?path.join(__dirname,'fixtures/v4-browser.html'):path.join(root,url);if(!f.startsWith(root)||!fs.existsSync(f)||!fs.statSync(f).isFile()){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))});
const results=[];const emit=(obj)=>{results.push(obj);console.log(JSON.stringify(obj))};
(async()=>{await new Promise(ok=>s.listen(0,'127.0.0.1',ok));const b=await lancer();const base='http://127.0.0.1:'+s.address().port+'/v4/audit-fixture.html';
const views=['home','persons','persons-profile','persons-family','persons-timeline','persons-sources','persons-notes','persons-media','families','acts','sources','media','notes','research','tasks','quality'];
const address=(view,role='member')=>{let [page,tab]=view.split('-');return base+'?role='+role+'#p='+page+(tab?'&q=%40I1%40&t='+tab:'')};
async function fresh(width,url){const ctx=await contexte(b,width);const p=await ctx.newPage();p.setDefaultTimeout(6000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.locator('.jg-shell').waitFor();await p.waitForTimeout(140);return {p,ctx,errors}}
async function inspect(p){return p.evaluate(()=>{let ws=innerWidth, dh=document.documentElement;const all=[...document.querySelectorAll('#jigo button,#jigo a,#jigo h1,#jigo h2,#jigo h3,#jigo .jg-crumb,#jigo .pf-event-side,#jigo .mx-inspector,#jigo .sv-details,#jigo .jg-status,#jigo .mx-tile-name,#jigo .pf-fact,#jigo .pf-status,#jigo .pf-source-link,#jigo .jg-chart-labels,#jigo .jg-menu')];const visible=all.filter(e=>{let r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'});const overflow=visible.filter(e=>{let r=e.getBoundingClientRect();let s=getComputedStyle(e);return r.right>ws+2 || r.left < -2 || (e.clientWidth>0&&e.scrollWidth>e.clientWidth+3&&s.overflowX!=='scroll'&&s.overflowX!=='auto')}).filter(e=>e.innerText?.trim()).map(e=>{const r=e.getBoundingClientRect();return {class:typeof e.className==='string'?e.className:'',text:e.innerText?.trim().slice(0,55),w:e.clientWidth,sw:e.scrollWidth,x:Math.round(r.x),r:Math.round(r.right),overflow:getComputedStyle(e).overflowX}}).slice(0,10);return {viewport:ws,scrollWidth:dh.scrollWidth,overflow,tiny:visible.filter(e=>e.matches('button,a')&&e.getBoundingClientRect().height<24&&e.querySelector('.jg-icon')).map(e=>({label:e.getAttribute('aria-label')||e.innerText?.slice(0,25),h:Math.round(e.getBoundingClientRect().height)})).slice(0,8)}})}
// Captures de tous les écrans, pas seulement des pages qui ont changé.
const capture=process.env.JIGO_UX_SCREENSHOTS;
if(capture)fs.mkdirSync(capture,{recursive:true});
for(const width of [320,390,768,1280]){
  for(const view of views){
    const {p,ctx,errors}=await fresh(width,address(view));
    emit({kind:'layout',width,view,...await inspect(p),errors});
    if(capture&&nom==='webkit'&&[390,1280].includes(width)){
      await p.screenshot({path:path.join(capture,`audit-${view}-${width}-clair.png`)});
      if(width===390){
        await p.evaluate(()=>document.documentElement.dataset.theme='dark');
        const dark=await inspect(p);
        emit({kind:'layout',width,view:view+'-sombre',...dark,errors});
        await p.screenshot({path:path.join(capture,`audit-${view}-${width}-sombre.png`)});
      }
    }
    await ctx.close();
  }
}
async function scenario(name,view,fn,width=390,role='member'){const {p,ctx,errors}=await fresh(width,address(view,role));try{const result=await fn(p);emit({kind:'scenario',name,width,role,result,errors});}catch(e){emit({kind:'scenario',name,width,role,result:{status:'FAIL',reason:e.message.split('\n')[0]},errors});}finally{await ctx.close();}}
const click=async(p,sel)=>{await p.locator(sel).first().click();await p.waitForTimeout(160)};
await scenario('édition fiche normale','persons-profile',async p=>{await click(p,'.pf-head-actions [data-pf-edit]');const f=p.locator('[data-pf-form]');await f.locator('[name=occupation]').fill('Métier test modifié');await click(p,'[data-pf-form] button[type=submit]');return {modal:await f.count(),appels:await p.evaluate(()=>auditCalls),visible:await p.locator('.pf-heading').innerText()}});
await scenario('édition inconnu sans nom','persons',async p=>{await click(p,'[data-person="1"]');await click(p,'.pf-head-actions [data-pf-edit]');const f=p.locator('[data-pf-form]');return f.evaluate(x=>({nom:x.elements.last.value,obligatoire:x.elements.last.required,valid:x.checkValidity(),invalid:[...x.querySelectorAll(':invalid')].map(e=>e.name)}))});
await scenario('édition refus serveur conserve saisie','persons-profile',async p=>{await click(p,'.pf-head-actions [data-pf-edit]');const f=p.locator('[data-pf-form]');await f.locator('[name=occupation]').fill('Brouillon métier non enregistré');await p.evaluate(()=>auditFail=true);await click(p,'[data-pf-form] button[type=submit]');return {erreur:await p.locator('.pf-erreur').innerText(),saisie:await f.locator('[name=occupation]').inputValue(),ouvert:await f.count()}});
await scenario('nouvelle personne','persons',async p=>{await click(p,'[data-pf-new]:not([data-pf-new=entourage])');let f=p.locator('[data-pf-form]');await f.locator('[name=first]').fill('Nouvelle');await f.locator('[name=last]').fill('Fictive');await click(p,'[data-pf-form] button[type=submit]');return {titre:await p.locator('.pf-heading h1').innerText(),appels:await p.evaluate(()=>auditCalls)}});
await scenario('saisie lien familial homonymes','persons-profile',async p=>{await click(p,'[data-person-tab=family]');await click(p,'[data-pf-link=partner]');let f=p.locator('[data-pf-form]');await f.locator('[data-choix-texte]').fill('Marie');await p.waitForTimeout(150);return {propositions:await f.locator('[data-choisir]').allTextContents(),options:await f.locator('select[name=target] option').allTextContents(),dates:await f.locator('[data-choisir] small').allTextContents()}});
await scenario('ajouter source et événement','persons-profile',async p=>{await click(p,'.pf-head-actions [data-pf-event]');let f=p.locator('[data-pf-form]');await f.locator('[name=date]').fill('2026-02-31');await click(p,'[data-pf-form] button[type=submit]');await click(p,'[role=tab][data-person-tab=media]');await click(p,'.mx-main [data-mx-folder="sources-person-@I1@"]');await click(p,'[data-pf-source=new]');f=p.locator('[data-pf-form]');await f.locator('[name=title]').fill('Source de test');await f.locator('[name=url]').fill('https://example.invalid');await click(p,'[data-pf-form] button[type=submit]');return {appels:await p.evaluate(()=>auditCalls)}});
await scenario('navigation onglets et retour','persons',async p=>{await click(p,'[data-person="0"]');await click(p,'[data-person-tab=family]');const avant=await p.locator('[role=tab][aria-selected=true]').getAttribute('data-person-tab');await click(p,'[data-person-tab=timeline]');await p.goBack();await p.waitForTimeout(250);return {avant,apres:await p.locator('[role=tab][aria-selected=true]').count()?await p.locator('[role=tab][aria-selected=true]').getAttribute('data-person-tab'):'sorti de la fiche',hash:new URL(p.url()).hash}});
await scenario('médiathèque ouvrir document, modifier note','media',async p=>{await click(p,'[data-mx-file="n2"]');let close=await p.locator('[data-mx-close]').isVisible();let editor=p.locator('[data-mx-editor]');await editor.fill('Texte nouveau de test');await click(p,'[data-mx-save-note]');return {close,texte:await editor.innerText(),appels:await p.evaluate(()=>auditCalls),overflow:await inspect(p)}});
await scenario('médiathèque erreur renommer','media',async p=>{await click(p,'[data-mx-file="n2"]');await click(p,'[data-mx-rename-file]');let f=p.locator('[data-mx-form]');await f.locator('[name=name]').fill('Nom nouveau brouillon');await p.evaluate(()=>auditFail=true);await click(p,'[data-mx-form] button[type=submit]');return {saisie:await f.locator('[name=name]').inputValue(),message:await p.locator('.pf-erreur').textContent(),inspecteur:await p.locator('.mx-inspector').isVisible()}});
await scenario('recherche mot dans transcription de média','media',async p=>{await p.locator('[data-mx-search]').fill('introuvable par titre');await p.waitForTimeout(150);return {hits:await p.locator('[data-mx-file]').count(),resultats:await p.locator('.mx-list-heading').innerText()}});
await scenario('dossier déplier et créer','media',async p=>{await click(p,'[data-mx-new-folder]');await p.locator('[data-mx-form] [name=name]').fill('Dossier neuf');await click(p,'[data-mx-form] button[type=submit]');return {appels:await p.evaluate(()=>auditCalls),breadcrumb:await p.locator('.mx-breadcrumb').innerText()}});
await scenario('choix de tri et sélection lot','media',async p=>{await click(p,'[data-mx-view=list]');await click(p,'[data-mx-cocher="n2"]');return {lot:await p.locator('.mx-lot').innerText(),mesures:await inspect(p)}});
await scenario('création tâche et erreur','tasks',async p=>{await click(p,'[data-sv-nouveau=tache]');let f=p.locator('[data-sv-form]');await f.locator('[name=titre]').fill('Tâche test');await p.evaluate(()=>auditFail=true);await click(p,'[data-sv-form] button[type=submit]');return {appel:await p.evaluate(()=>auditCalls),titre:await f.locator('[name=titre]').inputValue(),erreur:await f.locator('.pf-erreur').innerText()}});
await scenario('lecture seule : notes privées indisponibles','notes',async p=>{return {note:await p.locator('[data-mx-editor]').count(),privateTab:await p.locator('[data-mobile-page=notes]').count(),edit:await p.locator('[data-mx-save-note]').count()}},390,'visitor');
await scenario('menu Nouveau : ouvrir une source','home',async p=>{await click(p,'.jg-top [data-menu=nouveau]');await click(p,'.jg-menu [data-create-action=source]');await click(p,'[data-person="0"]');return {form:await p.locator('[data-pf-form=source]').count(),titre:await p.locator('.jg-modal h2').innerText()}});
const failed=results.filter(v=>v.errors?.length||v.result?.status==='FAIL'||v.kind==='layout'&&v.scrollWidth>v.viewport);
const get=n=>results.find(v=>v.name===n)?.result;
assert.equal(get('édition inconnu sans nom').valid,true);
assert.equal(get('saisie lien familial homonymes').dates.some(Boolean),true);
assert.equal(get('navigation onglets et retour').apres,'family');
assert.equal(get('médiathèque ouvrir document, modifier note').close,true);
assert.equal(get('médiathèque erreur renommer').saisie,'Nom nouveau brouillon');
assert.equal(get('recherche mot dans transcription de média').hits,1);
assert.deepEqual(get('lecture seule : notes privées indisponibles'),{note:0,privateTab:0,edit:0});
assert.equal(get('menu Nouveau : ouvrir une source').form,1);
await b.close();s.close();assert.equal(failed.length,0,JSON.stringify(failed));console.log('V4 : parcours et tailles vérifiés');})().catch(e=>{console.error(e);s.close();process.exit(1)});
