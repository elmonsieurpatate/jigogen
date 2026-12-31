const assert=require('node:assert/strict');
(async()=>{
 const {migrerAdresse}=await import('../v4/adresse-ancienne.js');
 const racine='https://example.invalid/app/';
 const m=hash=>migrerAdresse(racine+'?lien=factice'+hash,racine);
 assert.equal(m('#p=persons&q=%40I1%40'),null);
 assert.equal(m('#personnes/fiche%3A%40I1%40').url.hash,'#p=persons&q=%40I1%40&t=profile');
 assert.equal(m('#arbre').url.hash,'#p=tree');
 assert.equal(m('#connexion').url.searchParams.get('connexion'),'1');
 assert.equal(m('#connexion').url.searchParams.get('lien'),'factice');
 assert.equal(m('#biblio/doc%3A%40O1%40').url.href,racine+'legacy.html?lien=factice#biblio/doc%3A%40O1%40');
 assert.equal(m('#biblio/doc%3A%40O1%40').legacy,true);
 assert.equal(m('#personnes/nouveau').url.hash,'#p=persons&nouveau=1');
 console.log('  V4 : migration des anciens favoris et conservation du lien partagé OK');
})().catch(err=>{console.error(err);process.exitCode=1;});
