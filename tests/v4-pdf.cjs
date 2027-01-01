const assert=require('node:assert/strict');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {lancer,contexte}=require('./navigateur.cjs');
const root=path.resolve(__dirname,'..');
function pdf(nombre) {
  const objs=['<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${nombre} /Kids [${Array.from({length:nombre},(_,i)=>`${3+i} 0 R`).join(' ')}] >>`];
  for(let i=0;i<nombre;i++)objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents ${nombre+3} 0 R >>`);
  const dessin='0 0 1 rg 40 40 220 320 re f';
  objs.push(`<< /Length ${dessin.length} >>\nstream\n${dessin}\nendstream`);
  let texte='%PDF-1.4\n',offsets=[0];objs.forEach((v,i)=>{offsets.push(Buffer.byteLength(texte));texte+=`${i+1} 0 obj\n${v}\nendobj\n`;});
  const xref=Buffer.byteLength(texte);
  texte+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(o=>`${String(o).padStart(10,'0')} 00000 n \n`).join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(texte);
}
const server=http.createServer((q,r)=>{
  const url=new URL(q.url,'http://localhost').pathname;
  if(url==='/v4/pdf-test.html'){
    r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end('<meta charset="utf-8"><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/v4/style.css"><dialog class="v4-vue" open><div class="v4-pages"></div></dialog><script src="/components/ui/primitives.js"></script><script src="/v4/vignettes.js"></script>');return;
  }
  if(url==='/fixture.pdf'){const body=pdf(34);r.writeHead(200,{'Content-Type':'application/pdf','Content-Length':body.length});r.end(body);return;}
  const local=path.join(root,url);
  if(!['/v4/vignettes.js','/vendor/pdfjs/pdf.min.js','/vendor/pdfjs/pdf.worker.min.js'].includes(url)
    && !/^\/(?:components\/ui|v4\/styles|css)\/[-\w.]+\.(?:js|css)$/.test(url) && url!=='/v4/style.css'){r.writeHead(404);r.end();return;}
  if(!fs.existsSync(local)){r.writeHead(404);r.end();return;}
  r.writeHead(200,{'Content-Type':url.endsWith('.css')?'text/css; charset=utf-8':'text/javascript; charset=utf-8'});r.end(fs.readFileSync(local));
});
(async()=>{
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const b=await lancer(),ctx=await contexte(b,390),p=await ctx.newPage();
  const base='http://127.0.0.1:'+server.address().port;
  try{
    await p.goto(base+'/v4/pdf-test.html');
    await p.evaluate(()=>{void V4pdf.pages('/fixture.pdf',document.querySelector('.v4-pages'));});
    await p.locator('canvas[aria-label="Page 1 sur 34"]').waitFor({timeout:20000});
    assert.equal(await p.locator('canvas').count(),1);
    const input=p.locator('input[aria-label="Numéro de page"]');await input.fill('34');await input.press('Tab');
    await p.locator('canvas[aria-label="Page 34 sur 34"]').waitFor({timeout:20000});
    assert.equal(await p.locator('canvas').count(),1);assert(await p.locator('[data-pdf-page="1"]').isDisabled());
    await p.locator('[data-pdf-zoom="1"]').click();
    await p.waitForFunction(()=>{const c=document.querySelector('canvas'),f=c?.parentElement;return c?.dataset.zoom==='3'&&c.getBoundingClientRect().width>f.clientWidth*1.4;});
    await p.evaluate(()=>document.querySelector('dialog').close());
    await p.waitForFunction(()=>document.querySelectorAll('canvas').length===0);
    console.log('PDF : 34 pages, dernière page, zoom, mémoire et libération OK');
  }finally{await ctx.close();await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
