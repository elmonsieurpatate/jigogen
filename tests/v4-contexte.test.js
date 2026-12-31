const assert = require('node:assert/strict');

(async () => {
  const { charger, etat, purgerContexte } = await import('../js/donnees.js');
  const { lire } = await import('../js/serveur.js');
  const gedcom = '0 HEAD\n0 @I1@ INDI\n1 NAME Test /Fictif/\n0 TRLR';
  let identite = 1, arbreId = 1, appelsMe = 0, apresMe = null;
  let headers = [];
  global.fetch = async (url, opts = {}) => {
    const endpoint = new URL(url).pathname.split('/').pop();
    headers.push([endpoint, opts.headers?.['X-Genea-User']]);
    let data = {};
    if (endpoint === 'me.php') {
      appelsMe++;
      const id = apresMe && appelsMe>1 ? apresMe : identite;
      return id ? new Response(JSON.stringify({id,email:'fictif@exemple.invalid',admin:false})) : new Response('{}',{status:401});
    }
    if(endpoint==='tree.php')data=arbreId?{user:arbreId,gedcom,version:1}:{public:true,gedcom};
    if(endpoint==='vues.php')data={vues:{}};
    if(endpoint==='settings.php')data={reglages:{}};
    if(endpoint==='media.php')data={chemins:[]};
    return new Response(JSON.stringify(data));
  };

  // Le chargement initial ne peut plus mélanger un compte et un arbre différents.
  arbreId=2;
  await assert.rejects(charger,/compte a changé/);
  assert.equal(etat.arbre,null);
  assert.equal(etat.compteId,0);

  arbreId=1; appelsMe=0; headers=[];
  await charger();
  assert.equal(etat.compteId,1);
  assert.equal(etat.arbre.personnes.size,1);
  assert(headers.some(([p,h])=>p==='tree.php'&&h==='1'));
  assert(headers.some(([p,h])=>p==='media.php'&&h==='1'));
  await lire('notes.php');
  assert(headers.some(([p,h])=>p==='notes.php'&&h==='1'));

  // Une session qui change après les lectures invalide le lot entier.
  appelsMe=0; apresMe=2;
  await assert.rejects(charger,/compte a changé/);
  assert.equal(etat.arbre,null);
  assert.equal(etat.compte,null);
  apresMe=null;
  purgerContexte();

  // Le visiteur anonyme est explicitement verrouillé sur l'absence de compte.
  identite=0; arbreId=0; headers=[];
  await charger();
  assert.equal(etat.compteId,0);
  assert(headers.some(([p,h])=>p==='tree.php'&&h==='0'));
  assert(headers.some(([p,h])=>p==='media.php'&&h==='0'));
  console.log('  V4 : 12 contrôles du contexte compte/arbre et des lectures OK');
})().catch(err=>{console.error(err);process.exitCode=1;});
