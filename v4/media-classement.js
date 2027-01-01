/** Classement personnel virtuel : mêmes six dossiers, sans déplacement ni copie physique. */
window.V4mediaClassement=(()=>{
  const noms = Object.freeze({images:'Images',liens:'Liens',actes:'Actes',pistes:'Pistes',notes:'Notes',divers:'Divers'});
  // Garder les types documentaires détaillés de la bibliothèque générale et des preuves.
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
  /** Alias des anciennes catégories réservées. Ne réécrit jamais les fichiers ni la base. */
  function canonique(id){
    const m=info(id);return m?dossier(m[1],categorieAncienne(m[2])):id;
  }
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
    if(f.kind==='note'||/^texte$/i.test(f.format||'')||pieces.every(p=>/^memo:/i.test(p.chemin||'')))return 'notes';
    const web=p=>Boolean(p.lien)||/^https?:/i.test(p.chemin||'')||/^lien$/i.test(p.format||'');
    const local=pieces.filter(p=>!web(p));
    if(pieces.length&&!local.length)return 'liens';
    const image=p=>/^(?:image\/)?(?:png|jpe?g|gif|webp|bmp|tiff?|svg|heic|avif)$/i.test(p.format||'')||/\.(?:png|jpe?g|gif|webp|bmp|tiff?|svg|heic|avif)(?:\?|$)/i.test(p.chemin||p.src||'');
    const texte=p=>/^(?:txt|md|rtf|text\/plain)$/i.test(p.format||'')||/\.(?:txt|md|rtf)$/i.test(p.chemin||'');
    if(local.some(texte)&&local.every(texte))return 'notes';
    if(historiques[type(f)]==='actes'||estActe(titre))return 'actes';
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
  function construire(ids,personnes,files,folders) {
    // Réparer seulement la projection des parents hérités. Les dossiers note-* sont réels.
    const racines=new Set(ids.map(id=>'person-'+id));
    const normaux=folders.filter(f=>!f.smart&&!racines.has(f.id)).map(f=>{
      const parent=canonique(f.parent);return parent===f.parent?f:{...f,parent};
    });
    const personnesDossiers=ids.map((id,i)=>({id:'person-'+id,name:personnes[i],parent:'people',person:i}));
    const groupes=ids.flatMap((id,i)=>Object.entries(noms).map(([type,name])=>({id:dossier(id,type),parent:'person-'+id,name,smart:true,person:i,personId:id,type})));
    return [...normaux,...personnesDossiers,...groupes];
  }
  return {type,typePour,categoriePersonne,construire,canonique,noms};
})();
