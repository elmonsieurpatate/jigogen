/** Dossiers automatiques : un document partagé reste un seul document, visible chez chaque personne. */
window.V4mediaClassement=(()=>{
  const noms = {naissance:'Naissances et baptêmes',mariage:'Mariages et unions',deces:'Décès et sépultures',recensement:'Recensements',militaire:'Documents militaires',photo:'Photos',lien:'Liens et références',memo:'Notes et transcriptions',autre:'Divers'};
  const dossier=(id,type)=>`person-${id}:${type}`;
  function type(f) {
    if(Object.hasOwn(noms,f.categorie))return f.categorie;
    const ancien=/^type-([a-z]+)$/.exec(f.folder)?.[1];
    if(Object.hasOwn(noms,ancien))return ancien;
    if(f.kind==='note')return 'memo';
    return 'autre';
  }
  function typePour(f,id,folders) {
    const destination=folders.find(d=>d.id===f.folder);
    return destination?.smart && destination.personId===id ? destination.type : type(f);
  }
  function construire(ids,personnes,files,folders) {
    const normaux=folders.filter(f=>!f.smart && !(f.parent==='people'&&f.id.startsWith('person-')));
    const anciens=new Set(normaux.flatMap(f=>[f.id,f.parent]).concat(files.map(f=>f.folder)));
    const groupes=new Map();
    const ajouter=(i,cat)=>{if(!ids[i]||!Object.hasOwn(noms,cat))return;const cle=dossier(ids[i],cat);groupes.set(cle,{id:cle,parent:'person-'+ids[i],name:noms[cat],smart:true,person:i,personId:ids[i],type:cat});};
    for(const id of anciens) {
      const m=/^person-(@[^@]+@):([a-z]+)$/.exec(id??'');
      if(m)ajouter(ids.indexOf(m[1]),m[2]);
    }
    const parents=new Map([...normaux,...groupes.values()].map(f=>[f.id,f.parent]));
    const rangs=new Map(ids.map((id,i)=>['person-'+id,i]));
    function proprietaire(id) {
      const vus=new Set();
      while(id&&!vus.has(id)){if(rangs.has(id))return rangs.get(id);vus.add(id);id=parents.get(id);}
      return null;
    }
    for(const f of files)if(f.folder!=='trash'){
      const i=proprietaire(f.folder),associes=new Set([...(f.people??[]),...(i===null?[]:[i])]);
      for(const p of associes){if(!ids[p])continue;const d=groupes.get(f.folder);ajouter(p,d?.personId===ids[p]?d.type:type(f));}
    }
    return [...normaux,...ids.map((id,i)=>({id:'person-'+id,name:personnes[i],parent:'people',person:i})),...groupes.values()];
  }
  return {type,typePour,construire,noms};
})();
