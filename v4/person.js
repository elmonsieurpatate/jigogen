/* Fiches individuelles — données locales de la maquette. Les indices historiques
   restent stables pour conserver les associations de la médiathèque. */
window.JigoPersons = (() => {
  const KEY='v4:persons';
  const empty=()=>({first:'',last:'',alias:'',sex:'Non renseigné',life:'Non renseigné',occupation:'',residence:'',generation:'',sosa:'',certainty:'À vérifier',bio:'',photo:'',events:[],sources:[]});
  const ev=(type,date='',place='',certainty='À vérifier',source='',details='')=>({id:'ev-'+type+'-'+Math.random().toString(36).slice(2),type,date,place,certainty,source,details});
  const person=(first,last,other={})=>({...empty(),first,last,...other});
  const initial=V4.personnes.map(x=>person(x.first,x.last,x));
  const seededLinks=V4.liens;
  const clone=x=>JSON.parse(JSON.stringify(x));
  const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const full=p=>[p?.first,p?.last].filter(Boolean).join(' ')||'Personne sans nom';
  const year=d=>String(d||'').match(/\b(\d{4})\b/)?.[1]||'';
  const date=d=>{if(!d)return '';const s=String(d);if(/^\d{4}-\d{2}-\d{2}$/.test(s)){const x=new Date(s+'T12:00:00');if(!isNaN(x))return x.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});}if(/^\d{4}-\d{2}$/.test(s)){const x=new Date(s+'-01T12:00:00');if(!isNaN(x))return x.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});}return s;};
  const getEvent=(p,type)=>p.events.find(e=>e.type===type);
  const deathAge=p=>{const b=getEvent(p,'Naissance')?.date,d=getEvent(p,'Décès')?.date;if(!year(b)||!year(d))return '';let n=Number(year(d))-Number(year(b));if(/^\d{4}-\d{2}-\d{2}$/.test(b)&&/^\d{4}-\d{2}-\d{2}$/.test(d)){if(d.slice(5)<b.slice(5))n--;return n>=0?n+' ans':''}return n>=0?'env. '+n+' ans':'';};
  const lifeSpan=p=>{const b=year(getEvent(p,'Naissance')?.date),d=year(getEvent(p,'Décès')?.date);return b||d?(b||'?')+' – '+(d|| (p.life==='Vivant(e)'?'présent':'?')):'';};
  const eventIcons={'Naissance':'baby','Baptême':'droplets','Mariage':'heart-handshake','Décès':'calendar','Sépulture':'map-pin','Recensement':'clipboard-list','Résidence':'house','Profession':'briefcase-business','Service militaire':'shield','Divorce':'git-merge','Autre':'calendar'};
  const eventTypes=Object.keys(eventIcons);
  const certs=['À vérifier','Hypothèse','Référence indiquée','Probable','Prouvée','Contradictoire'];
  const relations=['parent','partner','child','sibling'];
  function create({app,renderApp,I,esc,onOpen,onMedia,onTree,getCurrent,getTab,names,onNames}){
    let state;try{state=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}
    if(!state||!Array.isArray(state.people)||!Array.isArray(state.links))state={people:clone(initial),links:clone(seededLinks)};
    state.people=state.people.map(p=>({...empty(),...p,events:p.events||[],sources:p.sources||[]}));
    names.splice(0,names.length,...state.people.map(full));
    let modal=null,feedback='',sort='name',personQuery='';
    const P=id=>state.people[id];
    const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));return true;}catch{feedback='Stockage local saturé ou indisponible. Modifications conservées pour cette session.';return false;}};
    const redraw=()=>renderApp();
    const updateNames=()=>{names.splice(0,names.length,...state.people.map(full));onNames?.();};
    const text=(v)=>v?esc(v):'<span class="pf-unknown">Non renseigné</span>';
    const iconButton=(label,icon,attr)=>'<button type="button" class="pf-icon-button" title="'+esc(label)+'" aria-label="'+esc(label)+'" '+attr+'>'+I(icon)+'</button>';
    const button=(label,icon,attr,primary=false)=>'<button type="button" class="'+(primary?'jg-primary':'jg-button')+' pf-button" '+attr+'>'+I(icon)+'<span>'+esc(label)+'</span></button>';
    const status=(s)=>'<span class="pf-status '+(s==='Prouvée'?'good':s==='Contradictoire'?'danger':s==='À vérifier'||s==='Hypothèse'?'warn':'neutral')+'">'+esc(s||'À vérifier')+'</span>';
    const avatar=(p,size='')=>'<span class="pf-avatar '+size+' '+(p.sex==='Femme'?'female':p.sex==='Homme'?'male':'')+'">'+(/^data:image\/(png|jpeg|webp|gif);base64,/i.test(p.photo||'')?'<img alt="" src="'+esc(p.photo)+'">':esc([p.first,p.last].filter(Boolean).map(s=>s.trim()[0]).join('').toUpperCase()||'?'))+'</span>';
    const label=(title,value)=>'<div class="pf-field"><dt>'+esc(title)+'</dt><dd>'+text(value)+'</dd></div>';
    const card=(title,icon,html,action='')=>'<section class="pf-card"><header class="pf-card-title"><h3>'+I(icon)+esc(title)+'</h3>'+action+'</header>'+html+'</section>';
    function relationList(id,type){
      let arr=[];
      if(type==='parent')arr=state.links.filter(l=>l.type==='parent'&&l.b===id).map(l=>({id:l.a,l}));
      if(type==='child')arr=state.links.filter(l=>l.type==='parent'&&l.a===id).map(l=>({id:l.b,l}));
      if(type==='partner')arr=state.links.filter(l=>l.type==='partner'&&(l.a===id||l.b===id)).map(l=>({id:l.a===id?l.b:l.a,l}));
      if(type==='sibling'){
        const parents=new Set(relationList(id,'parent').map(x=>x.id));
        arr=state.links.filter(l=>l.type==='parent'&&parents.has(l.a)&&l.b!==id).map(l=>({id:l.b,l:null}));
        arr.push(...state.links.filter(l=>l.type==='sibling'&&(l.a===id||l.b===id)).map(l=>({id:l.a===id?l.b:l.a,l})));
      }
      return Array.from(new Map(arr.filter(x=>P(x.id)).map(x=>[x.id,x])).values());
    }
    function relative(x,role,editable=false){
      const p=P(x.id),meta=[role,lifeSpan(p),x.l?.type==='partner'&&x.l.date?date(x.l.date):'',x.l?.type==='partner'?x.l.place:''].filter(Boolean).join(' · ');
      return '<div class="pf-relative"><button type="button" data-person="'+x.id+'" class="pf-relative-open">'+avatar(p,'small')+'<span><b>'+esc(full(p))+'</b><small>'+esc(meta)+'</small></span>'+I('chevron-right')+'</button>'+(editable&&x.l?iconButton('Modifier le lien avec '+full(p),'pencil','data-pf-link-edit="'+state.links.indexOf(x.l)+'"'):'')+'</div>';
    }
    function familyGroup(id,type,title,editable=false){
      const items=relationList(id,type);
      const roleOf=x=>{const p=P(x.id);return type==='parent'?(p.sex==='Homme'?'Père':p.sex==='Femme'?'Mère':'Parent'):type==='partner'?'Conjoint / conjointe':type==='child'?(p.sex==='Homme'?'Fils':p.sex==='Femme'?'Fille':'Enfant'):p.sex==='Homme'?'Frère':p.sex==='Femme'?'Sœur':'Fratrie';};
      return '<div class="pf-family-group"><div class="pf-family-label"><span>'+esc(title)+' <small>'+items.length+'</small></span>'+iconButton('Ajouter '+({parent:'un parent',partner:'un conjoint',child:'un enfant',sibling:'un frère ou une sœur'}[type]),'plus','data-pf-link="'+type+'"')+'</div>'+(items.length?items.map(x=>relative(x,roleOf(x),editable)).join(''):'<p class="pf-family-empty">Aucun lien renseigné</p>')+'</div>';
    }
    function family(id,editable=false){return card('Famille et liens','users-round','<div class="pf-family">'+familyGroup(id,'parent','Parents',editable)+familyGroup(id,'partner','Conjoints / unions',editable)+familyGroup(id,'child','Enfants',editable)+familyGroup(id,'sibling','Frères et sœurs',editable)+'</div>',editable?'':button('Voir la famille','users-round','data-person-tab="family"'));}
    function vitals(p){
      const types=['Naissance','Décès'];
      return '<div class="pf-vitals">'+types.map(t=>{const e=getEvent(p,t);return '<div class="pf-vital"><span class="pf-vital-icon '+(t==='Naissance'?'birth':'death')+'">'+I(eventIcons[t])+'</span><div><div class="pf-vital-label">'+t+'</div><strong>'+text(date(e?.date))+'</strong><span class="pf-vital-place">'+text(e?.place)+'</span></div>'+iconButton('Modifier '+t.toLowerCase(),'pencil','data-pf-event="'+esc(e?.id||'new')+'" data-type="'+t+'"')+'</div>';}).join('')+'</div>';
    }
    function eventRow(e,p,editable=true){
      const source=p.sources.find(s=>s.id===e.source);
      return '<div class="pf-event"><div class="pf-event-date">'+esc(date(e.date)||'Date inconnue')+'</div><div class="pf-event-marker">'+I(eventIcons[e.type]||'calendar')+'</div><div class="pf-event-info"><b>'+esc(e.type)+'</b><div class="pf-event-place">'+(e.place?I('map-pin')+esc(e.place):'<span class="pf-unknown">Lieu non renseigné</span>')+'</div>'+(e.details?'<p>'+esc(e.details)+'</p>':'')+(source?'<button type="button" class="pf-source-link" data-pf-source="'+esc(source.id)+'">'+I('book-open')+esc(source.title)+'</button>':'')+'</div><div class="pf-event-side">'+(editable?status(e.certainty):'')+(editable?iconButton('Modifier '+e.type,'pencil','data-pf-event="'+esc(e.id)+'"'):'')+'</div></div>';
    }
    const ordered=p=>[...p.events].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
    function chronology(p,short=false){const all=ordered(p),rows=short?all.slice(0,4):all;return card(short?'Événements de vie':'Chronologie','calendar-days','<div class="pf-timeline">'+(rows.length?rows.map(e=>eventRow(e,p)).join(''):'<div class="pf-empty">Aucun événement renseigné.</div>')+'</div>',button('Ajouter un événement','plus','data-pf-event="new"')+(short&&all.length>4?button('Tout voir','calendar-days','data-person-tab="timeline"'):''));}
    function sourceList(p,short=false){const rows=short?p.sources.slice(0,3):p.sources;return card('Sources et citations','book-open','<div class="pf-source-list">'+(rows.length?rows.map(s=>'<button type="button" class="pf-source-row" data-pf-source="'+esc(s.id)+'"><span class="pf-source-icon">'+I('file-text')+'</span><span><b>'+esc(s.title)+'</b><small>'+esc([s.type,s.date,s.reference?'Cote : '+s.reference:'Cote à compléter'].filter(Boolean).join(' · '))+'</small></span>'+I('chevron-right')+'</button>').join(''):'<div class="pf-empty">Aucune source associée.</div>')+'</div>',button('Ajouter une source','plus','data-pf-source="new"')+(short&&p.sources.length>3?button('Toutes les sources','book-open','data-person-tab="sources"'):''));}
    function identity(p){return card('Identité','user-round','<dl class="pf-fields">'+label('Prénom(s)',p.first)+label('Nom de naissance',p.last)+label('Variantes / alias',p.alias)+label('Sexe',p.sex==='Non renseigné'?'':p.sex)+label('Statut de vie',p.life==='Non renseigné'?'':p.life)+label('Âge au décès',deathAge(p))+label('Profession',p.occupation)+label('Domicile',p.residence)+label('Génération',p.generation)+label('N° Sosa',p.sosa)+'</dl>',button('Modifier','pencil','data-pf-edit'));}
    function biography(p){return card('Résumé biographique','notebook-pen','<div class="pf-bio">'+(p.bio?'<p>'+esc(p.bio).replace(/\n/g,'<br>')+'</p>':'<p class="pf-unknown">Aucun résumé renseigné.</p>')+'<button type="button" class="pf-source-link" data-person-tab="notes">'+I('file-text')+' Ouvrir les notes de recherche</button></div>',button('Modifier','pencil','data-pf-edit'));}
    function header(id,p,tab){
      const tabs=[['profile','Vue d’ensemble','layout-dashboard'],['family','Famille','users-round'],['timeline','Chronologie','calendar-days'],['sources','Sources','book-open'],['media','Médias','image'],['notes','Notes','notebook-pen']];
      return '<div class="pf-topline"><button type="button" class="pf-back" data-person-back>'+I('chevron-left')+' Toutes les personnes</button></div><div class="pf-header"><div class="pf-heading"><button type="button" class="pf-photo-button" data-pf-photo aria-label="Ajouter ou modifier la photo">'+avatar(p,'large')+'<span class="pf-photo-edit">'+I('camera')+'</span></button><div class="pf-heading-copy"><h1>'+esc(full(p))+'</h1><p>'+esc([lifeSpan(p),p.occupation].filter(Boolean).join(' · ')||'Dates de vie non renseignées')+'</p><div class="pf-head-status">'+status(p.certainty)+(p.life!=='Non renseigné'?'<span class="pf-life-state">'+esc(p.life)+'</span>':'')+'</div></div></div><div class="pf-head-actions">'+button('Ajouter un événement','plus','data-pf-event="new"')+button('Modifier la fiche','pencil','data-pf-edit',true)+'</div></div><nav class="pf-tabs" role="tablist" aria-label="Fiche individuelle">'+tabs.map(([k,label,ic])=>'<button role="tab" type="button" data-person-tab="'+k+'" aria-selected="'+(tab===k)+'">'+I(ic)+'<span>'+label+'</span></button>').join('')+'</nav><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-pf-photo-input hidden>';
    }
    function render(id,tab){
      const p=P(id);if(!p)return '';
      let html='';
      if(tab==='profile')html=vitals(p)+'<div class="pf-overview"><div class="pf-stack">'+identity(p)+chronology(p,true)+biography(p)+'</div><div class="pf-stack">'+family(id)+sourceList(p,true)+'</div></div>';
      else if(tab==='family')html='<div class="pf-family-page">'+family(id,true)+'</div>';
      else if(tab==='timeline')html=chronology(p);
      else if(tab==='sources')html=sourceList(p);
      return '<div class="pf-screen">'+header(id,p,tab)+(feedback?'<div class="pf-feedback" role="status">'+esc(feedback)+'</div>':'')+html+'</div>';
    }
    function list(query=''){
      const rows=state.people.map((p,id)=>({p,id})).filter(({p})=>norm([full(p),p.alias,p.occupation,p.residence,...p.events.map(e=>e.date+' '+e.place)].join(' ')).includes(norm(query)));
      rows.sort((a,b)=>sort==='date'?(getEvent(a.p,'Naissance')?.date||'9999').localeCompare(getEvent(b.p,'Naissance')?.date||'9999'):a.p.last.localeCompare(b.p.last,'fr')||a.p.first.localeCompare(b.p.first,'fr'));
      return '<div class="pf-list-heading"><div><h1>Personnes</h1><p>'+state.people.length+' fiches individuelles</p></div>'+button('Nouvelle personne','user-plus','data-pf-new',true)+'</div><section class="pf-card pf-people"><div class="pf-list-toolbar"><label class="mx-search">'+I('search')+'<input data-search placeholder="Rechercher par nom, lieu, date…" aria-label="Rechercher une personne" value="'+esc(query)+'"></label><label class="pf-sort"><span>Trier par</span><select data-pf-sort aria-label="Trier les personnes"><option value="name" '+(sort==='name'?'selected':'')+'>Nom</option><option value="date" '+(sort==='date'?'selected':'')+'>Naissance</option></select></label></div><div class="pf-table-scroll"><table class="pf-table"><thead><tr><th>Nom et prénom</th><th>Naissance</th><th>Décès</th><th>Famille</th><th>Fiabilité</th><th></th></tr></thead><tbody>'+rows.map(({p,id})=>'<tr><td><button class="pf-person-cell" type="button" data-person="'+id+'">'+avatar(p,'small')+'<span><b>'+esc(full(p))+'</b><small>'+esc(p.alias||p.occupation||'')+'</small></span></button></td><td><span>'+text(date(getEvent(p,'Naissance')?.date))+'</span><small>'+esc(getEvent(p,'Naissance')?.place||'')+'</small></td><td><span>'+text(date(getEvent(p,'Décès')?.date))+'</span><small>'+esc(getEvent(p,'Décès')?.place||'')+'</small></td><td>'+relationList(id,'parent').length+' parent(s) · '+relationList(id,'child').length+' enfant(s)</td><td>'+status(p.certainty)+'</td><td>'+iconButton('Ouvrir '+full(p),'chevron-right','data-person="'+id+'"')+'</td></tr>').join('')+'</tbody></table>'+(rows.length?'':'<div class="pf-empty">Aucune personne trouvée.</div>')+'</div><div class="pf-list-count">'+rows.length+' résultat'+(rows.length===1?'':'s')+'</div></section>';
    }
    const input=(name,label,value='',placeholder='',required=false)=>'<label>'+esc(label)+'<input name="'+esc(name)+'" value="'+esc(value||'')+'" placeholder="'+esc(placeholder)+'" '+(required?'required':'')+'></label>';
    const select=(name,label,opts,value)=>'<label>'+esc(label)+'<select name="'+name+'">'+opts.map(o=>{const [k,v]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(k)+'" '+(String(k)===String(value)?'selected':'')+'>'+esc(v)+'</option>';}).join('')+'</select></label>';
    const area=(name,label,value='')=>'<label class="pf-span">'+esc(label)+'<textarea name="'+name+'" rows="4">'+esc(value)+'</textarea></label>';
    function form(){
      if(!modal)return '';
      let p=P(getCurrent()),title='',fields='',del='';
      const kind=modal.kind;
      if(kind==='edit'||kind==='new'){
        if(kind==='new')p=empty();
        title=kind==='new'?'Nouvelle personne':'Modifier la fiche';
        fields=input('first','Prénom(s)',p.first,'',true)+input('last','Nom de naissance',p.last,'',true)+input('alias','Variantes orthographiques / alias',p.alias)+select('sex','Sexe',['Non renseigné','Homme','Femme','Autre'],p.sex)+select('life','Statut de vie',['Non renseigné','Vivant(e)','Décédé(e)'],p.life)+select('certainty','Fiabilité',certs,p.certainty)+input('occupation','Profession',p.occupation)+input('residence','Domicile',p.residence)+input('generation','Génération',p.generation,'Ex. +2')+input('sosa','Numéro Sosa',p.sosa)+area('bio','Résumé biographique',p.bio);
        for(const [type,prefix] of [['Naissance','birth'],['Décès','death']]){const e=getEvent(p,type);fields+='<div class="pf-form-section pf-span">'+type+'</div>'+input(prefix+'Date','Date',e?.date,'AAAA-MM-JJ, année ou date estimée')+input(prefix+'Place','Lieu',e?.place,'Commune, département, pays');}
      }
      if(kind==='event'){
        const e=p.events.find(x=>x.id===modal.id)||{type:modal.type||'Naissance',date:'',place:'',certainty:'À vérifier',source:'',details:''};
        title=modal.id==='new'?'Ajouter un événement':'Modifier un événement';
        fields=select('type','Type',eventTypes,e.type)+input('date','Date',e.date,'AAAA-MM-JJ, année ou vers 1800')+input('place','Lieu',e.place,'Commune, département, pays')+select('certainty','Fiabilité',certs,e.certainty)+select('source','Source associée',[['','Aucune source'],...p.sources.map(s=>[s.id,s.title])],e.source)+area('details','Informations complémentaires',e.details);
        if(modal.id!=='new')del='<button class="pf-danger" type="button" data-pf-delete="event">Retirer cet événement</button>';
      }
      if(kind==='source'){
        const s=p.sources.find(x=>x.id===modal.id)||{};
        title=modal.id==='new'?'Ajouter une source':'Source et citation';
        fields=input('title','Titre de la source',s.title,'Ex. Registre paroissial',true)+select('type','Type',['Acte','Registre paroissial','État civil','Recensement','Répertoire','Document militaire','Livre','Site web','Autre'],s.type||'Acte')+input('date','Date / période',s.date)+input('repository','Dépôt / organisme',s.repository)+input('reference','Cote, vue, page, numéro',s.reference)+input('url','Lien vers le document',s.url,'https://…')+area('notes','Citation, transcription ou commentaire',s.notes);
        if(s.url&&/^https?:\/\//i.test(s.url))fields+='<a class="pf-source-url pf-span" target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">Consulter la source originale</a>';
        if(modal.id!=='new')del='<button class="pf-danger" type="button" data-pf-delete="source">Retirer cette source</button>';
      }
      if(kind==='link'){
        const id=getCurrent(),existing=modal.index!==undefined?state.links[modal.index]:null,other=existing?(existing.a===id?existing.b:existing.a):'';
        title=existing?'Modifier un lien familial':'Ajouter un lien familial';
        if(existing){fields='<div class="pf-span pf-form-person">'+avatar(P(other),'small')+'<b>'+esc(full(P(other)))+'</b></div>'+select('certainty','Fiabilité',certs,existing.certainty)+input('relDate','Date du lien / union',existing.date)+input('relPlace','Lieu',existing.place)+area('relNotes','Référence et commentaire',existing.notes||'');del='<button class="pf-danger" type="button" data-pf-delete="link">Retirer ce lien</button>';}
        else{fields=select('relation','Relation',[['parent','Parent de cette personne'],['partner','Conjoint / conjointe'],['child','Enfant de cette personne'],['sibling','Frère ou sœur']],modal.type||'parent')+select('target','Personne existante',[['','Sélectionner ou créer ci-dessous'],...state.people.map((q,i)=>[i,full(q)]).filter(([i])=>i!==id)],'')+select('certainty','Fiabilité',certs,'À vérifier')+input('relDate','Date du lien / union')+input('relPlace','Lieu')+area('relNotes','Référence et commentaire')+'<div class="pf-form-section pf-span">Ou créer une personne</div>'+input('first','Prénom(s)')+input('last','Nom de naissance')+select('sex','Sexe',['Non renseigné','Homme','Femme','Autre'],'Non renseigné');}
      }
      return '<div class="pf-modal-back"><form class="pf-modal" data-pf-form="'+kind+'" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><header><h2>'+esc(title)+'</h2>'+iconButton('Fermer','x','data-pf-cancel')+'</header><div class="pf-form-body">'+fields+'</div><footer>'+del+'<div class="pf-form-actions">'+button('Annuler','x','data-pf-cancel')+'<button class="jg-primary pf-button" type="submit">'+I('check')+' Enregistrer</button></div></footer></form></div>';
    }
    function open(kind,opts={}){modal={kind,...opts};feedback='';redraw();requestAnimationFrame(()=>app.querySelector('.pf-modal input')?.focus());}
    function saveEventFields(p,type,d,place){let e=getEvent(p,type);if(!e&&(d||place)){e={id:uid(),type,date:'',place:'',certainty:'À vérifier',source:'',details:''};p.events.push(e);}if(e){e.date=d;e.place=place;}}
    app.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.pfEdit!==undefined){open('edit');return}
      if(d.pfNew!==undefined){open('new');return}
      if(d.pfEvent!==undefined){open('event',{id:d.pfEvent,type:d.type});return}
      if(d.pfSource!==undefined){open('source',{id:d.pfSource});return}
      if(d.pfLink!==undefined){open('link',{type:d.pfLink});return}
      if(d.pfLinkEdit!==undefined){open('link',{index:Number(d.pfLinkEdit)});return}
      if(d.pfCancel!==undefined){modal=null;redraw();return}
      if(d.pfPhoto!==undefined){app.querySelector('[data-pf-photo-input]')?.click();return}
      if(d.pfTree!==undefined){onTree?.(getCurrent());return}
      if(d.pfDelete!==undefined&&modal){const p=P(getCurrent());if(d.pfDelete==='event')p.events=p.events.filter(x=>x.id!==modal.id);if(d.pfDelete==='source'){p.sources=p.sources.filter(x=>x.id!==modal.id);p.events.forEach(e=>{if(e.source===modal.id)e.source='';});}if(d.pfDelete==='link')state.links.splice(modal.index,1);feedback='Élément retiré de la fiche.';modal=null;persist();redraw();}
    });
    app.addEventListener('submit',e=>{
      const el=e.target.closest('[data-pf-form]');if(!el||!modal)return;e.preventDefault();const f=new FormData(el),v=k=>String(f.get(k)||'').trim();const id=getCurrent();let p=P(id),next=null;const kind=modal.kind;
      if(kind==='edit'||kind==='new'){
        if(kind==='new'){p=empty();state.people.push(p);next=state.people.length-1;}
        ['first','last','alias','sex','life','certainty','occupation','residence','generation','sosa','bio'].forEach(k=>p[k]=v(k));
        saveEventFields(p,'Naissance',v('birthDate'),v('birthPlace'));saveEventFields(p,'Décès',v('deathDate'),v('deathPlace'));if(v('deathDate'))p.life='Décédé(e)';updateNames();
      }
      if(kind==='event'){
        const r={id:modal.id==='new'?uid():modal.id,type:v('type'),date:v('date'),place:v('place'),certainty:v('certainty'),source:v('source'),details:v('details')};
        if(modal.id==='new')p.events.push(r);else{const i=p.events.findIndex(x=>x.id===modal.id);if(i>=0)p.events[i]=r;}if(r.type==='Décès'&&r.date)p.life='Décédé(e)';
      }
      if(kind==='source'){
        const url=v('url');if(url&&!/^https?:\/\//i.test(url)){const field=el.elements.url;field.setCustomValidity('Indiquez une adresse http:// ou https://');field.reportValidity();field.addEventListener('input',()=>field.setCustomValidity(''),{once:true});return;}
        const r={id:modal.id==='new'?uid():modal.id};for(const k of ['title','type','date','repository','reference','url','notes'])r[k]=v(k);
        if(modal.id==='new')p.sources.push(r);else{const i=p.sources.findIndex(x=>x.id===modal.id);if(i>=0)p.sources[i]=r;}
      }
      if(kind==='link'){
        if(modal.index!==undefined){Object.assign(state.links[modal.index],{certainty:v('certainty'),date:v('relDate'),place:v('relPlace'),notes:v('relNotes')});}
        else{
          let other=v('target')!==''?Number(v('target')):null;const type=v('relation');
          if(other===null){if(!v('first')||!v('last')){el.elements.first.setCustomValidity('Choisissez une personne existante ou renseignez le prénom et le nom.');el.elements.first.reportValidity();el.elements.first.addEventListener('input',()=>el.elements.first.setCustomValidity(''),{once:true});el.elements.target.addEventListener('change',()=>el.elements.first.setCustomValidity(''),{once:true});return;}other=state.people.length;state.people.push(person(v('first'),v('last'),{sex:v('sex')}));updateNames();}
          const l={type:type==='child'?'parent':type,a:type==='parent'?other:id,b:type==='parent'?id:other,certainty:v('certainty'),date:v('relDate'),place:v('relPlace'),notes:v('relNotes')};
          if(P(other)&&other!==id&&!state.links.some(x=>x.type===l.type&&((x.a===l.a&&x.b===l.b)||(l.type!=='parent'&&x.a===l.b&&x.b===l.a)))){
            // Prevent circular ancestry.
            if(l.type==='parent'){const seen=new Set(),walk=n=>{if(n===l.a)return true;if(seen.has(n))return false;seen.add(n);return state.links.filter(x=>x.type==='parent'&&x.a===n).some(x=>walk(x.b));};if(walk(l.b)){feedback='Ce lien créerait une filiation circulaire.';modal=null;redraw();return;}}
            state.links.push(l);
          }
        }
      }
      modal=null;feedback='Modifications enregistrées.';persist();if(next!==null){onOpen(next);return;}redraw();
    });
    app.addEventListener('change',e=>{
      if(e.target.hasAttribute('data-pf-sort')){sort=e.target.value;redraw();return;}
      if(e.target.hasAttribute('data-pf-photo-input')){const f=e.target.files?.[0],id=getCurrent();if(!f||!P(id))return;if(f.size>800000||!['image/png','image/jpeg','image/webp','image/gif'].includes(f.type)){feedback='Choisissez une image PNG, JPG, WebP ou GIF de moins de 800 Ko.';redraw();return;}const r=new FileReader();r.onload=()=>{P(id).photo=String(r.result);feedback='Photo ajoutée.';persist();redraw();};r.readAsDataURL(f);}
    });
    function reset(){modal=null;feedback='';}
    return {render,list,form,reset,people:state.people,get:P,names,full,relationList,add:()=>open('new')};
  }
  return {create};
})();
