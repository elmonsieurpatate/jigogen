window.JigoMedia = (() => {
  const ROOT = 'root', RESEARCH = 'research', TRASH = 'trash', ALL = 'associated';
  const clone = x => JSON.parse(JSON.stringify(x));
  const {normalize,byteLabel,dateLabel,safeLink,cleanHTML,plain}=V4mediaUtil;
  function create({app,renderApp,filtrer,people,I,esc}){
    const data={folders:V4.dossiers,files:V4.fichiers};
    const personRoot=p=>`person-${V4.ids[p]??p}`;
    const canonique=id=>V4mediaClassement.canonique?.(id)??id;
    const dossierIndex=new Map(),enfantsIndex=new Map(),sourcesParDossier=new Map();
    let catalogueIndex=null;
    let personnesFichier=new WeakMap(),compteurs=new Map();
    function indexer(){
      // Les titres et la liste des enquêtes viennent du suivi, pas d’une copie des dossiers.
      const recherches=[...V4mediaClassement.enquetes(data.files,data.folders).values()];
      data.folders.splice(0,data.folders.length,...data.folders.filter(d=>d.virtuel!=='enquete'),...recherches);
      dossierIndex.clear();enfantsIndex.clear();sourcesParDossier.clear();catalogueIndex=null;personnesFichier=new WeakMap();compteurs.clear();
      for(const d of data.folders){
        dossierIndex.set(d.id,d);
        const parent=canonique(d.parent);
        if(!enfantsIndex.has(parent))enfantsIndex.set(parent,[]);
        enfantsIndex.get(parent).push(d);
      }
      for(const liste of enfantsIndex.values())liste.sort((a,b)=>a.name.localeCompare(b.name,'fr'));
    }
    function syncPeople(){
      const dossiers=V4mediaClassement.construire(V4.ids,people,data.files,data.folders);
      data.folders.splice(0,data.folders.length,...dossiers);indexer();
    }
    syncPeople();
    let scope=null, notes=false, folder=ROOT, avantTous=ROOT, search='', personFilter='', typeFilter='', dansDossier=false, view=(()=>{try{return localStorage.getItem('v4-media-vue')||(matchMedia('(max-width:600px)').matches?'list':'grid')}catch{return 'grid'}})(), selected=null, modal=null, feedback='', sort='name', url=null;
    const drafts=new Map();const expanded=new Set([ROOT,'branches','research']);
    const F=id=>dossierIndex.get(canonique(id));
    const file=id=>data.files.find(f=>f.id===id);
    const root=()=>notes&&scope===null?RESEARCH:scope===null?ROOT:personRoot(scope);
    const recherche=()=>root()===RESEARCH;
    const dossierRecherche=id=>path(id).includes(RESEARCH);
    const isSources=id=>F(id)?.virtuel==='sources';
    const peutRecevoir=id=>id!==TRASH&&id!==ALL&&recherche()===dossierRecherche(id)&&(id===ROOT||Boolean(F(id))&&!['partage','partages'].includes(F(id).virtuel));
    const catalogue=()=>catalogueIndex??=V4mediaClassement.sourcesPour(V4.catalogueSources,V4.personnes,null);
    function sourceRows(id){
      if(sourcesParDossier.has(id))return sourcesParDossier.get(id);
      const p=F(id)?.person??null;
      const rows=catalogue().filter(r=>{
        const f=file('s'+r.id);
        if(f?.folder==='trash'||f&&dossierRecherche(f.folder)&&!linkedPeople(f).length)return false;
        if(f?.classementExplicite)return f.folder===id;
        return p===null||r.citations.some(c=>c.personne===p)||Boolean(f?.people?.includes(p));
      });sourcesParDossier.set(id,rows);return rows;
    }
    const folderLabel=id=>id===ROOT?'Médiathèque':id===RESEARCH?'Dossiers':id===TRASH?'Corbeille':id===ALL?'Tous les fichiers':F(id)?.name||'Dossier';
    const children=id=>(enfantsIndex.get(canonique(id))??[]).filter(d=>d.id!==RESEARCH||recherche());
    function path(id){id=canonique(id);if(id===ROOT||id===RESEARCH||id===TRASH||id===ALL)return [id];const chain=[],seen=new Set();while(id&&!seen.has(id)){seen.add(id);chain.unshift(id);if(id===ROOT||id===RESEARCH)break;id=canonique(F(id)?.parent);}return chain;}
    const inScope=id=>scope===null||path(id).includes(personRoot(scope));
    const inheritedPerson=id=>path(id).map(F).filter(Boolean).find(f=>Number.isInteger(f.person))?.person;
    function linkedPeople(f){
      if(personnesFichier.has(f))return personnesFichier.get(f);
      const p=inheritedPerson(f.folder),liste=Array.from(new Set([...(f.people||[]),...(Number.isInteger(p)?[p]:[])]));
      personnesFichier.set(f,liste);return liste;
    }
    const personNames=f=>linkedPeople(f).map(p=>people[p]).filter(Boolean);
    const citees=f=>{if(f.kind!=='note'||!window.V4liens)return '';const dejà=linkedPeople(f),rangs=[...new Set(V4liens.trouver(f.name+' . '+plain(f.body)).flatMap(t=>t.qui))].filter(p=>!dejà.includes(p)&&people[p]);return rangs.length?`<span><b>Aussi cités</b> ${rangs.map(p=>JigoUI.button(`type="button" class="v4-nom" data-person="${p}"`, String(esc(people[p])))).join(' ')}</span>`:'';};
    const citesEnClair=f=>{if(f.kind!=='note'||!window.V4liens)return '';const noms=[...new Set(V4liens.trouver(f.name+' . '+plain(f.body)).flatMap(t=>t.qui))].filter(p=>people[p]).slice(0,4).map(p=>people[p]);return noms.length?`<span class="mx-person-names">${esc(noms.join(', '))}</span>`:'';};
    const liensPersonnes=f=>linkedPeople(f).filter(p=>people[p]).map(p=>JigoUI.button(`type="button" class="v4-nom" data-person="${p}"`, String(esc(people[p])))).join(' ');
    const destinationMedia=(f,d)=>V4mediaClassement.destinationPour(f,d.personId,data.folders,V4.ids[inheritedPerson(f.folder)]);
    const destinataires=f=>V4mediaClassement.destinataires(f,V4.ids[inheritedPerson(f.folder)],V4.ids);
    const smartContient=(f,d)=>(f.kind!=='source'||f.folder===d.id)&&!(f.classementExplicite&&Number.isInteger(inheritedPerson(f.folder))&&inheritedPerson(f.folder)!==d.person)&&linkedPeople(f).includes(d.person)&&destinationMedia(f,d)===d.id;
    const dans=(f,id)=>{const d=F(id);return d?.smart?(linkedPeople(f).includes(d.person)&&path(destinationMedia(f,d)).includes(id)):id===personRoot(d?.person)?linkedPeople(f).includes(d.person):path(f.folder).includes(id);};
    function count(id){
      if(compteurs.has(id))return compteurs.get(id);
      const d=F(id);

      const n=data.files.filter(f=>f.folder!=='trash'&&(dossierRecherche(id)||!dossierRecherche(f.folder)||linkedPeople(f).length)&&!(isSources(id)&&f.kind==='source')&&(d?.virtuel==='partage'?destinataires(f).includes(d.destinataire):d?.smart?smartContient(f,d):f.folder===id)).length;
      compteurs.set(id,n);return n;
    }
    const countLabel=id=>{const n=count(id)+(isSources(id)?sourceRows(id).length:0);return `${n} document${n===1?'':'s'}`;};
    const revealFile=()=>requestAnimationFrame(()=>{const n=app.querySelector('.mx-inspector');if(!n)return;if(matchMedia('(max-width:1100px)').matches)n.querySelector('[data-mx-close]')?.focus({preventScroll:true});else n.scrollIntoView({block:'nearest',behavior:'smooth'});});
    const pathLabel=id=>{const c=path(id);return (c[0]===RESEARCH?c:c.slice(1)).map(folderLabel).join(' / ')||'Médiathèque';};
    const hint=(s)=>`<span class="mx-muted">${esc(s)}</span>`;
    const button=V4ui.bouton,iconButton=V4ui.icone;
    function switchScope(p,n){if(scope===p&&notes===n)return;getDraft();scope=p;notes=n;choisis.clear();menu=null;folder=root();avantTous=folder;search='';personFilter='';typeFilter='';dansDossier=false;selected=null;modal=null;feedback='';expanded.add(root());if(!desktop)arborescenceOuverte=false;}
    function openFolder(id){if(V4nav.differerNavigation(()=>openFolder(id)))return;id=canonique(id);if(id!==ROOT&&id!==TRASH&&id!==ALL&&!F(id))return;getDraft();choisis.clear();menu=null;if(id===ALL&&folder!==ALL)avantTous=folder;folder=id;path(id).forEach(x=>expanded.add(x));selected=null;search='';personFilter='';typeFilter='';feedback='';if(!desktop)arborescenceOuverte=false;renderApp();
      if(!desktop&&scope!==null)requestAnimationFrame(()=>app.querySelector('.mx-navigation')?.scrollIntoView({block:'start'}));
    }
    function treeNode(id,level){
      const sub=children(id),opened=expanded.has(id),label=folderLabel(id);
      return `<div class="mx-tree-node" data-depth="${Math.min(12,level)}"><div class="mx-tree-row ${folder===id?'active':''}">${sub.length?JigoUI.button(`type="button" class="mx-expand" data-mx-expand="${esc(id)}" aria-label="${opened?'Replier':'Déplier'} ${esc(label)}" aria-expanded="${opened}"`, String(I(opened?'chevron-down':'chevron-right'))):'<span class="mx-expand-space"></span>'}${JigoUI.button(`type="button" class="mx-tree-folder" data-mx-folder="${esc(id)}" ${folder===id?'aria-current="location"':''}`, `${I(opened&&sub.length?'folder-open':'folder')}<span>${esc(label)}</span>`)}</div>${opened?sub.map(f=>treeNode(f.id,level+1)).join(''):''}</div>`;
    }
    let inclureProches=false;
    function correspondance(f, personne) {
      const associes=linkedPeople(f);
      if(associes.includes(personne))return {direct:true, personnes:[personne]};
      if(!inclureProches)return null;
      const proches=V4.liens.flatMap(l=>l.a===personne?[l.b]:l.b===personne?[l.a]:[]);
      const parents=new Set(V4.liens.filter(l=>l.type==='parent'&&l.b===personne).map(l=>l.a));
      proches.push(...V4.liens.filter(l=>l.type==='parent'&&parents.has(l.a)).map(l=>l.b));
      const trouves=associes.filter(p=>proches.includes(p));
      return trouves.length?{direct:false,personnes:trouves}:null;
    }
    const piecesDe=f=>f.pieces?.length?f.pieces:[{name:f.name,src:f.src,lien:f.lien,format:f.format,chemin:f.chemin}];
    function searchResults(){
      const q=normalize(search),filter=personFilter===''?null:Number(personFilter),hasSearch=Boolean(q)||filter!==null||Boolean(typeFilter);
      const sources=isSources(folder)?new Map(sourceRows(folder).map(r=>[r.id,r])):null;
      return data.files.filter(f=>{
        if(folder===TRASH)return (!typeFilter||estType(f,typeFilter))&&f.folder===TRASH&&(!q||V4contient([f.name,plain(f.body),f.texte,f.lien].join(' '),q));
        if(f.folder===TRASH)return false;
        // Les dossiers d'enquête ne sont pas un nouveau classement des documents personnels.
        // Un document historique déjà associé garde sa visibilité sur les fiches correspondantes.
        if(recherche()?!dossierRecherche(f.folder):dossierRecherche(f.folder)&&!linkedPeople(f).length)return false;
        if(typeFilter&&!estType(f,typeFilter))return false;
        const partage=F(folder);
        if(partage?.virtuel==='partages')return false;
        if(partage?.virtuel==='partage'&&!destinataires(f).includes(partage.destinataire))return false;
        if(sources&&f.kind==='source'){const r=sources.get(f.source);return Boolean(r)&&(filter===null||correspondance(f,filter)||r.citations.some(c=>c.personne===filter))&&(!q||sourceContient(r,q));}
        if(sources&&f.folder!==folder)return false;
        if(hasSearch&&dansDossier&&folder!==ALL&&!dans(f,folder)&&!(folder==='research'&&path(f.folder).includes(folder)))return false;
        if(scope!==null&&!linkedPeople(f).includes(scope)&&!inScope(f.folder))return false;
        if(filter!==null&&!correspondance(f,filter))return false;
        if(q&&!(f.kind==='source'&&catalogue().some(r=>r.id===f.source&&sourceContient(r,q)))&&!V4contient([f.name,f.description,f.format,pathLabel(f.folder),...personNames(f),...linkedPeople(f).flatMap(i=>[V4.personnes[i]?.birthName,V4.personnes[i]?.alias,V4.personnes[i]?.variants]),plain(f.body),f.texte,f.lien,...piecesDe(f).flatMap(p=>[p.name,p.chemin,p.lien])].join(' '),q))return false;
        if(hasSearch||folder===ALL||F(folder)?.virtuel==='partage')return true;
        const d=F(folder);
        if(d?.smart)return smartContient(f,d);
        return f.folder===folder;
      }).sort((a,b)=>sort==='date'?(b.updated||'').localeCompare(a.updated||''):a.name.localeCompare(b.name,'fr'));
    }
    const visibleFolders=()=>search||personFilter!==''||typeFilter||folder===TRASH||folder===ALL?[]:children(folder);
    const apercuDe=f=>piecesDe(f).find(p=>p.src&&!p.manquant&&/^(png|jpe?g|webp|gif|pdf)$/i.test(p.format||''));
    const image=f=>Boolean(apercuDe(f)&&/^(png|jpe?g|webp|gif)$/i.test(apercuDe(f).format||''));
    const genre=f=>f.kind==='source'?'source':f.kind==='note'?'texte':image(f)?'image':/^pdf$/i.test(apercuDe(f)?.format||f.format||'')?'pdf':f.lien||f.format==='Lien'?'lien':f.format==='Texte'?'texte':'autre';
    const types=[['','Tous les types'],['acte','Actes'],['image','Images'],['pdf','PDF'],['texte','Notes / textes'],['lien','Liens'],['source','Sources'],['autre','Autres fichiers']];
    const estType=(f,t)=>t==='acte'?['naissance','mariage','deces','recensement','militaire'].includes(f.categorie)||V4mediaClassement.categoriePersonne(f)==='actes'||f.kind==='source'&&catalogue().some(r=>r.id===f.source&&/acte|naissance|mariage|deces|bapteme|recensement|militaire/.test(normalize(r.source.type))):genre(f)===t;
    const ICONES={source:'book-open',image:'image',pdf:'file-pdf',lien:'link-2',texte:'file-text',autre:'archive'};
    const fileIcon=f=>ICONES[genre(f)];
    /** Dans la fiche d'une personne, son nom ne se répète ni sous les fichiers ni dans les chemins. */
    const autres=f=>linkedPeople(f).filter(p=>p!==scope).map(p=>people[p]).filter(Boolean);
    const ou=(id,f)=>{if(F(folder)?.smart&&f&&smartContient(f,F(folder)))return folderLabel(folder);const c=path(id),i=scope===null?0:c.indexOf(root());return i>0?c.slice(i+1).map(folderLabel).join(' / ')||'Ses fichiers':pathLabel(id);};
    const sourceContient=(r,q)=>V4contient([r.source.title,r.source.date,r.source.type,r.source.repository,r.source.notes,r.source.transcription,...r.citations.flatMap(c=>[people[c.personne],c.source.reference,c.source.noteCitation,c.source.transcriptionCitation])].join(' '),q);
    const sourceDansDossier=f=>isSources(folder)&&f.kind==='source';
    const ouvrirFichier=f=>sourceDansDossier(f)?`data-source-catalogue="${esc(f.source)}"`:`data-mx-file="${esc(f.id)}"`;
    const fileMeta=f=>{
      const match=personFilter!==''?correspondance(f,Number(personFilter)):null;
      const relation=match?(match.direct?'Associé à la personne recherchée':'Via un proche : '+match.personnes.map(p=>people[p]).filter(Boolean).join(', ')):'';
      const r=sourceDansDossier(f)?sourceRows(folder).find(r=>r.id===f.source):null;
      const citations=r?r.citations.filter(c=>F(folder)?.person==null||c.personne===F(folder).person).length:null;
      return [f.kind==='note'?'Texte enrichi':f.format||'Fichier',citations===null?'':`${citations} citation${citations===1?'':'s'}`,byteLabel(f.size),relation].filter(Boolean).join(' · ');
    };
    const vuePartage=()=>F(folder)?.virtuel==='partage';
    function infoPartage(f){
      const p=inheritedPerson(f.folder),origine=Number.isInteger(p)&&people[p]?pathLabel(f.folder):f.folder===ROOT?'Médiathèque':`Médiathèque / ${pathLabel(f.folder)}`;
      const rangs=destinataires(f).filter(i=>people[i]),cible=F(folder)?.destinataire;
      const ordonnes=[...new Set([...(rangs.includes(cible)?[cible]:[]),...rangs])];
      const explicite=Boolean(f.directPeople?.length||f.kind!=='source'&&f.classementExplicite);
      return {origine,rangs:ordonnes,libelle:explicite?'Partagé avec':'Associé à'};
    }
    function resumePartage(f,avecOrigine=false){
      const {origine,rangs,libelle}=infoPartage(f),noms=rangs.slice(0,2).map(i=>people[i]),reste=rangs.length-noms.length;
      return `${avecOrigine?`<span class="mx-tile-meta">Origine : ${esc(origine)}</span>`:''}<span class="mx-person-names"><b>${esc(libelle)} :</b> ${esc(noms.join(', ')||'Personne')}${reste?` · +${reste} autre${reste===1?'':'s'}`:''}</span>`;
    }
    function detailsPartage(f){const {origine,rangs,libelle}=infoPartage(f);return `<span><b>Origine du document</b> ${esc(origine)}</span><details class="mx-partage-details"><summary>${esc(libelle)} (${rangs.length})</summary><div>${rangs.map(i=>JigoUI.button(`type="button" class="v4-nom" data-person="${i}"`, String(esc(people[i])))).join(' ')||'Aucune personne'}</div></details>`;}
    function choixContenu(){return `<div class="mx-scope-switch" role="group" aria-label="Vue des fichiers">${JigoUI.button(`type="button" class="puce" data-mx-contenu="dossier" aria-label="Par dossier" title="Par dossier" aria-pressed="${folder!==ALL}"`, `${I('folder')}<span>Par dossier</span>`)}${JigoUI.button(`type="button" class="puce" data-mx-contenu="tous" aria-label="Tous les fichiers" title="Tous les fichiers" aria-pressed="${folder===ALL}"`, `${I('list')}<span class="mx-scope-full">Tous les fichiers</span><span class="mx-scope-short" aria-hidden="true">Tous</span>`)}</div>`;}
    let arborescenceOuverte=false;
    let desktop=window.innerWidth>900;
    addEventListener('resize',()=>{const d=window.innerWidth>900;if(d===desktop)return;desktop=d;const t=app.querySelector('.mx-tree');if(t)t.open=d||arborescenceOuverte;});
    function tree(){
      return `<aside class="mx-sidebar"><details id="mx-arborescence" class="mx-tree" ${desktop||arborescenceOuverte?'open':''}><summary>Arborescence</summary><div class="mx-tree-title"><span>${scope===null?'DOSSIERS':'MÉDIAS DE LA PERSONNE'}</span></div><div class="mx-tree-content">${treeNode(root(),0)}${scope===null?JigoUI.button(`type="button" class="mx-special ${folder===TRASH?'active':''}" data-mx-folder="${TRASH}"`, `${I('trash-2')}<span>Corbeille</span>`):''}</div></details></aside>`;
    }
    function parentDossier(){
      if(folder===ALL)return avantTous===ROOT||F(avantTous)?avantTous:root();
      if(folder===TRASH)return root();
      if(folder===root())return null;
      const chemin=path(folder),parent=chemin.at(-2);
      return parent&&path(parent).includes(root())?parent:root();
    }
    const nomChemin=id=>scope!==null&&id===root()?'Médias':folderLabel(id);
    function breadcrumb(){
      if(folder===TRASH||folder===ALL)return `${JigoUI.button(`type="button" class="mx-crumb" data-mx-folder="${esc(root())}" title="${esc(nomChemin(root()))}"`, String(esc(nomChemin(root()))))}${I('chevron-right')}<span class="mx-crumb-current" aria-current="location">${esc(folderLabel(folder))}</span>`;
      const chain=path(folder),start=scope===null?0:Math.max(0,chain.indexOf(root()));
      return chain.slice(start).map((id,i)=>`${i?I('chevron-right'):''}${JigoUI.button(`type="button" class="mx-crumb ${id===folder?'mx-crumb-current':''}" data-mx-folder="${esc(id)}" title="${esc(nomChemin(id))}" ${id===folder?'aria-current="location"':''}`, String(esc(nomChemin(id))))}`).join('');
    }
    function navigation(){
      const parent=parentDossier();
      return `<div class="mx-navigation"><nav class="mx-breadcrumb" aria-label="Chemin du dossier">${parent!==null?iconButton('Remonter au dossier parent : '+nomChemin(parent),'arrow-up','data-mx-parent'):''}<div class="mx-path">${breadcrumb()}</div>${V4.ecriture&&folder!==root()&&F(folder)?.note?iconButton('Options du dossier','settings-2',`data-mx-folder-actions="${esc(folder)}"`):''}${JigoUI.button(`type="button" class="jg-button mx-tree-toggle" data-mx-tree-toggle aria-label="Afficher les dossiers" aria-expanded="${arborescenceOuverte}" aria-controls="mx-arborescence" title="Afficher les dossiers"`, `${I('folder-open')}<span>Dossiers</span>`)}</nav></div>`;
    }
    function personSelect(){return scope===null&&!recherche()?`<div class="mx-person-filter">${I('users-round')}${V4choix.champ({choisie:personFilter,attrs:'data-mx-person-filter',placeholder:'Rechercher par personne…'})}</div>`:'';}
    function filtreProches(){return scope===null&&!recherche()?`${JigoUI.label("class=\"mx-check\"", `${JigoUI.input(`type="checkbox" data-mx-proches ${inclureProches?'checked':''} ${personFilter===''?'disabled':''}`)} Inclure parents, enfants, conjoints et fratrie`)}`:'';}
    function allerFiche(){const p=scope!==null||recherche()?null:personFilter!==''?Number(personFilter):inheritedPerson(folder);return Number.isInteger(p)&&people[p]?`<div class="v4-vers-fiche">${button(`Voir la fiche de ${people[p]}`,'user',`data-person="${p}"`)}</div>`:'';}
    let filtresOuverts=false;
    function toolbar(){
      const source=isSources(folder);
      const filtres=personFilter!==''||typeFilter||dansDossier||sort!=='name';
      return `<div class="mx-main-toolbar"><div class="mx-tools-left">${JigoUI.label("class=\"mx-search\"", `${I('search')}${JigoUI.input(`type="search" name="q" autocomplete="off" enterkeyhint="search" data-mx-search value="${esc(search)}" placeholder="${esc(dansDossier&&folder!==root()&&folder!==ALL?(desktop?'Dans ce dossier':'Ce dossier'):desktop&&folder!==root()&&folder!==ALL?'Rechercher partout':desktop?'Rechercher…':innerWidth<360?'Mot-clé':'Chercher…')}" aria-label="${recherche()?'Rechercher dans les dossiers':'Rechercher dans les médias'}"`)}`)}</div>${personSelect()}<div class="mx-tools-right">${`<div class="mx-view-switch">${JigoUI.button(`type="button" data-mx-view="list" aria-label="Liste" aria-pressed="${view==='list'}"`, String(I('list')))}${JigoUI.button(`type="button" data-mx-view="grid" aria-label="Galerie" aria-pressed="${view==='grid'}"`, String(I('layout-grid')))}</div>`}${JigoUI.button(`type="button" class="jg-iconbtn mx-filter-toggle" data-mx-filtres aria-label="Filtres et tri" aria-expanded="${filtresOuverts}" aria-pressed="${filtres}"`, String(I('settings-2')))}</div>${filtresOuverts?`<div class="mx-advanced">${filtreProches()}${JigoUI.label("", `Type ${JigoUI.select("class=\"mx-sort\" data-mx-type aria-label=\"Type de document\"", String(types.map(([id,n])=>`<option value="${id}" ${typeFilter===id?'selected':''}>${n}</option>`).join('')))}`)}${!source&&folder!==root()&&folder!==TRASH&&folder!==ALL?JigoUI.label("class=\"mx-check\"", `${JigoUI.input(`type="checkbox" data-mx-dans-dossier ${dansDossier?'checked':''}`)} Limiter la recherche à ce dossier`):''}${JigoUI.label("", `Tri ${JigoUI.select("class=\"mx-sort\" data-mx-sort aria-label=\"Tri\"", `<option value="name" ${sort==='name'?'selected':''}>Nom</option><option value="date" ${sort==='date'?'selected':''}>${source?'Date':'Modification'}</option>`)}`)}</div>`:''}</div>`;
    }
    const choisis=new Set();
    let menu=null;
    const glisser=id=>V4.ecriture?`draggable="true" data-mx-glisser="${esc(id)}"`:'';
    const compte=f=>(children(f.id).length?`${children(f.id).length} dossier${children(f.id).length===1?'':'s'} · `:'')+countLabel(f.id);
    const action=(texte,icone,attrs,danger=false)=>JigoUI.button(`type="button" role="menuitem" class="${danger?'danger':''}" ${attrs}`, `${I(icone)}<span>${esc(texte)}</span>`);
    /** Le bouton « ⋯ » d'un fichier ou d'un dossier, et ce qu'il propose. */
    function points(f,dossier=false){
      if(dossier&&!(f.note&&V4.ecriture))return '';
      const id=esc(f.id),actions=dossier?action('Ouvrir','folder-open',`data-mx-folder="${id}"`)+action('Renommer ou déplacer','settings-2',`data-mx-folder-actions="${id}"`)
        :action('Ouvrir','file-text',`data-mx-file="${id}"`)+(V4.ecriture&&folder!==TRASH&&f.kind==='note'?action('Modifier le texte','pencil',`data-mx-file="${id}"`):'')+(V4.ecriture&&folder!==TRASH&&aUnTexte(f)?action('Modifier le texte','pencil',`data-mx-faire="rediger" data-id="${id}"`):'')+(piecesDe(f).some(p=>p.src&&!p.manquant)?action('Voir en grand','search',`data-mx-grand="${id}" data-piece="${piecesDe(f).findIndex(p=>p.src&&!p.manquant)}"`):'')+action(!f.src&&!f.texte&&f.lien?'Ouvrir le lien':'Télécharger','download',`data-mx-faire="download" data-id="${id}"`)
        +(!V4.ecriture?'':folder===TRASH?action('Restaurer','archive',`data-mx-faire="restore" data-id="${id}"`):action('Renommer','pencil',`data-mx-faire="rename-file" data-id="${id}"`)+action('Déplacer','folder-input',`data-mx-faire="move-file" data-id="${id}"`)+(recherche()?'':action('Partager','users-round',`data-mx-faire="associate" data-id="${id}"`))+action('Mettre à la corbeille','trash-2',`data-mx-faire="trash" data-id="${id}"`,true));
      return `${JigoUI.button(`type="button" class="mx-points" data-mx-menu="${id}" aria-label="Actions pour ${esc(f.name)}" aria-haspopup="menu" aria-expanded="${menu===f.id}"`, String(I('more')))}${menu===f.id?`<div class="mx-pop" role="menu">${actions}</div>`:''}`;
    }
    const coche=f=>V4.ecriture?JigoUI.button(`type="button" class="mx-coche" role="checkbox" aria-checked="${choisis.has(f.id)}" aria-label="Sélectionner ${esc(f.name)}" data-mx-cocher="${esc(f.id)}"`, String(choisis.has(f.id)?I('check'):'')):'';
    /** La miniature : la photo, la première page du PDF, le début du texte, sinon l'icône du type. */
    function miniature(f){
      const g=genre(f),apercu=apercuDe(f),texte=g==='texte'?plain(f.body||f.texte||'').trim().slice(0,220):'';
      const contenu=g==='image'?`<img class="v4-vignette" src="${esc(apercu?.src??f.src)}" alt="" loading="lazy" draggable="false">`:texte?`<span class="mx-extrait">${esc(texte)}</span>`:I(fileIcon(f));
      return `<span class="v4-image ${g}" ${g==='pdf'&&apercu?.src?`data-pdf="${esc(apercu.src)}"`:''}>${contenu}<span class="mx-genre">${I(fileIcon(f))}${esc(piecesDe(f).length>1?piecesDe(f).length+' pièces':g==='texte'?'Texte':g==='lien'?'Lien':apercu?.format||f.format||'Fichier')}</span></span>`;
    }
    function folderTile(f){return JigoUI.card("div", `class="mx-carte dossier" ${f.note?glisser(f.id):''} data-mx-cible="${esc(f.id)}"`, `${JigoUI.button(`type="button" class="mx-grid-tile mx-folder-tile" data-mx-folder="${esc(f.id)}" title="${esc(f.name)}"`, `<span class="v4-image dossier">${I('folder')}</span><span class="mx-tile-name">${esc(f.name)}</span><span class="mx-tile-meta">${compte(f)}</span>`)}${points(f,true)}`);}
    function fileTile(f){return JigoUI.card("div", `class="mx-carte ${selected===f.id?'active':''} ${choisis.has(f.id)?'choisie':''}" ${glisser(f.id)}`, `${JigoUI.button(`type="button" class="mx-grid-tile" ${ouvrirFichier(f)}`, `${miniature(f)}<span class="mx-tile-name">${esc(f.name)}</span><span class="mx-tile-meta">${esc(fileMeta(f))}${search||personFilter!==''?' · '+esc(pathLabel(f.folder)):''}</span>${vuePartage()?resumePartage(f,true):autres(f).length?`<span class="mx-tile-people">${scope===null?'':'Avec '}${esc(autres(f).join(', '))}</span>`:''}`)}${coche(f)}${points(f)}`);}
    function referencesSansDocument(){
      const d=F(folder),p=d?.person??(personFilter===''?null:Number(personFilter)),q=normalize(search);
      return sourceRows(folder).filter(r=>!file('s'+r.id))
        .filter(r=>p===null||r.citations.some(c=>c.personne===p)||file('s'+r.id)?.people?.includes(p)||F(folder)?.person===p)
        .filter(r=>!q||sourceContient(r,q))
        .sort((a,b)=>sort==='date'?String(b.source.date||'').localeCompare(String(a.source.date||'')):String(a.source.title||'').localeCompare(String(b.source.title||''),'fr'));
    }
    function sourcesListe(){
      const p=F(folder)?.person??(personFilter===''?null:Number(personFilter)),rows=referencesSansDocument();
      return `${rows.length?`<div class="mx-list-heading"><strong>Références sans document distinct</strong><span>${rows.length} document${rows.length===1?'':'s'}</span></div>`:''}${rows.length?'<div class="mx-sources-list">'+rows.map(r=>{
        const citations=r.citations.filter(c=>p===null||c.personne===p),c=citations[0],attrs=r.catalogue?`data-source-catalogue="${esc(r.id)}"`:c?`data-person-source="${c.personne}" data-source="${esc(c.source.id)}"`:'';
        const nombre=new Set(citations.map(c=>c.personne)).size,total=citations.length;
        const meta=[r.source.date,r.source.type,r.source.repository,p===null&&nombre?`${nombre} personne${nombre===1?'':'s'}`:'',`${total} citation${total===1?'':'s'}`].filter(Boolean).join(' · ');
        const doc=file('s'+r.id);
        return `<article class="mx-source-row">${JigoUI.button(`type="button" class="mx-source-open" ${attrs}`, `<span class="mx-file-icon texte">${I('book-open')}</span><span class="mx-source-copy"><b>${esc(r.source.title||'Source sans titre')}</b><small>${esc(meta)}</small></span>${I('chevron-right')}`)}${doc?`<div class="mx-source-actions">${points(doc)}</div>`:''}</article>`;
      }).join('')+'</div>':''}`;
    }
    function list(fs,ds){
      if(view==='grid')return `${ds.length?`<div class="mx-grid mx-folder-grid">${ds.map(folderTile).join('')}</div>`:''}${fs.length?`<div class="mx-grid mx-file-grid">${fs.map(fileTile).join('')}</div>`:''}`;
      return `<div class="mx-table-scroll"><table class="mx-table"><thead><tr><th>Nom</th><th>${vuePartage()?'Partage':recherche()?'Personnes déjà associées':scope===null?'Personnes associées':'Aussi associé à'}</th><th>Type</th><th>Modification</th><th><span class="mx-sr-only">Actions</span></th></tr></thead><tbody>${ds.map(f=>`<tr class="mx-folder-row" ${f.note?glisser(f.id):''} data-mx-cible="${esc(f.id)}"><td>${JigoUI.button(`type="button" class="mx-file-name" data-mx-folder="${esc(f.id)}"`, `<span class="mx-file-icon folder">${I('folder')}</span><span><b>${esc(f.name)}</b><small>${compte(f)}</small></span><span class="mx-folder-chevron">${I('chevron-right')}</span>`)}</td><td data-label="Personnes">—</td><td data-label="Type">Dossier</td><td data-label="Modification">—</td><td class="mx-actions">${points(f,true)}</td></tr>`).join('')}${fs.map(f=>`<tr class="mx-file-row ${selected===f.id||choisis.has(f.id)?'active':''}" ${glisser(f.id)}><td><span class="mx-ligne">${coche(f)}${JigoUI.button(`type="button" class="mx-file-name" ${ouvrirFichier(f)}`, `<span class="mx-file-icon ${genre(f)}">${I(fileIcon(f))}</span><span><b>${esc(f.name)}</b><small>${vuePartage()?'Origine : '+esc(infoPartage(f).origine):esc(ou(f.folder,f))}</small><small class="mx-compact-meta">${esc(fileMeta(f))}${f.updated?` · ${esc(dateLabel(f.updated))}`:''}</small></span>`)}</span></td><td data-label="Personnes" ${!vuePartage()&&scope!==null&&!autres(f).length&&!citesEnClair(f)?'data-vide':''}>${vuePartage()?resumePartage(f):autres(f).length?`<span class="mx-person-names">${esc(autres(f).join(', '))}</span>`:citesEnClair(f)||(scope===null?hint('Non associé'):'—')}</td><td data-label="Type">${esc(fileMeta(f))}</td><td data-label="Modification">${esc(dateLabel(f.updated))}</td><td class="mx-actions">${points(f)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    /** La barre des fichiers cochés. */
    function selection(fs){
      if(!choisis.size)return '';
      const n=choisis.size,b=(t,i,a)=>button(t,i,`data-mx-lot="${a}"`);
      return `<div class="mx-lot" role="toolbar" aria-label="Sélection"><b>${n} sélectionné${n===1?'':'s'}</b>${fs.some(f=>!choisis.has(f.id))?b('Tout','check','tout'):''}${folder===TRASH?b('Restaurer','archive','restore'):b('Déplacer','folder-input','move')+b('Télécharger','download','download')+b('Corbeille','trash-2','trash')}${b('Annuler','x','rien')}</div>`;
    }
    /** La visionneuse sur les images et PDF affichés ; « Détails » ouvre le panneau du fichier. */
    function voir(id,indice=0){
      const liste=searchResults();if(!liste.some(f=>f.id===id)&&file(id))liste.unshift(file(id));
      const pieces=liste.flatMap(f=>piecesDe(f).map((p,i)=>({...p,id:f.id,indice:i,pdf:/^pdf$/i.test(p.format||''),titre:p.name||f.name,sous:autres(f).join(', ')})).filter(p=>p.src&&!p.manquant));
      const premier=pieces.findIndex(p=>p.id===id&&p.indice===indice);
      if(premier<0)return;
      V4galerie.ouvrir(pieces,premier,p=>{getDraft();selected=p.id;renderApp();revealFile();});
    }
    const htmlTexte=f=>cleanHTML(f.texteHtml??(f.texte?`<p>${lisible(f.texte).replace(/\r?\n/g,'<br>')}</p>`:''));
    const baseTexte=f=>JSON.stringify([htmlTexte(f),f.description||'']);
    const outilsRiches=[['bold','B','Gras'],['italic','I','Italique'],['underline','U','Souligné'],['createLink','Lien','Insérer un lien'],['formatBlock','H','Titre'],['insertUnorderedList','•','Liste à puces'],['insertOrderedList','1.','Liste numérotée'],['removeFormat','Tx','Effacer la mise en forme']];
    function editeurRiche(html,attributs,label='Texte / notes'){
      const outils=V4.ecriture?`<div class="mx-editor-toolbar" role="toolbar" aria-label="Mise en forme">${outilsRiches.map(([cmd,txt,nom])=>JigoUI.button(`type="button" class="mx-format ${cmd}" data-mx-format="${cmd}" title="${esc(nom)}" aria-label="${esc(nom)}"`, String(cmd==='createLink'?I('link-2'):txt))).join('')}</div>`:'';
      return `<div class="mx-rich-block"><span class="mx-rich-label">${esc(label)}</span>${outils}<div class="mx-rich-editor" data-mx-rich contenteditable="${V4.ecriture?'true':'false'}" ${attributs} aria-readonly="${!V4.ecriture}" role="textbox" aria-label="${esc(label)}" aria-multiline="true" data-placeholder="Écrivez ici…">${cleanHTML(html)}</div></div>`;
    }
    function getDraft(){
      if(!V4.ecriture||!selected||app.querySelector('.mx-inspector')?.dataset.mxDocId!==selected)return;const f=file(selected);if(!f)return;
      const zone=app.querySelector('[data-mx-texte]'),editor=app.querySelector('[data-mx-editor]'),name=app.querySelector('[data-mx-note-name]');
      const ancien=drafts.get(selected),desc=app.querySelector('[data-mx-description]');
      if(zone){const texteHtml=cleanHTML(zone.innerHTML),description=desc?.value??f.description??'',base=ancien?.base??baseTexte(f);if(JSON.stringify([texteHtml,description])!==base)drafts.set(selected,{texteHtml,description,base});else drafts.delete(selected);}
      if(editor&&name){const body=cleanHTML(editor.innerHTML),description=desc?.value??f.description??'',base=ancien?.base??JSON.stringify([f.name,cleanHTML(f.body||''),f.description||'']);if(JSON.stringify([name.value,body,description])!==base)drafts.set(selected,{name:name.value,body,description,base});else drafts.delete(selected);}
      const status=app.querySelector('[data-mx-brouillon]');if(status)status.textContent=drafts.has(selected)?'Brouillon non enregistré':'Aucune modification en attente';
    }
    V4ui.enregistrerVerificateur(()=>{getDraft();return drafts.size>0;});
    function noteEditor(f){
      const draft=drafts.get(f.id)||{name:f.name,body:f.body||'',description:f.description||''};
      return `<div class="mx-editor-area">${JigoUI.label("class=\"mx-editor-label\"", `Nom du texte${JigoUI.input(`data-mx-note-name ${V4.ecriture?'':'readonly'} value="${esc(draft.name)}" placeholder="Titre du texte"`)}`)}${JigoUI.label("class=\"mx-editor-label\"", `Description${JigoUI.input(`data-mx-description maxlength="5000" ${V4.ecriture?'':'readonly'} value="${esc(draft.description||'')}"`)}`)}${editeurRiche(draft.body,'data-mx-editor','Contenu du texte')}<div class="mx-editor-footer"><span class="mx-muted" role="status" data-mx-brouillon>${drafts.has(f.id)?'Brouillon non enregistré':'Aucune modification en attente'}</span>${button('Enregistrer','check','data-mx-save-note',true)}</div></div>`;
    }
    /* Un document ouvert : d'abord ce qu'il contient (à lire, à modifier), ensuite ce qu'on en fait. */
    let redaction=null;                       // le document dont on modifie le texte
    /** Les médias de l'arbre portent un texte : un mémo, la transcription d'un acte, la description d'une photo. */
    const aUnTexte=f=>Boolean(f.source||f.obje||f.note)&&f.kind!=='note';
    const nomDuTexte=f=>genre(f)==='texte'?'Texte':genre(f)==='lien'?'Notes sur ce lien':'Transcription / description';

    /** Le texte à lire : les adresses deviennent des liens, courts. */
    const lisible=texte=>texte.split(/(https?:\/\/[^\s<>"]+)/).map((bout,i)=>{
      if(!(i%2))return esc(bout);
      const court=bout.replace(/^https?:\/\/(www\.)?/,'');
      return `<a href="${esc(bout)}" target="_blank" rel="noopener noreferrer">${esc(court.length>48?court.slice(0,45)+'…':court)}</a>`;
    }).join('');
    function texteDe(f){
      if(!aUnTexte(f))return '';
      const brouillon=drafts.get(f.id)?.texteHtml??htmlTexte(f),description=drafts.get(f.id)?.description??f.description??'';
      if(redaction===f.id)return `<div class="mx-editor-area">${JigoUI.label("class=\"mx-editor-label\"", `Description${JigoUI.input(`data-mx-description maxlength="5000" value="${esc(description)}"`)}`)}${editeurRiche(brouillon,'data-mx-texte',nomDuTexte(f))}<div class="mx-editor-footer"><span role="status" class="mx-muted" data-mx-brouillon>${drafts.has(f.id)?'Brouillon non enregistré':'Aucune modification en attente'}</span>${button('Annuler','x','data-mx-abandonner')}${button('Enregistrer','check','data-mx-garder-texte',true)}</div></div>`;
      const modifier=V4.ecriture&&folder!==TRASH?button('Modifier description et texte','pencil','data-mx-rediger',!f.texte&&genre(f)==='texte'):'';
      return `${f.description?`<p class="mx-lecture"><b>Description</b><br>${lisible(f.description)}</p>`:''}${f.texteHtml!==null&&f.texteHtml!==undefined?`<div class="mx-lecture">${cleanHTML(f.texteHtml)}</div>`:f.texte?`<div class="mx-lecture">${lisible(f.texte)}</div>`:''}${modifier?`<div class="mx-inspector-actions">${modifier}</div>`:''}`;
    }
    const pieceDisponible=p=>p.src&&!p.manquant;
    function contenu(f){
      if(f.kind==='note')return noteEditor(f);
      if(f.kind==='source')return button('Voir la source et ses citations','book-open',`data-source-catalogue="${esc(f.source)}"`)+texteDe(f)+(safeLink(f.lien)?`<p><a href="${esc(safeLink(f.lien))}" target="_blank" rel="noopener noreferrer">Ouvrir le lien original</a></p>`:'');
      const pieces=piecesDe(f), premiere=pieces.find(pieceDisponible), index=premiere?pieces.indexOf(premiere):-1;
      const apercu=!premiere?'':/^pdf$/i.test(premiere.format||'')
        ?`<div class="mx-preview">${JigoUI.button(`type="button" class="v4-image pdf" data-pdf="${esc(premiere.src)}" data-mx-grand="${esc(f.id)}" data-piece="${index}" aria-label="Lire ${esc(premiere.name||f.name)}"`, String(I('file-pdf')))}</div>`
        :`<div class="mx-preview">${JigoUI.button(`type="button" data-mx-grand="${esc(f.id)}" data-piece="${index}" aria-label="Agrandir ${esc(premiere.name||f.name)}"`, `<img src="${esc(premiere.src)}" alt="${esc(premiere.name||f.name)}">`)}</div>`;
      const lignes=pieces.map((p,i)=>{
        const lien=safeLink(p.lien), nom=p.name||p.chemin||`Pièce ${i+1}`;
        return `<div class="mx-piece"><b>${esc(nom)}</b>${p.manquant?'<span class="mx-muted">Original manquant</span>':pieceDisponible(p)?`<div class="mx-inspector-actions">${button('Voir','search',`data-mx-grand="${esc(f.id)}" data-piece="${i}"`)}${button('Télécharger','download',`data-mx-piece-download="${i}"`)}</div>`:lien?`<a href="${esc(lien)}" target="_blank" rel="noopener noreferrer">Ouvrir le lien original</a>`:'<span class="mx-muted">Aucun fichier joint</span>'}</div>`;
      }).join('');
      return apercu+`<section class="mx-pieces"><h4>Pièces et liens (${pieces.length})</h4>${lignes}</section>`+texteDe(f);
    }
    function inspector(){
      const f=file(selected);if(!f)return '';
      const actions=folder===TRASH?(V4.ecriture?button('Restaurer','archive','data-mx-restore'):'')
        :(V4.ecriture?button('Renommer','pencil','data-mx-rename-file')+button('Déplacer','folder-input','data-mx-move-file')+(recherche()?'':button('Partager','users-round','data-mx-associate')):'')+(f.kind==='note'||piecesDe(f).length<=1?button('Télécharger','download','data-mx-download'):'')+(V4.ecriture?button('Corbeille','trash-2','data-mx-trash-file','danger'):'');
      const volet=matchMedia('(max-width:1100px)').matches;
      return `<section class="mx-inspector" data-mx-doc-id="${esc(f.id)}" ${volet?'role="dialog" aria-modal="true"':''} aria-label="${esc(f.name)}">
        <div class="mx-inspector-head"><span class="mx-file-icon ${genre(f)}">${I(fileIcon(f))}</span><div><h3>${esc(f.name)}</h3><span>${esc(fileMeta(f))}</span></div>${iconButton('Fermer','x','data-mx-close')}</div>
        ${feedback?`<div role="status" class="mx-feedback">${esc(feedback)}</div>`:''}
        ${contenu(f)}
        <div class="mx-inspector-actions">${actions}</div>
        <div class="mx-file-details">${vuePartage()?detailsPartage(f):`<span><b>Dossier</b> ${esc(ou(f.folder,f))}</span>${recherche()&&!linkedPeople(f).length?'':`<span><b>Personnes</b> ${liensPersonnes(f)||'Aucune'}</span>`}`}${citees(f)}</div>
      </section>`;
    }
    function garderTexte(){
      const f=file(selected);if(!f)return;getDraft();
      const draft=drafts.get(f.id);if(draft&&draft.base!==baseTexte(f)){feedback='Ce document a changé depuis votre brouillon. Copiez votre texte avant de le rouvrir.';renderApp();return;}
      const texteHtml=draft?.texteHtml??htmlTexte(f),texte=texteHtml===htmlTexte(f)?f.texte||'':V4mediaUtil.texteBrut(texteHtml);
      ecrire(()=>V4api.decrire(f,texte,draft?.description??f.description??'',texteHtml),'Texte enregistré.',()=>{drafts.delete(f.id);redaction=null;});
    }
    function folderOptions(exclude=null){return [ROOT,...data.folders.map(f=>f.id)].filter(id=>peutRecevoir(id)&&id!==exclude&&(!exclude||!path(id).includes(exclude))).map(id=>`<option value="${esc(id)}">${esc(pathLabel(id))}</option>`).join('');}
    function typeSuggere(){const d=F(folder);return isSources(folder)?'source':folder==='research'||d?.type==='notes'||d?.type==='memo'?'texte':d?.type==='images'||d?.type==='photo'?'image':d?.type==='liens'||d?.type==='lien'?'lien':'fichier';}
    const ACCEPT_IMAGES='image/jpeg,image/png,image/webp,image/gif,.jpg,.jpeg,.png,.webp,.gif';
    const ACCEPT_DOCUMENTS=ACCEPT_IMAGES+',application/pdf,text/plain,text/markdown,.pdf,.txt,.md';
    function verifierPiece(form,obligatoire=false){
      const champ=form.elements.fichier, fichier=champ.files[0], type=form.elements.type.value;
      const message=form.querySelector('[data-mx-attachment-error]'), statut=form.querySelector('[data-mx-attachment-name]');
      statut.textContent=fichier?`${fichier.name} · ${byteLabel(fichier.size)}`:'Aucun fichier sélectionné';
      const erreur=champ.disabled?'':!fichier?(obligatoire?'Choisissez un fichier avant d’enregistrer.':'')
        :fichier.size>10*1024*1024?'Le fichier dépasse 10 Mo. Choisissez un fichier plus léger.'
        :fichier.size<=0?'Ce fichier est vide.'
        :!(type==='image'?/\.(?:jpeg|jpg|png|webp|gif)$/i:/\.(?:jpeg|jpg|png|webp|gif|pdf|txt|md)$/i).test(fichier.name)?'Format non accepté. Choisissez un JPEG, PNG, WebP, GIF'+(type==='image'?'.':', PDF ou texte.') :'';
      message.textContent=erreur;message.hidden=!erreur;champ.setAttribute('aria-invalid',String(!!erreur));
      return !erreur;
    }
    function adapterTypeDocument(form){
      const type=form.elements.type.value,fichier=type==='fichier'||type==='image',lien=type==='lien'||type==='source';
      for(const [nom,actif] of [['fichier',fichier],['lien',lien]]){
        const champ=form.elements[nom];champ.disabled=!actif;champ.required=nom==='lien'&&type==='lien';champ.closest('[data-mx-attachment],label').hidden=!actif;
      }
      form.elements.fichier.accept=type==='image'?ACCEPT_IMAGES:ACCEPT_DOCUMENTS;
      form.elements.name.required=!fichier;
      form.querySelector('[data-mx-attachment-help]').textContent=(type==='image'?'JPEG, PNG, WebP, GIF':'JPEG, PNG, WebP, GIF, PDF, TXT, MD')+' · 10 Mo maximum';
      verifierPiece(form);
    }
    function pageEdition(){return modal?.kind==='document'||modal?.kind==='note';}
    function dialog(){
      if(!modal)return '';
      const f=file(selected),target=F(modal.id||folder);let title='',fields='',action='';
      if(modal.kind==='folder'){title='Nouveau dossier';action='folder';fields=`${JigoUI.label("", `Nom du dossier${JigoUI.input("name=\"name\" required maxlength=\"120\" placeholder=\"Ex. Actes militaires\" autofocus")}`)}<div class="mx-muted">Dans ${esc(folderLabel(folder===ALL||folder===TRASH?root():folder))}</div>`;}
      if(modal.kind==='document'||modal.kind==='note'){
        title='Ajouter un document';action='document';const type=modal.kind==='note'?'texte':typeSuggere();
        const fichier=type==='fichier'||type==='image',lien=type==='lien'||type==='source';
        fields=`<div class="mx-editor-destination">${I('folder-open')}<span>Dans <b>${esc(folderLabel(destination()))}</b></span></div>
          ${JigoUI.label("", `<span>Type de document</span>${JigoUI.select("name=\"type\"", String([['fichier','Fichier'],['image','Image / photo'],['texte','Texte'],['lien','Lien web'],['source','Source généalogique']].map(([id,t])=>`<option value="${id}" ${id===type?'selected':''}>${t}</option>`).join('')))}`)}
          <section class="mx-attachment" data-mx-attachment ${fichier?'':'hidden'} aria-label="Fichier à joindre"><span class="mx-field-label">Fichier à joindre</span>${JigoUI.input(`class="mx-sr-only" type="file" name="fichier" tabindex="-1" aria-label="Fichier à joindre" ${fichier?'':'disabled'} accept="${type==='image'?ACCEPT_IMAGES:ACCEPT_DOCUMENTS}"`)}${button('Choisir un fichier','upload','data-mx-choose-file')}<span data-mx-attachment-name role="status">Aucun fichier sélectionné</span><small data-mx-attachment-help>${type==='image'?'JPEG, PNG, WebP, GIF':'JPEG, PNG, WebP, GIF, PDF, TXT, MD'} · 10 Mo maximum</small><p data-mx-attachment-error class="pf-erreur" role="alert" hidden></p></section>
          ${JigoUI.label("", `<span>Titre</span>${JigoUI.input(`name="name" autocomplete="off" maxlength="180" ${fichier?'':'required'} placeholder="Titre du document"`)}`)}
          ${JigoUI.label(`${lien?'':'hidden'}`, `<span>Adresse du lien</span>${JigoUI.input(`type="url" name="lien" ${type==='lien'?'required':lien?'':'disabled'} placeholder="https://…"`)}`)}
          ${JigoUI.label("", `<span>Description <small>(facultative)</small></span>${JigoUI.textarea("name=\"description\" maxlength=\"5000\" rows=\"2\" placeholder=\"Décrivez le document…\"", "")}`)}
          ${editeurRiche('','name="texte" data-mx-create-editor')}
          ${recherche()?'<p class="mx-muted">Document de recherche, non attribué à une personne.</p>':`<section class="mx-editor-sharing"><b>Partager avec <small>(facultatif)</small></b>${V4choix.plusieurs([],'people')}</section>`}`;
      }
      if(modal.kind==='rename-file'&&f){title='Renommer le fichier';action='rename-file';fields=JigoUI.label("", `Nom${JigoUI.input(`name="name" required maxlength="180" value="${esc(f.name)}" autofocus`)}`);}
      if(modal.kind==='move-file'&&f){title='Déplacer le fichier';action='move-file';fields=JigoUI.label("", `Destination${JigoUI.select("name=\"destination\" required", String(folderOptions()))}`);}
      if(modal.kind==='move-many'&&choisis.size){title=`Déplacer ${pluriel(choisis.size)}`;action='move-many';fields=JigoUI.label("", `Destination${JigoUI.select("name=\"destination\" required", String(folderOptions()))}`);}
      if(modal.kind==='associate'&&f){title='Partager le document';action='associate';const proprietaire=inheritedPerson(f.folder);fields=`<p class="mx-muted">Le document reste dans ${esc(pathLabel(f.folder))}. Les personnes choisies le retrouvent dans Partagés.</p>`+V4choix.plusieurs((f.directPeople??linkedPeople(f)).filter(p=>people[p]&&p!==proprietaire),'people')+(f.directPeople&&linkedPeople(f).some(p=>!f.directPeople.includes(p))?'<p class="mx-muted">Les personnes liées par une source, une union ou le classement sont conservées indépendamment de ces liens directs.</p>':'');}
      if(modal.kind==='folder-actions'&&target){title=target.name;action='folder-actions';fields=`${JigoUI.label("", `Nom du dossier${JigoUI.input(`name="name" required maxlength="120" value="${esc(target.name)}"`)}`)}${JigoUI.label("", `Emplacement${JigoUI.select("name=\"destination\"", String(folderOptions(target.id).replace(`value="${esc(target.parent)}"`,`value="${esc(target.parent)}" selected`)))}`)}${target.note?JigoUI.button(`type="button" class="mx-delete-folder" data-mx-delete-folder="${esc(target.id)}"`, `${I('trash-2')} Supprimer le dossier vide`):''}`;}
      if(action==='document')return JigoUI.form("class=\"mx-editor-form\" data-mx-form=\"document\" aria-label=\"Ajouter un document\"", `<header class="mx-editor-screen-head">${iconButton('Retour aux documents','chevron-left','data-mx-cancel')}<h2>Ajouter un document</h2>${button('Enregistrer','check','type="submit"',true)}</header><div class="mx-editor-screen-fields">${fields}</div><footer></footer>`);
      return V4ui.fenetre({titre:title,fermer:'data-mx-cancel',formulaire:`data-mx-form="${action}"`,corps:fields,actions:button('Annuler','x','data-mx-cancel')+button('Enregistrer','check','type="submit"',true)});
    }
    const rendreEdition=()=>`<main class="mx-document-screen mx-editor-screen">${dialog()}</main>`;
    function render(person=null,onlyNotes=false){
      switchScope(person,onlyNotes);indexer();
      if(url){URL.revokeObjectURL(url);url=null;}
      if(![TRASH,ALL].includes(folder)&&(![ROOT,RESEARCH].includes(folder)&&!F(folder)||recherche()!==dossierRecherche(folder)))folder=root();
      if(pageEdition())return rendreEdition();
      const fs=searchResults(),ds=visibleFolders(),sourceVue=isSources(folder),canCreate=V4.ecriture&&peutRecevoir(folder);
      const heading=scope===null?`<div class="mx-heading"><h2>${recherche()?'Dossiers de recherche':'Médiathèque'}</h2></div>`:'';
      const sourcePerson=F(folder)?.person;
      const ajoutSource=sourceVue&&V4.ecriture&&Number.isInteger(sourcePerson)?button('Lier une source à la fiche','link-2',scope===sourcePerson?'data-pf-source="new"':`data-person-source="${sourcePerson}" data-source="new"`):'';
      const summary=search||personFilter!==''||typeFilter?`Résultats — ${dansDossier?folderLabel(folder):recherche()?'tous les dossiers de recherche':scope===null?'toute la médiathèque':'documents de la personne'}`:'Contenu';
      const refsSansDocument=sourceVue&&(!typeFilter||typeFilter==='source')?referencesSansDocument().length:0;
      const totalDocs=fs.length+refsSansDocument;
      const fichiersEtDossiers=(ds.length||totalDocs||!sourceVue)?`<div class="mx-list-heading"><strong>${esc(summary)}</strong><span>${ds.length?ds.length+' dossier'+(ds.length===1?'':'s')+' · ':''}${totalDocs} document${totalDocs===1?'':'s'}</span></div>${ds.length||fs.length?list(fs,ds):refsSansDocument?'':`<div class="mx-empty">${I('folder-open')}<b>${search||personFilter!==''||typeFilter?'Aucun résultat':'Ce dossier est vide'}</b><span>${peutRecevoir(folder)?'Ajoutez un dossier ou un document.':folder===TRASH?'Les éléments mis à la corbeille apparaîtront ici.':'Partagez un document depuis son dossier.'}</span></div>`}`:'';
      const entourage=scope!==null&&V4.ecriture&&folder===root()&&!search&&personFilter===''&&!typeFilter?V4entourage.medias(V4.ids[scope]):'';
      const contenuDossier=(['partages','partage'].includes(F(folder)?.virtuel)?'<p class="mx-muted mx-partage-info">Les documents partagés restent à leur emplacement d’origine.</p>':'')+fichiersEtDossiers+entourage+(sourceVue?`${ajoutSource?`<div class="mx-catalogue-actions">${ajoutSource}</div>`:''}${!typeFilter||typeFilter==='source'?sourcesListe():''}`:'');
      const actions=canCreate?(recherche()&&folder===RESEARCH?button('Nouvelle enquête','folder-search','data-sv-nouveau="dossier" data-sv-documents title="Nouvelle enquête"'):'')+button('Nouveau dossier','folder-plus','data-mx-new-folder title="Nouveau dossier"')+button('Ajouter','plus','data-mx-new-document',true):'';
      const enquete=recherche()&&path(folder).find(id=>/^enquete-\d+$/.test(id)&&V4.suivi.some(d=>'enquete-'+d.id===id&&d.genre==='dossier'&&d.statut!=='ignore'));
      const pistes=enquete?button('Pistes du dossier','folder-search',`data-dossier-pistes="${enquete.slice(8)}"`):'';
      return `<div class="mx-document-screen">${heading}<div class="mx-workspace ${selected&&file(selected)?'avec-apercu':''}">
        ${navigation()}${tree()}<main class="mx-main">${allerFiche()}${pistes}${folder==="branches"&&!recherche()?`<div class="mx-register-link">${button("Registre des actes","file-text",'data-page="acts"')}</div>`:''}
          <div class="mx-context-actions">${choixContenu()}${actions?`<div class="mx-actions-bar"><div class="mx-actions-left">${actions}</div></div>`:''}</div>
          ${toolbar()}<div data-resultats>${contenuDossier}</div>
          ${canCreate?`<div class="mx-drop" data-mx-drop>${I('upload')} <span>Déposer des fichiers ici</span> ${JigoUI.button("type=\"button\" data-mx-upload", "Parcourir les fichiers")}</div>`:''}
        </main>${inspector()}</div>${selection(fs)}${feedback&&!selected?`<div role="status" class="mx-feedback">${esc(feedback)}</div>`:''}${JigoUI.input("type=\"file\" accept=\".jpg,.jpeg,.png,.webp,.gif,.pdf,.txt,.md\" multiple data-mx-file-input hidden")}${dialog()}</div>`;

    }
    function destination(){return peutRecevoir(folder)?folder:root();}
    function autoPeople(id){if(recherche())return [];const p=inheritedPerson(id);return Array.from(new Set([...(scope!==null?[scope]:[]),...(Number.isInteger(p)?[p]:[])]));}
    let occupe=false;
    /** Écrit sur le serveur puis relit ; « fait » ne s'exécute que si tout est passé. */
    async function ecrire(travail,message,fait){
      if(occupe||!V4.ecriture)return;occupe=true;app.querySelector('[data-mx-form]')?.setAttribute('aria-busy','true');
      const form=app.querySelector('[data-mx-form]');
      const {resultat,erreur,avertissement}=await V4api.faire(travail);
      occupe=false;
      if(erreur&&form?.isConnected){
        form.removeAttribute('aria-busy');
        let zone=form.querySelector('.pf-erreur');
        if(!zone){zone=document.createElement('p');zone.className='pf-erreur';zone.setAttribute('role','alert');if(form.matches('[data-mx-form=document]'))form.querySelector('header').after(zone);else form.querySelector('footer').before(zone);}
        zone.textContent=erreur;return;
      }
      if(erreur)feedback=erreur;else{feedback=avertissement||message;modal=null;if(!avertissement)fait?.(resultat);}
      renderApp();
    }
    async function upload(list,vers){
      const files=Array.from(list||[]).filter(b=>b.name);if(!files.length||!V4.ecriture)return;
      const dest=vers??destination();if(!peutRecevoir(dest))return;const p=autoPeople(dest);feedback='Envoi en cours…';renderApp();
      await ecrire(()=>V4api.importer(files,dest,p),`${files.length} fichier${files.length===1?'':'s'} ajouté${files.length===1?'':'s'}.`);
    }
    function saveNote(){const f=file(selected);if(!f)return;getDraft();const draft=drafts.get(selected);if(!draft){feedback='Aucune modification en attente.';renderApp();return;}if(draft.base!==JSON.stringify([f.name,cleanHTML(f.body||''),f.description||''])){feedback='Ce texte a changé depuis votre brouillon. Copiez votre texte avant de le rouvrir.';renderApp();return;}if(!draft.name.trim()){feedback='Donnez un titre au texte.';renderApp();return;}
      ecrire(()=>V4api.ecrireNote(f,draft.name.trim(),cleanHTML(draft.body),draft.description||''),'Texte enregistré.',()=>drafts.delete(f.id));}
    // Après une commande de mise en forme, garder la sélection dans la zone
    // réellement visible entre la barre de rédaction et le clavier.
    function rendreSelectionVisible(editeur){
      const page=editeur.closest('.mx-editor-screen');if(!editeur.isConnected||!page||!matchMedia('(max-width:600px)').matches)return;
      const selection=window.getSelection();if(!selection?.rangeCount||!editeur.contains(selection.anchorNode))return;
      const rect=selection.getRangeAt(0).getBoundingClientRect();if(!rect.height)return;
      const barre=editeur.closest('.mx-rich-block').querySelector('.mx-editor-toolbar').getBoundingClientRect();
      const entete=page.querySelector('header').getBoundingClientRect();
      const viewport=window.visualViewport,haut=Math.max(entete.bottom,barre.bottom,viewport?.offsetTop||0)+4;
      const bas=(viewport?viewport.offsetTop+viewport.height:innerHeight)-4;
      if(rect.top<haut)window.scrollBy(0,rect.top-haut);
      else if(rect.bottom>bas)window.scrollBy(0,rect.bottom-bas);
    }
    function format(cmd,boutonFormat){
      const el=boutonFormat.closest('.mx-rich-block')?.querySelector('[data-mx-rich]');if(!el)return;
      const sel=window.getSelection(),range=sel&&sel.rangeCount&&el.contains(sel.anchorNode)?sel.getRangeAt(0).cloneRange():document.createRange();
      if(!el.contains(range.startContainer)){range.selectNodeContents(el);range.collapse(false);}
      let lien=null;
      if(cmd==='createLink'){
        const brut=window.prompt('Adresse du lien (https://…)');if(!brut)return;
        lien=safeLink(brut);if(!lien){alert('Adresse de lien non valide.');return;}
      }
      el.focus({preventScroll:true});sel.removeAllRanges();sel.addRange(range);
      document.execCommand('styleWithCSS',false,false);
      if(cmd==='createLink'&&range.collapsed)document.execCommand('insertHTML',false,`<a href="${esc(lien)}">${esc(lien)}</a>`);
      else document.execCommand(cmd,false,cmd==='formatBlock'?'H3':lien);
      rendreSelectionVisible(el);
      requestAnimationFrame(()=>rendreSelectionVisible(el));
      getDraft();
    }
    function telechargerBlob(blob,nom){const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=nom.replace(/[\\/\u0000-\u001f]/g,'_');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);}
    async function download(f=file(selected),{silencieux=false,lienEnTexte=false}={}){
      if(!f)return false;const lien=safeLink(f.lien);
      if(!f.src&&f.kind!=='note'&&!f.texte&&lien&&!lienEnTexte){window.open(lien,'_blank','noopener,noreferrer');return true;}
      let blob,nom=f.name||'document';
      if(f.kind==='note'){blob=new Blob([`<!doctype html><meta charset="utf-8"><title>${esc(nom)}</title>${cleanHTML(f.body||'')}`],{type:'text/html'});nom=nom.replace(/\.html$/i,'')+'.html';}
      else if(f.src){blob=await fetch(f.src).then(r=>r.ok?r.blob():null).catch(()=>null);if(!/\.[a-z0-9]{2,5}$/i.test(nom))nom+='.'+String(f.format||'bin').toLowerCase();}
      else if(f.texte||lien){blob=new Blob([[lien?'Lien original : '+lien:'',f.texte||''].filter(Boolean).join('\n\n')],{type:'text/plain'});nom=nom.replace(/\.txt$/i,'')+'.txt';}
      if(!blob){if(!silencieux){feedback='Aucun original téléchargé pour cette référence.';renderApp();}return false;}
      telechargerBlob(blob,nom);return true;
    }
    async function downloadDocument(f,{silencieux=false}={}){
      if(!f)return {faits:0,manquants:0};
      const pieces=piecesDe(f);
      if(f.kind==='note'||pieces.length<=1){const ok=await download(f,{silencieux,lienEnTexte:silencieux});return {faits:Number(ok),manquants:Number(!ok)};}
      let faits=0,manquants=0;
      for(const p of pieces){const ok=!p.manquant&&await download({...f,...p,name:p.name||p.chemin||f.name,kind:'file',texte:p.lien?f.texte:''},{silencieux:true,lienEnTexte:true});faits+=Number(ok);manquants+=Number(!ok);await new Promise(r=>setTimeout(r,200));}
      if(!silencieux){feedback=`${faits} pièce(s) proposée(s) au téléchargement${manquants?` · ${manquants} indisponible(s)`:''}.`;renderApp();}
      return {faits,manquants};
    }
    const coches=()=>[...choisis].map(file).filter(Boolean);
    const pluriel=n=>`${n} fichier${n===1?'':'s'}`;
    async function lot(quoi){
      const fs=coches(),n=fs.length;
      if(quoi==='tout'){searchResults().forEach(f=>choisis.add(f.id));renderApp();return;}
      if(quoi==='rien'){choisis.clear();renderApp();return;}
      if(quoi==='move'){openModal('move-many');return;}
      if(quoi==='download'){let faits=0,manquants=0;for(const f of fs){const bilan=await downloadDocument(f,{silencieux:true});faits+=bilan.faits;manquants+=bilan.manquants;await new Promise(r=>setTimeout(r,200));}feedback=`${faits} pièce(s) proposée(s) au téléchargement${manquants?` · ${manquants} indisponible(s)`:''}.`;renderApp();return;}
      const jete=quoi==='trash';
      if(jete&&!confirm(`Placer ${pluriel(n)} dans la corbeille ?\n${fs.slice(0,8).map(f=>f.name).join('\n')}${n>8?'\n…':''}`))return;
      ecrire(async()=>{for(const f of fs)await V4api.jeter(f,jete);},`${pluriel(n)} ${jete?'placé':'restauré'}${n===1?'':'s'}${jete?' dans la corbeille':''}.`,()=>{choisis.clear();selected=null;});
    }
    /** Ce qu'on a glissé sur un dossier : des fichiers cochés, un fichier ou un dossier. */
    function deposerDans(id,dest){
      if(dest!==TRASH&&!peutRecevoir(dest))return;
      if(dest===ALL||(dest!==TRASH&&dest!==ROOT&&!F(dest)))return;
      const t=F(id);
      if(t){if(t.note&&dest!==TRASH&&dest!==t.parent&&dest!==t.id&&!path(dest).includes(t.id))ecrire(()=>V4api.ranger(t,dest),'Dossier déplacé.');return;}
      const fs=(choisis.has(id)?coches():[file(id)]).filter(f=>f&&f.folder!==dest);
      if(!fs.length)return;
      ecrire(async()=>{for(const f of fs)await(dest===TRASH?V4api.jeter(f,true):V4api.ranger(f,dest));},`${pluriel(fs.length)} ${dest===TRASH?'à la corbeille':'vers '+folderLabel(dest)}.`,()=>{choisis.clear();if(dest===TRASH)selected=null;});
    }
    const cibleDe=e=>{const n=e.target.closest?.('.mx-document-screen [data-mx-folder],.mx-document-screen [data-mx-cible]');return n&&{n,id:n.dataset.mxFolder??n.dataset.mxCible};};
    let traine=null;
    app.addEventListener('dragstart',e=>{const n=e.target.closest?.('[data-mx-glisser]');if(!n)return;traine=n.dataset.mxGlisser;e.dataTransfer.setData('text/plain',file(traine)?.name||F(traine)?.name||'');e.dataTransfer.effectAllowed='move';});
    app.addEventListener('dragend',()=>{traine=null;});
    app.addEventListener('dragover',e=>{const c=cibleDe(e);if(c&&(peutRecevoir(c.id)||c.id===TRASH&&traine)&&(traine||e.dataTransfer.types.includes('Files'))){e.preventDefault();c.n.classList.add('mx-survol');}});
    app.addEventListener('dragleave',e=>cibleDe(e)?.n.classList.remove('mx-survol'));
    app.addEventListener('drop',e=>{const c=cibleDe(e);if(!c)return;e.preventDefault();c.n.classList.remove('mx-survol');
      if(traine){deposerDans(traine,c.id);traine=null;}else if(c.id!==TRASH&&c.id!==ALL)upload(e.dataTransfer.files,c.id);});
    app.addEventListener('click',e=>{if(menu!==null&&app.querySelector('.mx-pop')&&!e.target.closest('button')){menu=null;renderApp();}});
    function openModal(kind,id){if(V4nav.differerNavigation(()=>openModal(kind,id)))return;getDraft();const edition=kind==='document'||kind==='note';
      if(edition)V4nav.memoriserDefilement();
      modal={kind,id};feedback='';renderApp();
      // Le formulaire existe déjà après renderApp. Ne jamais programmer une
      // prise de focus ultérieure : Safari peut être en train de saisir le titre.
      if(edition){window.scrollTo(0,0);app.querySelector('.mx-editor-screen header [data-mx-cancel]')?.focus({preventScroll:true});}
    }
    app.addEventListener('paste',e=>{if(!e.target.closest('[data-mx-rich]'))return;e.preventDefault();const html=e.clipboardData?.getData('text/html');if(html)document.execCommand('insertHTML',false,cleanHTML(html));else document.execCommand('insertText',false,e.clipboardData?.getData('text/plain')||'');getDraft();});
    app.addEventListener('click',e=>{const i=e.target.closest('img[data-mx-voir]');if(i&&i.closest('.mx-document-screen'))voir(i.dataset.mxVoir);});
    app.addEventListener('pointerdown',e=>{if(e.target.closest('[data-mx-format]'))e.preventDefault();});
    app.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||!b.closest('.mx-document-screen'))return;
      const d=b.dataset;
      if(b.hasAttribute('data-mx-filtres')){getDraft();filtresOuverts=!filtresOuverts;renderApp();return;}
      if(d.mxMenu!==undefined){getDraft();menu=menu===d.mxMenu?null:d.mxMenu;renderApp();return;}
      menu=null;
      if(d.mxCocher!==undefined){getDraft();choisis.has(d.mxCocher)?choisis.delete(d.mxCocher):choisis.add(d.mxCocher);renderApp();return;}
      if(d.mxLot){lot(d.mxLot);return;}
      if(d.mxGrand!==undefined){voir(d.mxGrand,Number(d.piece??0));return;}
      if(d.mxPieceDownload!==undefined){const f=file(selected),p=f&&piecesDe(f)[Number(d.mxPieceDownload)];if(p?.src)download({...f,...p,name:p.name||p.chemin||f.name,kind:'file'});return;}
      if(d.mxFaire){const f=file(d.id);if(!f)return;getDraft();
        if(d.mxFaire==='download'){renderApp();downloadDocument(f);return;}
        if(d.mxFaire==='trash'){ecrire(()=>V4api.jeter(f,true),'Fichier placé dans la corbeille.',()=>{if(selected===f.id)selected=null;});return;}
        if(d.mxFaire==='restore'){ecrire(()=>V4api.jeter(f,false),'Fichier restauré.');return;}
        if(d.mxFaire==='rediger'){selected=redaction=f.id;renderApp();revealFile();return;}
        selected=f.id;openModal(d.mxFaire);return;}
      if(d.mxTreeToggle!==undefined){getDraft();arborescenceOuverte=!arborescenceOuverte;renderApp();return;}
      if(d.mxParent!==undefined){const parent=parentDossier();if(parent!==null)openFolder(parent);return;}
      if(d.mxFolder!==undefined){openFolder(d.mxFolder);return;}
      if(d.mxExpand!==undefined){getDraft();expanded.has(d.mxExpand)?expanded.delete(d.mxExpand):expanded.add(d.mxExpand);renderApp();return;}
      if(d.mxContenu){if(d.mxContenu==='tous'&&folder!==ALL)openFolder(ALL);else if(d.mxContenu==='dossier'&&folder===ALL)openFolder(avantTous===ROOT||F(avantTous)?avantTous:root());return;}
      if(d.mxView){getDraft();view=d.mxView;try{localStorage.setItem('v4-media-vue',view)}catch{}renderApp();return;}
      if(d.mxFile){const ouvrir=()=>{getDraft();selected=d.mxFile;renderApp();revealFile();};if(!V4nav.differerNavigation(ouvrir))ouvrir();return;}
      if(d.mxClose!==undefined){if(occupe)return;getDraft();selected=null;renderApp();return;}
      if(d.mxNewFolder!==undefined&&peutRecevoir(folder)){openModal('folder');return;}
      if(d.mxChooseFile!==undefined){b.closest('form')?.elements.fichier.click();return;}
      if(d.mxNewDocument!==undefined){openModal('document');return;}
      if(d.mxNewNote!==undefined){openModal('note');return;}
      if(d.mxUpload!==undefined){app.querySelector('[data-mx-file-input]')?.click();return;}
      if(d.mxSaveNote!==undefined){saveNote();return;}
      if(d.mxRediger!==undefined){redaction=selected;renderApp();app.querySelector('[data-mx-texte]')?.focus();return;}
      if(d.mxAbandonner!==undefined){getDraft();if(drafts.has(selected)&&!confirm('Abandonner le brouillon non enregistré ?'))return;drafts.delete(selected);redaction=null;renderApp();return;}
      if(d.mxGarderTexte!==undefined){garderTexte();return;}
      if(d.mxFormat){format(d.mxFormat,b);return;}
      if(d.mxRenameFile!==undefined){openModal('rename-file');return;}
      if(d.mxMoveFile!==undefined){openModal('move-file');return;}
      if(d.mxAssociate!==undefined){openModal('associate');return;}
      if(d.mxFolderActions){openModal('folder-actions',d.mxFolderActions);return;}
      if(d.mxDownload!==undefined){downloadDocument(file(selected));return;}
      if(d.mxTrashFile!==undefined){getDraft();const f=file(selected);if(f&&(!drafts.has(f.id)||confirm('Ce document contient un brouillon non enregistré. Le placer dans la corbeille ?')))ecrire(()=>V4api.jeter(f,true),'Fichier placé dans la corbeille.',()=>{selected=null;});return;}
      if(d.mxRestore!==undefined){const f=file(selected);if(f)ecrire(()=>V4api.jeter(f,false),'Fichier restauré.',()=>{selected=null;});return;}
      if(d.mxCancel!==undefined){modal=null;renderApp();return;}
      if(d.mxDeleteFolder){const t=F(d.mxDeleteFolder);if(!t?.note)return;
        if([...data.files,...data.folders].some(x=>x.folder===t.id||x.parent===t.id||x.dans===t.note)){feedback='Ce dossier n’est pas vide (la corbeille compte). Déplacez son contenu avant de le supprimer.';modal=null;renderApp();return;}
        ecrire(()=>V4api.supprimerDossier(t),'Dossier supprimé.',()=>{if(folder===t.id)folder=root();});}
    });
    app.addEventListener('submit',e=>{
      const form=e.target.closest('[data-mx-form]');if(!form)return;e.preventDefault();if(modal?.perime){bloquerRelecture();return;}const kind=form.dataset.mxForm,fd=new FormData(form),name=String(fd.get('name')||'').trim(),target=destination(),f=file(selected);
      if(kind==='folder'&&name)ecrire(()=>V4api.creer(name,target,{repertoire:true}),'Dossier créé.',id=>{expanded.add(target);expanded.add(id);folder=id;selected=null;});
      if(kind==='document'){
        if(!peutRecevoir(folder))return;
        const type=String(fd.get('type')),texteHtml=cleanHTML(form.querySelector('[data-mx-create-editor]')?.innerHTML||''),doc={type,titre:name,description:String(fd.get('description')||''),texte:V4mediaUtil.texteBrut(texteHtml),texteHtml,lien:String(fd.get('lien')||''),fichier:fd.get('fichier')};
        if(!['fichier','image','texte','lien','source'].includes(type))return;
        if(['fichier','image'].includes(type)&&!verifierPiece(form,true)){const bouton=form.querySelector('[data-mx-choose-file]');bouton.focus();bouton.scrollIntoView({block:'center'});return;}
        ecrire(()=>V4api.ajouterDocument(target,[...new Set([...autoPeople(target),...fd.getAll('people').map(Number).filter(x=>people[x])])],doc),'Document ajouté.',id=>{folder=target;selected=id;revealFile();});
      }
      if(kind==='rename-file'&&f&&name){const brouillon=drafts.get(f.id);ecrire(()=>V4api.renommer(f,name),'Fichier renommé.',()=>{const courant=file(f.id);if(brouillon&&courant&&f.kind==='note')drafts.set(f.id,{...brouillon,name:courant.name,base:JSON.stringify([courant.name,cleanHTML(courant.body||''),courant.description||''])});});}
      if(kind==='move-file'&&f){const dest=String(fd.get('destination'));if(peutRecevoir(dest))ecrire(()=>V4api.ranger(f,dest),'Fichier déplacé.',()=>{selected=null;});}
      if(kind==='move-many'){const dest=String(fd.get('destination')),fs=coches();if(peutRecevoir(dest))ecrire(async()=>{for(const x of fs)await V4api.ranger(x,dest);},`${pluriel(fs.length)} déplacé${fs.length===1?'':'s'}.`,()=>{choisis.clear();selected=null;});}
      if(kind==='associate'&&f)ecrire(()=>V4api.associer(f,[...new Set([inheritedPerson(f.folder),...fd.getAll('people').map(Number)].filter(x=>Number.isInteger(x)&&people[x]))]),'Partage mis à jour.');
      if(kind==='folder-actions'){const t=F(modal?.id),dest=String(fd.get('destination'));if(t?.note)ecrire(async()=>{if(name&&name!==t.name)await V4api.renommer(t,name);if(dest!==t.parent&&dest!==t.id&&!path(dest).includes(t.id)&&peutRecevoir(dest))await V4api.ranger(t,dest);},'Dossier modifié.');}
    });
    app.addEventListener('input',e=>{if(e.target.hasAttribute('data-mx-search')){getDraft();search=e.target.value;choisis.clear();filtrer();app.querySelector('.mx-lot')?.remove();}else if(e.target.closest('[data-mx-editor]')||e.target.hasAttribute('data-mx-note-name')||e.target.hasAttribute('data-mx-texte')||e.target.hasAttribute('data-mx-description'))getDraft();});
    app.addEventListener('change',e=>{const form=e.target.closest('[data-mx-form=document]');
      if(form&&e.target.name==='type'){adapterTypeDocument(form);return;}
      if(form&&e.target.name==='fichier'){if(verifierPiece(form)&&!form.elements.name.value&&e.target.files[0])form.elements.name.value=e.target.files[0].name;return;}
      if(e.target.hasAttribute('data-mx-file-input'))upload(e.target.files);else if(e.target.hasAttribute('data-mx-person-filter')){getDraft();personFilter=e.target.value;choisis.clear();renderApp();}else if(e.target.hasAttribute('data-mx-proches')){getDraft();inclureProches=e.target.checked;choisis.clear();renderApp();}else if(e.target.hasAttribute('data-mx-dans-dossier')){getDraft();dansDossier=e.target.checked;choisis.clear();renderApp();}else if(e.target.hasAttribute('data-mx-type')){getDraft();typeFilter=e.target.value;choisis.clear();renderApp();}else if(e.target.hasAttribute('data-mx-sort')){getDraft();sort=e.target.value;renderApp();}});
    app.addEventListener('dragover',e=>{const drop=e.target.closest('[data-mx-drop]');if(drop){e.preventDefault();drop.classList.add('dragover');}});
    app.addEventListener('dragleave',e=>e.target.closest('[data-mx-drop]')?.classList.remove('dragover'));
    app.addEventListener('drop',e=>{if(e.target.closest('[data-mx-drop]')){e.preventDefault();upload(e.dataTransfer.files);}});
    let avantIds=null;
    function avantRelecture(ids){avantIds=ids??[...V4.ids];getDraft();}
    function apresRelecture(ids){const avant=ids??avantIds;avantIds=null;if(avant){const remap=i=>{const n=V4.ids.indexOf(avant[Number(i)]);return n<0?null:n;};if(scope!==null)scope=remap(scope);if(personFilter!==''){const i=remap(personFilter);personFilter=i===null?'':String(i);}}if(selected&&!file(selected))selected=null;choisis.clear();syncPeople();}
    function bloquerRelecture(){if(!modal||occupe)return false;modal.perime=true;const el=app.querySelector('[data-mx-form]');if(!el)return false;el.querySelector('button[type=submit]').disabled=true;const msg=el.querySelector('.pf-erreur')??el.insertBefore(Object.assign(document.createElement('p'),{className:'pf-erreur',role:'alert'}),el.querySelector('footer'));msg.textContent='Les données ont été relues. Fermez puis rouvrez cette fenêtre avant de modifier.';return true;}
    function ouvrirDirect(id){const f=file(id);if(!f)return;folder=canonique(f.folder);selected=id;search='';personFilter='';choisis.clear();path(folder).forEach(x=>expanded.add(x));renderApp();revealFile();}
    return {render,estDossier:id=>dossierRecherche(id),estDocumentDossier:id=>{const f=file(id);return f&&dossierRecherche(f.folder);},pageEdition,rendreEdition,syncPeople,avantRelecture,apresRelecture,bloquerRelecture,ouvrirDirect,effacerBrouillons:()=>drafts.clear(),action:kind=>kind==='upload'?app.querySelector('[data-mx-file-input]')?.click():openModal(kind),
      fermerDocument(){if(!selected)return false;if(!occupe){getDraft();selected=null;renderApp();}return true;},
      position(p,n){return scope!==p||notes!==n?{folder:null,doc:null}:{folder:folder===root()?null:folder,doc:selected};},
      aller(p,n,f,doc){getDraft();const avant=[scope,notes,folder];scope=p;notes=n;choisis.clear();menu=null;modal=null;folder=canonique(f?.match(/^person-\d+$/)?personRoot(Number(f.slice(7))):f??root());selected=doc&&file(doc)?doc:null;
        // fermer un document ne doit pas effacer la recherche qui l'a trouvé
        if(avant[0]!==scope||avant[1]!==notes||avant[2]!==folder){if(avant[0]!==scope||avant[1]!==notes)avantTous=root();else if(folder===ALL&&avant[2]!==ALL)avantTous=avant[2];search='';personFilter='';typeFilter='';if(!desktop)arborescenceOuverte=false;}path(folder).forEach(x=>expanded.add(x));},
      reset(){getDraft();selected=null;redaction=null;modal=null;feedback='';},inspect(){return clone(data);}};
  }
  return {create};
})();