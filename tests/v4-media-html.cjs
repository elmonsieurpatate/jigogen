/* Assainissement des notes : chemin déployé sous un sous-dossier, arbre partagé, HTML hostile. */
const assert=require('node:assert/strict');
const http=require('node:http'), fs=require('node:fs'),path=require('node:path');
const {lancer,contexte}=require('./navigateur.cjs');
const code=fs.readFileSync(path.join(__dirname,'../v4/media-util.js'));
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/genea/v4/media-util.js')){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(code);return;}
 res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><script>window.V4=location.search.includes("lien=")?{compteId:0,utilisateurId:0}:{compteId:12,utilisateurId:4};</script><script src="v4/media-util.js"></script>');
});
(async()=>{
 let browser;
 try {
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));browser=await lancer();const ctx=await contexte(browser,390),p=await ctx.newPage();
  const origine='http://127.0.0.1:'+server.address().port;
  await ctx.route('**/*',r=>r.request().url().startsWith(origine)?r.continue():r.abort());await p.goto(origine+'/genea/?arbre=12');
  const r=await p.evaluate(()=>{
    const u=V4mediaUtil,base=location.origin+'/genea/api/media.php?p=media%2Fnote-a.jpg';
    const original='<p><img src="api/media.php?p=media%2Fnote-a.jpg" alt="Acte" onerror="alert(1)"><a href="/genea/api/media.php?p=media/b.pdf">Document</a><img src="'+base+'&amp;arbre=12&amp;compte=4"><img src="../api/media.php?p=media%2Fnote-c.jpg"><img src="https://evil.invalid/x.jpg"><img src="'+base+'&amp;arbre=99"><a href="'+base+'&amp;arbre=99">Autre arbre</a><img src="javascript:alert(1)"><a href="javascript:alert(1)">Piège</a><img src="api/media.php?p=media%2F..%2Fsecret"><script>alert(1)</script><svg onload="alert(1)"></svg><a href="https://archives.example.org/acte">Archives</a></p>';
    const rendu=u.cleanHTML(original),stock=u.conserverHTML(rendu),doc=new DOMParser().parseFromString(rendu,'text/html'),canon=new DOMParser().parseFromString(stock,'text/html');
    return {rendu,stock,images:[...doc.images].map(x=>x.getAttribute('src')),liens:[...doc.querySelectorAll('a[href]')].map(x=>x.getAttribute('href')),canon:[...canon.images].map(x=>x.getAttribute('src')),texte:u.texteBrut(original)};
  });
  assert.equal(r.images.length,3);assert.equal(r.liens.length,2);for(const lien of r.images) {const u=new URL(lien);assert.equal(u.origin,origine);assert.equal(u.pathname,'/genea/api/media.php');assert.equal(u.searchParams.get('arbre'),'12');assert.equal(u.searchParams.get('compte'),'4');}
  assert.deepEqual(r.canon,['api/media.php?p=media%2Fnote-a.jpg','api/media.php?p=media%2Fnote-a.jpg','api/media.php?p=media%2Fnote-c.jpg']);
  assert(!/onerror|javascript:|<script|<svg|evil\.invalid|arbre=99/.test(r.rendu));assert(!/arbre=|compte=/.test(r.stock));assert(!/arbre=|compte=/.test(r.texte));
  await p.goto(origine+'/genea/?arbre=99');const autre=await p.evaluate(stock=>V4mediaUtil.cleanHTML(stock),r.stock);assert.match(autre,/arbre=99/);assert.doesNotMatch(autre,/arbre=12/);
  await p.goto(origine+'/genea/?lien=factice');const partage=await p.evaluate(stock=>V4mediaUtil.cleanHTML(stock),r.stock);assert.match(partage,/lien=factice/);assert.doesNotMatch(partage,/arbre=|compte=/);
  console.log('V4 : images et liens riches conservés, contexte multi-arbre et filtrage XSS OK');await ctx.close();
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
