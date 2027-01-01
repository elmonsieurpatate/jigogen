/** Classement personnel virtuel : mêmes six dossiers, sans déplacement ni copie physique. */
window.V4mediaClassement=(()=>{
  const noms = Object.freeze({images:'Images',liens:'Liens',actes:'Actes',pistes:'Pistes',notes:'Notes',divers:'Divers'});
  // Garder les types documentaires détaillés de la bibliothèque générale et des preuves.
  const libelles={naissance:'Naissances et baptêmes',mariage:'Mariages et unions',deces:'Décès et sépultures',recensement:'Recensements',militaire:'Documents militaires',photo:'Photos',lien:'Liens et références',memo:'Notes et transcriptions',autre:'Divers (ancien classement)'};
  const historiques = {naissance:'actes',mariage:'actes',deces:'actes',recensement:'actes',militaire:'actes',photo:'images',lien:'liens',memo:'notes',autre:'divers'};
  const dossier=(id,type)=>`person-${id}:${type}`;
  const normaliser=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const estPiste=v=>/\b(pistes?|hypotheses?|a verifier)\b/.test(normaliser(v));
  const estActe=v=>/\b(actes?|naissances?|baptemes?|mariages?|deces|sepultures?|inhumations?|recensements?|matricules?|militaires?|registres?|listes nominatives)\b/.test(normaliser(v));
  const info=id=>/^person-(@[^@]+@):([a-z][a-z0-9_-]*)$/i.exec(id??'');
  function categorieAncienne(v){
    if(Object.hasOwn(noms,v))return v;
    if(Object.hasOwn(historiques,v))return historiques[v];
    if(estPiste(v)||/^(piste|hypothese)/i.test(v))return 'pistes';
    return estActe(v)?'actes':'divers';
  }
  /** Les anciens identifiants sont des destinations valides, pas des alias. */
  const canonique=id=>id;
  function type(f) {
    if(Object.hasOwn(historiques,f.categorie))return f.categorie;
    const ancien=/^type-([a-z]+)$/.exec(f.folder)?.[1];
    if(Object.hasOwn(historiques,ancien))return ancien;
    if(f.kind==='note')return 'memo';
    return 'autre';
  }
  function categoriePersonne(f) {
    const m=info(f.folder), pieces=f.pieces?.length?f.pieces:[f];
    const titre=[f.name,f.dossierOriginal,f.categorie,...pieces.map(p=>p.name)].join(' ');
    // L'étiquette de piste prévaut sur un mot comme « mariage » ou « décès ».
    if(estPiste(titre)||m&&categorieAncienne(m[2])==='pistes')return 'pistes';
    if(f.kind==='note'||pieces.every(p=>/^memo:/i.test(p.chemin||'')))return 'notes';
    const web=p=>Boolean(p.lien)||/^https?:/i.test(p.chemin||'')||/^lien$/i.test(p.format||'');
    const local=pieces.filter(p=>!web(p));
    if(pieces.length&&!local.length)return 'liens';
    const image=p=>/^(?:image\/)?(?:png|jpe?g|gif|webp|bmp|tiff?|svg|heic|avif)$/i.test(p.format||'')||/\.(?:png|jpe?g|gif|webp|bmp|tiff?|svg|heic|avif)(?:\?|$)/i.test(p.chemin||p.src||'');
    const texte=p=>/^(?:txt|md|rtf|text\/plain)$/i.test(p.format||'')||/\.(?:txt|md|rtf)$/i.test(p.chemin||'');
    if(historiques[type(f)]==='actes'||estActe(titre))return 'actes';
    if(/^texte$/i.test(f.format||'')||local.some(texte)&&local.every(texte))return 'notes';
    if(local.some(image)||type(f)==='photo')return 'images';
    if(type(f)==='memo')return 'notes';
    if(type(f)==='lien'||pieces.some(web))return 'liens';
    if(m&&!Object.hasOwn(noms,m[2]))return categorieAncienne(m[2]);
    return 'divers';
  }
  function typePour(f,id,folders) {
    const cat=categoriePersonne(f);
    // Un rangement volontaire dans une nouvelle catégorie reste propre à son propriétaire.
    // Les anciennes rubriques sont recalculées, pas prises pour des décisions volontaires.
    const m=info(f.folder);
    if(cat!=='pistes'&&m?.[1]===id&&Object.hasOwn(noms,m[2]))return m[2];
    return cat;
  }
  /** Un document ne possède qu'un emplacement principal par personne. */
  function destinationPour(f,id,folders,proprietaire=null) {
    const racine='person-'+id;
    const m=info(f.folder);
    if(m?.[1]===id||f.folder==='sources-person-'+id||f.folder===racine&&f.classementExplicite)return f.folder;
    // Un dossier créé par l'utilisateur garde ses fichiers, sans double affichage
    // dans les catégories automatiques de cette même personne.
    if(proprietaire===id&&f.folder!==racine&&folders.some(d=>d.id===f.folder&&!d.smart))return f.folder;
    const cat=categoriePersonne(f),ancien=type(f);
    // Reconstruire les anciennes rubriques automatiques avec leur contenu d'origine.
    // Les documents explicitement étiquetés comme pistes et liens Web restent rangés par nature.
    if(historiques[ancien]===cat)return dossier(id,ancien);
    return dossier(id,cat);
  }
  /** Le partage est un raccourci vers le document original, jamais une copie. */
  function destinataires(f,proprietaire,ids){
    if(f.folder==='trash')return [];
    const explicite=f.classementExplicite||f.kind==='source'&&Boolean(f.directPeople?.length);
    const lies=explicite?(f.directPeople??f.people??[]):(f.people??[]);
    if(!proprietaire&&!explicite&&lies.length<2)return [];
    return [...new Set(lies)].filter(i=>ids[i]&&ids[i]!==proprietaire);
  }
  function enquetes(files,folders){
    // Un dossier d’enquête a une adresse stable, indépendante de son titre et de toute personne.
    const recherches=new Map((window.V4?.suivi??[]).filter(d=>d.genre==='dossier'&&d.statut!=='ignore').map(d=>['enquete-'+d.id,{id:'enquete-'+d.id,name:d.titre,parent:'research',virtuel:'enquete'}]));
    for(const adresse of [...files.map(f=>f.folder),...folders.map(f=>f.parent)]){
      if(/^enquete-\d+$/.test(adresse??'')&&!recherches.has(adresse))recherches.set(adresse,{id:adresse,parent:'research',name:'Dossier archivé nº '+adresse.slice(8),virtuel:'enquete'});
    }
    return recherches;
  }
  function construire(ids,personnes,files,folders) {
    const racines=new Set(ids.map(id=>'person-'+id)), personnesIds=new Set(ids);
    const normaux=folders.filter(f=>!f.smart&&!f.virtuel&&!racines.has(f.id)).map(f=>f.id==='research'?{...f,name:'Dossiers',parent:null}:f.id==='branches'?{...f,name:'Actes et fichiers'}:f);
    const recherches=enquetes(files,normaux);
    const personnesDossiers=ids.map((id,i)=>({id:'person-'+id,name:personnes[i],parent:'people',person:i}));
    const groupes=new Map(ids.flatMap((id,i)=>Object.entries(noms).map(([type,name])=>[dossier(id,type),{id:dossier(id,type),parent:'person-'+id,name,smart:true,person:i,personId:id,type}])));
    function ajouter(adresse){
      const m=info(adresse);
      if(!m||!personnesIds.has(m[1])||Object.hasOwn(noms,m[2])||groupes.has(adresse)||normaux.some(f=>f.id===adresse))return;
      const type=m[2],id=m[1];
      groupes.set(adresse,{id:adresse,parent:dossier(id,categorieAncienne(type)),name:libelles[type]||type.replace(/[-_]+/g,' ').replace(/^./,c=>c.toUpperCase()),smart:true,legacy:true,person:ids.indexOf(id),personId:id,type});
    }
    // Garder tous les anciens dossiers effectivement référencés, y compris vides
    // lorsqu'ils contiennent seulement des sous-dossiers personnalisés.
    for(const f of folders){ajouter(f.id);ajouter(f.parent);}
    for(const f of files)ajouter(f.folder);
    const sources=[{id:'sources-catalogue',name:'Sources',parent:'root',virtuel:'sources'},...ids.map((id,i)=>({id:'sources-person-'+id,name:'Sources',parent:'person-'+id,person:i,personId:id,virtuel:'sources'}))];
    const parents=new Map([...normaux,...recherches.values(),...personnesDossiers,...groupes.values(),...sources].map(f=>[f.id,f.parent]));
    const owners=new Map(ids.map(id=>['person-'+id,id]));
    function owner(adresse){
      const seen=new Set();
      while(adresse&&!seen.has(adresse)){
        if(owners.has(adresse))return owners.get(adresse);
        seen.add(adresse);adresse=parents.get(adresse);
      }
      return null;
    }
    const destinatairesPresents=new Set();
    for(const f of files)if(f.folder!=='trash'){
      for(const i of destinataires(f,owner(f.folder),ids))destinatairesPresents.add(i);
      if(f.kind==='source')continue;
      const p=owner(f.folder),associes=new Set([...(f.people??[]).map(i=>ids[i]),p]);
      for(const id of associes)if(personnesIds.has(id)){
        // Même une ancienne rubrique devenue vide reste consultable.
        ajouter(dossier(id,type(f)));
        ajouter(destinationPour(f,id,normaux,p));
      }
    }
    const partages=[{id:'shared',name:'Partagés',parent:'root',virtuel:'partages'},
      ...[...destinatairesPresents].map(i=>({id:'shared-recipient-'+ids[i],name:personnes[i],parent:'shared',virtuel:'partage',destinataire:i})),
      ...ids.map((id,i)=>({id:'shared-person-'+id,name:'Partagés',parent:'person-'+id,virtuel:'partage',destinataire:i}))];
    return [...normaux,...recherches.values(),...personnesDossiers,...groupes.values(),...sources,...partages];
  }
  /** Une entrée par source GEDCOM, avec ses citations distinctes.
   * Les citations textuelles inline restent distinctes par leur identifiant réel.
   * Aucune entrée n'est créée dans la liste des fichiers ni dans la base.
   */
  function sourcesPour(catalogue,personnes,personne=null){
    const map=new Map();
    for(const s of catalogue??[])map.set(s.id,{id:s.id,source:s,catalogue:true,citations:[]});
    (personnes??[]).forEach((p,i)=>(p.sources??[]).forEach(s=>{
      const id=s.ref?.startsWith('@')?s.ref:s.id;
      const r=map.get(id)??{id,source:s,catalogue:false,citations:[]};
      if(!r.citations.some(c=>c.personne===i&&c.source.id===s.id))r.citations.push({personne:i,source:s});
      map.set(id,r);
    }));
    return [...map.values()].filter(r=>personne===null||r.citations.some(c=>c.personne===personne));
  }
  return {enquetes,type,typePour,categoriePersonne,destinationPour,construire,canonique,noms,sourcesPour,destinataires};
})();
