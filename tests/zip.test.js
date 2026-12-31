/** Les .zip : aller-retour, et lecture de ce qu'écrit un autre outil. */
const assert = require('assert');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

(async () => {
  const { makeZip, readZip, isZip, crc32 } = await import('../js/zip.js');
  assert.strictEqual(crc32(new TextEncoder().encode('123456789')), 0xCBF43926);
  const texte = '0 HEAD\n'.repeat(500), photo = new Blob([Uint8Array.from({ length: 300 }, (_, i) => i % 251)]);
  const zip = await makeZip([{ name: 'arbre é.ged', data: texte, compress: true }, { name: 'media/a.jpg', data: photo }]);
  assert.ok(await isZip(zip));
  assert.ok(zip.size < texte.length, 'le texte est compressé');
  const lus = await readZip(zip);
  assert.deepStrictEqual(lus.map(e => [e.name, e.size]), [['arbre é.ged', texte.length], ['media/a.jpg', 300]]);
  assert.strictEqual(await (await lus[0].blob()).text(), texte);
  assert.deepStrictEqual(new Uint8Array(await (await lus[1].blob()).arrayBuffer()), new Uint8Array(await photo.arrayBuffer()));

  // un autre outil le relit, et on relit le sien (compressé, et au format « 64 »)
  const fichier = path.join(os.tmpdir(), `zip-${process.pid}.zip`);
  const python = code => execFileSync('python3', ['-I', '-c', code, fichier]).toString();
  fs.writeFileSync(fichier, Buffer.from(await zip.arrayBuffer()));
  assert.strictEqual(python('import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); print(z.testzip(), len(z.namelist()))').trim(), 'None 2');
  python('import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_DEFLATED)\nz.writestr("dossier/","")\nf=z.open("dossier/b.ged","w",force_zip64=True); f.write(b"0 TRLR\\n"*100); f.close(); z.close()');
  const [sien, ...reste] = await readZip(new Blob([fs.readFileSync(fichier)]));
  fs.unlinkSync(fichier);
  assert.strictEqual(reste.length, 0, 'les dossiers sont ignorés');
  assert.strictEqual(await (await sien.blob()).text(), '0 TRLR\n'.repeat(100));
  assert.ok(!await isZip(new Blob(['0 HEAD'])));
  console.log('  zip — OK');
})().catch(e => { console.error(e); process.exit(1); });

(async()=>{
  const {relier,deposerPhotos}=await import('../js/archive-arbre.js');
  const texte='0 HEAD\n0 @O1@ OBJE\n1 FILE media/a.jpg\n0 TRLR\n';
  assert.throws(()=>relier(texte,['A/a.jpg','B/a.jpg']),/Plusieurs fichiers/);
  const a=relier(texte,['media/a.jpg']), b=relier(texte,['media/a.jpg']);
  assert.notStrictEqual(a.texte,b.texte,'deux imports ne réutilisent pas le chemin');
  assert(!a.texte.includes('FILE media/a.jpg'));
  assert.equal(relier(texte,[]).manquants.length,1);
  const avant=globalThis.fetch;
  try {globalThis.fetch=async()=>new Response(JSON.stringify({error:'conflict'}),{status:409,headers:{'Content-Type':'application/json'}});
    assert.equal(await deposerPhotos([{chemin:'media/a.jpg',blob:async()=>new Blob(['scan'])}],()=>{}),1,'409 = conflit, jamais succès supposé');
  } finally {globalThis.fetch=avant;}
})().catch(e=>{console.error(e);process.exit(1);});
