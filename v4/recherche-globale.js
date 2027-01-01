/** Une recherche unique pour l'accueil, la recherche rapide et la page complète.
 * Les résultats conservent leurs identifiants métier et leurs raisons de correspondre. */
window.V4recherche = (() => {
  const {esc,I}=V4ui;
  const groupes = [
    ['persons','Personnes','user'], ['sources','Sources et citations','book-open'],
    ['acts','Actes','file-text'], ['media','Médias','image'], ['notes','Notes','notebook-pen'],
    ['families','Familles','heart-handshake'], ['entourage','Entourage hors arbre','users-round'],
  ];
  const chaine = (...v) => v.flat(Infinity).filter(x=>x!==null&&x!==undefined&&x!=='').join(' ');
  const personnes = () => V4.personnes.map((p,i)=>{
    const nom=chaine(p.first,p.last)||'Personne sans nom', naissance=p.events.find(e=>e.type==='Naissance');
    const suivi=V4.ecriture?(V4.entourage??[]).filter(f=>!f.archive&&f.integration?.personne===V4.ids[i]):[];
    const detail=[p.entourage?'Entourage · hors arbre':'Famille',naissance?.date,naissance?.place,p.birthName,p.alias,p.variants].filter(Boolean).join(' · ');
    return {p,i,nom,detail,texte:chaine(nom,detail,p.occupation,p.residence,p.events.map(e=>chaine(e.date,e.place)),suivi.map(f=>chaine(f.prenom,f.nom,f.alias,f.notes,f.domiciles,f.metier)))};
  });
  const lienPersonne=i=>`data-person="${i}"`;
  const item=(titre,detail,texte,attributs,preuves=[])=>({titre,detail,texte:chaine(titre,detail,texte),attributs,preuves});
  function indexer() {
    const gens=personnes(), sources=new Map();
    for(const {p,i,nom} of gens)for(const s of p.sources){
      sources.set(s.id,item(s.title,[nom,s.reference,s.contexte].filter(Boolean).join(' · '),chaine(s.repository,s.url,s.notes,s.noteCitation,s.transcription),
        `data-person-source="${i}" data-source="${esc(s.id)}"`,[['Transcription',s.transcription],['Cote ou référence',s.reference],['Personne liée',nom],['Dépôt',s.repository]]));
    }
    const citees=new Set(gens.flatMap(({p})=>p.sources.map(s=>s.ref)));
    for(const s of V4.catalogueSources??[])if(!citees.has(s.id))sources.set(s.id,item(s.title,s.repository,chaine(s.url,s.notes,s.transcription),`data-global-source="${esc(s.id)}"`,[['Transcription',s.transcription],['Dépôt',s.repository]]));
    const docs=(V4.fichiers??[]).filter(f=>f.folder!=='trash'&&f.kind!=='source'&&(V4.ecriture||f.kind!=='note')).map(f=>{
      const noms=(f.people??[]).map(i=>gens[i]?.nom).filter(Boolean);
      const body=f.body?V4mediaUtil.plain(f.body):'';
      const texte=chaine(f.description,f.texte,f.lien,body,(f.pieces??[]).flatMap(p=>[p.name,p.chemin,p.lien]),noms);
      return {kind:f.kind,...item(f.name,[f.format,...noms].filter(Boolean).join(' · '),texte,`data-global-media="${esc(f.id)}"${f.kind==='note'?' data-global-notes="1"':''}`,
        [['Personne liée',noms.join(' ')],['Texte ou transcription',chaine(body,f.texte)],['Lien ou nom du fichier',chaine(f.lien,(f.pieces??[]).flatMap(p=>[p.name,p.chemin,p.lien]))]])};
    });
    return {
      persons:gens.filter(x=>!x.p.entourage).map(x=>item(x.nom,x.detail,x.texte,lienPersonne(x.i),[['Nom ou variante',chaine(x.nom,x.p.birthName,x.p.alias,x.p.variants)],['Date ou lieu',chaine(x.p.events.map(e=>chaine(e.date,e.place)))],['Profession ou domicile',chaine(x.p.occupation,x.p.residence)]])),
      sources:[...sources.values()],
      acts:(V4.actes??[]).map((a,i)=>item(a[0],a.slice(1,4).join(' · '),chaine(a.slice(0,5),a[7]?.transcription,(a[7]?.personnes??[]).map(p=>p.nom),a[7]?.pages,a[7]?.liens),`data-global-act="${i}"`,[['Transcription',a[7]?.transcription],['Personne liée',chaine((a[7]?.personnes??[]).map(p=>p.nom))],['Cote ou référence',chaine(a[7]?.pages)]])),
      media:docs.filter(f=>f.kind!=='note'), notes:docs.filter(f=>f.kind==='note'),
      entourage:V4.ecriture?gens.filter(x=>x.p.entourage).map(x=>item(x.nom,x.detail,x.texte,lienPersonne(x.i))).concat((V4.entourage??[]).filter(f=>!f.archive&&!f.integration?.personne).map(f=>item(chaine(f.prenom,f.nom),'Entourage · hors arbre · '+chaine(f.metier,f.naissance,f.deces),chaine(f.domiciles,f.notes,f.nomNaissance,f.alias,f.lieuNaissance,f.lieuDeces,f.liens.map(l=>chaine(l.type,l.date,l.lieu,l.notes))),`data-ent-ouvrir="${f.id}"`))):[],
      families:(V4.familles??[]).map(f=>item(f.conjoints.map(p=>p.nom).join(' – ')||'Parents non renseignés',f.mariage?.date??'',chaine([...f.conjoints,...f.enfants].map(p=>p.nom),f.mariage?.lieu),`data-global-family="${esc(f.id)}"`,[['Membre de la famille',chaine([...f.conjoints,...f.enfants].map(p=>p.nom))]])),
    };
  }
  let cache=null;
  addEventListener('v4-relu',()=>{cache=null;});
  function trouver(q) {
    if(!q.trim())return groupes.filter(([id])=>!['notes','entourage'].includes(id)||V4.ecriture).map(([id,label,icon])=>({id,label,icon,items:[]}));
    cache??=indexer();
    return groupes.filter(([id])=>!['notes','entourage'].includes(id)||V4.ecriture).map(([id,label,icon])=>({id,label,icon,items:cache[id].filter(r=>V4contient(r.texte,q)).map(r=>({...r,raison:r.preuves.find(([,t])=>t&&V4contient(t,q))?.[0]??'Titre ou informations'}))}));
  }
  function ligne(r,icon,raison=false) {
    return `<button type="button" class="rg-resultat" ${r.attributs}>${I(icon)}<span class="jg-menu-copy">${esc(r.titre)}${r.detail?`<small>${esc(r.detail)}</small>`:''}${raison?`<small class="rg-raison">Correspondance : ${esc(r.raison)}</small>`:''}</span>${I('chevron-right')}</button>`;
  }
  const total = resultats => resultats.reduce((n,g)=>n+g.items.length,0);
  function rapide(q) {
    const trouve=trouver(q);
    return {total:total(trouve),html:trouve.filter(g=>g.items.length).map(g=>`<div class="jg-menu-label">${g.label} (${g.items.length})</div>${g.items.slice(0,5).map(r=>ligne(r,g.icon)).join('')}`).join('')};
  }
  function page(q,categorie='all',limite=12) {
    const trouve=trouver(q),n=total(trouve);
    const filtres=[{id:'all',label:'Tout',items:{length:n}},...trouve];
    const choix=filtres.map(g=>`<button type="button" class="rg-filtre" aria-pressed="${categorie===g.id}" data-recherche-type="${g.id}">${g.label.split(' et ')[0]} <span>${g.items.length}</span></button>`).join('');
    const sections=trouve.filter(g=>g.items.length&&(categorie==='all'||categorie===g.id)).map(g=>`<section class="jg-panel rg-section"><h2 class="jg-panel-title">${I(g.icon)} ${g.label} <span>${g.items.length}</span></h2>${g.items.slice(0,limite).map(r=>ligne(r,g.icon,true)).join('')}${g.items.length>limite?`<button type="button" class="rg-plus" data-recherche-plus="${g.id}">Voir plus de résultats (${g.items.length-limite}) ${I('chevron-down')}</button>`:''}</section>`).join('');
    return `<section class="rg-page"><header><h1>Rechercher dans mon arbre</h1><p>Personnes, variantes de noms, dates, lieux, actes et transcriptions.</p></header>
      <label class="rg-champ jg-input">${I('search')}<input type="search" data-recherche="globale" aria-label="Rechercher dans mon arbre" placeholder="Nom, lieu, année, cote…" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></label>
      <div data-resultats><nav class="rg-filtres" aria-label="Type de résultat">${choix}</nav><p role="status" class="rg-bilan">${q.trim()?`${n} résultat${n!==1?'s':''} dans l’arbre`:'Saisissez quelques mots pour commencer.'}</p>
      ${sections||`<div class="jg-panel rg-vide">${I('search')}<b>${q.trim()?'Aucun résultat dans cette catégorie':'Tout votre arbre à portée de recherche'}</b><p>${q.trim()?'Essayez une autre variante du patronyme, une date ou une commune.':'Exemple : un nom et une année, ou le texte d’un acte.'}</p></div>`}</div></section>`;
  }
  return {rapide,page,trouver};
})();
