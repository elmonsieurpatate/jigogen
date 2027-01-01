/* Fiches individuelles et formulaires reliés aux opérations serveur. */
window.JigoPersons = (() => {
    const empty=()=>({app:'',first:'',last:'',birthName:'',alias:'',sex:'Non renseigné',life:'Non renseigné',occupation:'',residence:'',generation:'',sosa:'',certainty:'À vérifier',bio:'',photo:'',events:[],sources:[]});
  const full=p=>[p?.first,p?.last].filter(Boolean).join(' ')||'Personne sans nom';
  const year=d=>String(d||'').match(/\b(\d{4})\b/)?.[1]||'';
  const date=d=>{if(!d)return '';const s=String(d);if(/^\d{4}-\d{2}-\d{2}$/.test(s)){const x=new Date(s+'T12:00:00');if(!isNaN(x))return x.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});}if(/^\d{4}-\d{2}$/.test(s)){const x=new Date(s+'-01T12:00:00');if(!isNaN(x))return x.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});}return s;};
  const getEvent=(p,type)=>p.events.find(e=>e.type===type);
  const deathAge=p=>{const b=getEvent(p,'Naissance')?.date,d=getEvent(p,'Décès')?.date;if(!year(b)||!year(d))return '';let n=Number(year(d))-Number(year(b));if(/^\d{4}-\d{2}-\d{2}$/.test(b)&&/^\d{4}-\d{2}-\d{2}$/.test(d)){if(d.slice(5)<b.slice(5))n--;return n>=0?n+' ans':''}return n>=0?'env. '+n+' ans':'';};
  const lifeSpan=p=>{const b=year(getEvent(p,'Naissance')?.date),d=year(getEvent(p,'Décès')?.date);return b||d?(b||'?')+' – '+(d|| (p.life==='Vivant(e)'?'présent':'?')):'';};
  const eventIcons={'Naissance':'baby','Baptême':'droplets','Mariage':'heart-handshake','Décès':'calendar','Sépulture':'map-pin','Recensement':'clipboard-list','Résidence':'house','Profession':'briefcase-business','Service militaire':'shield','Divorce':'git-merge','Autre':'calendar'};
  const eventTypes=Object.keys(eventIcons);
  const situations={non_renseigne:'Non renseignée',celibataire:'Célibataire',marie:'Marié(e)',veuf:'Veuf / veuve',divorce:'Divorcé(e)',separe:'Séparé(e)',autre:'Autre'};
  const certs=['À vérifier','Hypothèse','Référence indiquée','Probable','Prouvée','Contradictoire'];
  function create({app,renderApp,I,esc,onOpen,onMedia,onTree,getCurrent,getTab,names,onNames}){
    const state={people:V4.personnes,links:V4.liens};
    names.splice(0,names.length,...state.people.map(full));
    let modal=null,feedback='',sort='name',categorie='all',personQuery='',occupe=false;
    const P=id=>state.people[id];
    const situation=p=>p.situation||(p.id&&(V4.entourage??[]).find(f=>!f.archive&&f.integration?.personne===p.id&&f.situation)?.situation)||'non_renseigne';
    const redraw=()=>renderApp();
    const updateNames=()=>{names.splice(0,names.length,...state.people.map(full));onNames?.();};
    const text=(v)=>v?esc(v):'<span class="pf-unknown">Non renseigné</span>';
    const button=V4ui.bouton,iconButton=V4ui.icone;
    const editButton=(...a)=>V4.ecriture?button(...a):'',editIcon=(...a)=>V4.ecriture?iconButton(...a):'';
    const status=(s)=>'<span class="pf-status '+(s==='Prouvée'?'good':s==='Contradictoire'?'danger':s==='À vérifier'||s==='Hypothèse'?'warn':'neutral')+'">'+esc(s||'À vérifier')+'</span>';
    const avatar=(p,size='')=>'<span class="pf-avatar '+size+' '+(p.sex==='Femme'?'female':p.sex==='Homme'?'male':'')+'">'+(p.photo?'<img alt="" src="'+esc(p.photo)+'">':esc([p.first,p.last].filter(Boolean).map(s=>s.trim()[0]).join('').toUpperCase()||'?'))+'</span>';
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
      return Array.from(new Map(arr.filter(x=>P(x.id)).map(x=>[type==='sibling'?x.id:`${x.id}|${x.l?.fam??''}`,x])).values());
    }
    function relative(x,role,editable=false){
      const p=P(x.id),meta=[role,lifeSpan(p),x.l?.type==='partner'&&x.l.date?date(x.l.date):'',x.l?.type==='partner'?x.l.place:''].filter(Boolean).join(' · ');
      return '<div class="pf-relative"><button type="button" data-person="'+x.id+'" class="pf-relative-open">'+avatar(p,'small')+'<span><b>'+esc(full(p))+'</b><small>'+esc(meta)+'</small></span>'+I('chevron-right')+'</button>'+(x.l?.type==='partner'&&x.l.fam?iconButton('Ouvrir cette union','heart-handshake','data-global-family="'+esc(x.l.fam)+'"'):'')+(editable&&x.l?editIcon('Modifier le lien avec '+full(p),'pencil','data-pf-link-edit="'+state.links.indexOf(x.l)+'"'):'')+'</div>';
    }
    function familyGroup(id,type,title,editable=false){
      const items=relationList(id,type), hors=P(id)?.entourage;
      const observes=V4.ecriture?V4entourage.relationsFamille(V4.ids[id],type):[];
      const ajout=hors?`data-ent-lier-personne="${esc(V4.ids[id])}" data-ent-type="${({parent:'enfant',partner:'conjoint',child:'parent',sibling:'frere_soeur'})[type]}"`: 'data-pf-link="'+type+'"';
      const roleOf=x=>{const p=P(x.id);return type==='parent'?(p.sex==='Homme'?'Père':p.sex==='Femme'?'Mère':'Parent'):type==='partner'?'Conjoint / conjointe':type==='child'?(p.sex==='Homme'?'Fils':p.sex==='Femme'?'Fille':'Enfant'):p.sex==='Homme'?'Frère':p.sex==='Femme'?'Sœur':'Fratrie';};
      return '<div class="pf-family-group"><div class="pf-family-label"><span>'+esc(title)+' <small>'+(items.length+observes.length)+'</small></span>'+editIcon('Ajouter '+({parent:'un parent',partner:'un conjoint',child:'un enfant',sibling:'un frère ou une sœur'}[type]),'plus',ajout)+'</div>'+((items.map(x=>relative(x,roleOf(x),editable)).join('')+(observes.length?V4entourage.cartesFamille(observes):''))||'<p class="pf-family-empty">Aucun lien renseigné</p>')+'</div>';
    }
    function family(id,editable=false){return card('Famille et liens','users-round','<div class="pf-family">'+familyGroup(id,'parent','Parents',editable)+familyGroup(id,'partner','Conjoints / unions',editable)+familyGroup(id,'child','Enfants',editable)+familyGroup(id,'sibling','Frères et sœurs',editable)+'</div>',editable?'':button('Voir la famille','users-round','data-person-tab="family"'));}
    const preuvesDe=(e,p)=>!e?[]:e.sourceCitations?.length?p.sources.filter(s=>e.sourceCitations.includes(s.id)):p.sources.filter(s=>s.id===e.sourceCitation||s.id===e.source||s.ref===e.source).slice(0,1);
    function preuveFait(e,p) {
      const sources=preuvesDe(e,p);
      if(sources.length) {
        const s=sources[0];
        return `<button type="button" class="pf-preuve-lien" data-pf-source="${esc(s.id)}">${I('book-open')} ${sources.length} citation${sources.length!==1?'s':''} · ${esc(e.certainty||'Référence indiquée')}</button>`;
      }
      if(!e)return '<small class="pf-preuve-vide">Aucun acte renseigné</small>';
      return V4.ecriture?`<button type="button" class="pf-preuve-lien pf-preuve-vide" data-pf-event="${esc(e.id)}">${I('book-open')} Sans citation · Rattacher une preuve</button>`:'<small class="pf-preuve-vide">Sans citation renseignée</small>';
    }
    function vitals(p){
      const types=['Naissance','Décès'];
      return '<div class="pf-vitals">'+types.map(t=>{
        const e=getEvent(p,t),vivant=t==='Décès'&&p.life==='Vivant(e)'&&!e;
        return '<div class="pf-vital"><span class="pf-vital-icon '+(t==='Naissance'?'birth':'death')+'">'+I(eventIcons[t])+'</span><div class="pf-vital-detail"><div class="pf-vital-label">'+t+'</div><strong>'+text(vivant?'Personne vivante':date(e?.date))+'</strong>'+(e?.place?'<span class="pf-vital-place">'+esc(e.place)+'</span>':'')+(vivant?'':preuveFait(e,p))+'</div>'+editIcon('Modifier '+t.toLowerCase(),'pencil','data-pf-event="'+esc(e?.id||'new')+'" data-type="'+t+'"')+'</div>';
      }).join('')+'</div>';
    }
    function eventRow(e,p,editable=true){
      const sources=preuvesDe(e,p);
      const preuves=sources.map(s=>'<button type="button" class="pf-source-link" data-pf-source="'+esc(s.id)+'">'+I('book-open')+esc(s.title)+(s.reference?' · '+esc(s.reference):'')+'</button>').join('');
      return '<div class="pf-event"><div class="pf-event-date">'+esc(date(e.date)||'Date inconnue')+'</div><div class="pf-event-marker">'+I(eventIcons[e.type]||'calendar')+'</div><div class="pf-event-info"><b>'+esc(e.type)+'</b><div class="pf-event-place">'+(e.place?I('map-pin')+esc(e.place):'<span class="pf-unknown">Lieu non renseigné</span>')+'</div>'+(e.details?'<p>'+esc(e.details)+'</p>':'')+preuves+'</div><div class="pf-event-side">'+(editable?status(e.certainty):'')+(editable?editIcon('Modifier '+e.type,'pencil','data-pf-event="'+esc(e.id)+'"'):'')+'</div></div>';
    }
    const cle=d=>(year(d)||'9999')+String(d||'');
    const ordered=p=>[...p.events].sort((a,b)=>cle(a.date).localeCompare(cle(b.date)));
    function chronology(p,short=false){const all=ordered(p),rows=short?all.slice(0,4):all;return card(short?'Événements de vie':'Chronologie','calendar-days','<div class="pf-timeline">'+(rows.length?rows.map(e=>eventRow(e,p)).join(''):'<div class="pf-empty">Aucun événement renseigné.</div>')+'</div>',editButton('Ajouter un événement','plus','data-pf-event="new"')+(short&&all.length>4?button('Tout voir','calendar-days','data-person-tab="timeline"'):''));}
    function sourceList(p,short=false){
      const rows=short?p.sources.slice(0,3):p.sources;
      const row=s=>{
        const i=(V4.actes??[]).findIndex(a=>a[7]?.cle===s.ref);
        const acte=i>=0?V4.actes[i]:null, original=acte?.[6]?.length;
        const lien=/^https?:\/\//i.test(s.url||'')?s.url:'';
        return `<div class="pf-citation-item"><button type="button" class="pf-source-row" data-pf-source="${esc(s.id)}"><span class="pf-source-icon">${I('file-text')}</span><span><b>${esc(s.title)}</b><small>${esc([s.contexte,s.type,s.date,s.reference?'Cote : '+s.reference:'Cote à compléter',s.certainty].filter(Boolean).join(' · '))}</small></span>${I('chevron-right')}</button>
          <div class="pf-citation-actions">${i>=0?`<button type="button" data-global-act="${i}">${I('file-text')} ${original?'Voir l’acte et ses images':'Voir la référence'}</button>`:''}${lien?`<a href="${esc(lien)}" target="_blank" rel="noopener noreferrer">${I('link-2')} Original en ligne</a>`:''}${s.transcription?`<button type="button" data-pf-source="${esc(s.id)}">${I('notebook-pen')} Transcription</button>`:''}</div></div>`;
      };
      return card('Sources et citations','book-open','<div class="pf-source-list">'+(rows.length?rows.map(row).join(''):'<div class="pf-empty">Aucune source associée.</div>')+'</div>',editButton('Ajouter une source','plus','data-pf-source="new"')+(short&&p.sources.length>3?button('Toutes les sources','book-open','data-person-tab="sources"'):''));
    }
    function suiviFiche(id,p) {
      const parents=relationList(id,'parent'), citations=p.sources.length;
      const documents=(V4.fichiers??[]).filter(f=>f.folder!=='trash'&&f.kind!=='note'&&(f.people??[]).includes(id)).length;
      const items=[
        ['Parents renseignés',String(parents.length),'family',parents.length?'users-round':'user-round','Parents'],
        ['Citations',String(citations),'sources','book-open','Citations'],
        ['Documents associés',String(documents),'media','image','Documents'],
      ];
      return `<section class="pf-suivi"><header><h2>État de la recherche</h2>${V4.ecriture?'<button type="button" class="jg-link" data-pf-source="new">Ajouter une preuve</button>':''}</header><div class="pf-suivi-items">${items.map(([t,n,tab,ic,court])=>`<button type="button" data-person-tab="${tab}" aria-label="${esc(n+' '+t.toLowerCase())}">${I(ic)}<span class="pf-suivi-copy"><b>${esc(n)}</b><small class="pf-suivi-label">${esc(court)}</small></span>${I('chevron-right')}</button>`).join('')}</div>${parents.length<2?`<p class="pf-suivi-manque">${I('shield-check')} ${parents.length===1?'Un seul parent est renseigné.':'Aucun parent n’est renseigné.'} ${V4.ecriture?'La filiation peut être complétée dans Famille.':''}</p>`:''}</section>`;
    }
    function identity(p){return card('Identité','user-round','<dl class="pf-fields">'+label('Prénom(s)',p.first)+label('Nom principal / d’usage',p.last)+label('Nom de naissance (si différent)',p.birthName)+label('Variantes renseignées',p.alias)+label('Autres noms (GEDCOM)',Array.isArray(p.variants)?p.variants.join(' · '):p.variants)+label('Statut',p.entourage?'Entourage':'Famille')+label('Sexe',p.sex==='Non renseigné'?'':p.sex)+label('Statut de vie',p.life==='Non renseigné'?'':p.life)+label('Âge au décès',deathAge(p))+label('Situation familiale',situations[situation(p)])+label('Profession',p.occupation)+label('Domicile',p.residence)+label('Génération',p.generation)+label('N° Sosa',p.sosa)+'</dl>',editButton('Modifier','pencil','data-pf-edit'));}
    function biography(p){return card('Résumé biographique','notebook-pen','<div class="pf-bio">'+(p.bio?'<p>'+esc(p.bio).replace(/\n/g,'<br>')+'</p>':'<p class="pf-unknown">Aucun résumé renseigné.</p>')+(V4.ecriture?'<button type="button" class="pf-source-link" data-person-tab="notes">'+I('file-text')+' Ouvrir les notes de recherche</button>':'')+'</div>'+(V4.ecriture?V4entourage.relevesAnterieurs(p.id):''),editButton('Modifier','pencil','data-pf-edit'));}
    function header(id,p,tab){
      const tabs=[['profile','Informations','layout-dashboard','Infos'],['family','Famille','users-round','Famille'],['timeline','Chronologie','calendar-days','Chrono'],['media','Documents','folder','Docs'],['entourage','Entourage','users-round','Proches']];
      return '<div class="pf-header"><div class="pf-heading">'+(V4.ecriture?'<button type="button" class="pf-photo-button" data-pf-photo aria-label="Ajouter ou modifier la photo">'+avatar(p,'large')+'<span class="pf-photo-edit">'+I('camera')+'</span></button>':avatar(p,'large'))+'<div class="pf-heading-copy"><h1>'+esc(full(p))+'</h1><p>'+esc([lifeSpan(p),p.occupation].filter(Boolean).join(' · ')||'Dates de vie non renseignées')+'</p><div class="pf-head-status"><span class="pf-categorie '+(p.entourage?'pf-categorie-ent':'')+'">'+(p.entourage?'Entourage':'Famille')+'</span><span class="pf-identite-cert">Identité : '+status(p.certainty)+'</span>'+(p.life!=='Non renseigné'?'<span class="pf-life-state">'+esc(p.life)+'</span>':'')+'</div></div></div><div class="pf-head-actions">'+button('Dans l’arbre','network','data-pf-tree'+(p.entourage?' disabled title="Cette personne appartient à l’entourage"':''))+editButton('Événement','plus','data-pf-event="new"')+editButton('Modifier','pencil','data-pf-edit',true)+'</div></div><nav class="pf-tabs" role="tablist" aria-label="Fiche individuelle">'+tabs.filter(([k])=>(V4.ecriture||!['notes','entourage'].includes(k))).map(([k,label,ic,court])=>'<button role="tab" type="button" data-person-tab="'+k+'" aria-label="'+label+'" aria-selected="'+(tab===k)+'" tabindex="'+(tab===k?0:-1)+'">'+I(ic)+'<span class="pf-tab-full" aria-hidden="true">'+label+'</span><span class="pf-tab-short" aria-hidden="true">'+court+'</span></button>').join('')+'</nav>'+(V4.ecriture?'<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-pf-photo-input hidden>':'');
    }
    function render(id,tab){
      const p=P(id);if(!p)return '';
      let html='';
      if(tab==='profile')html=vitals(p)+suiviFiche(id,p)+'<div class="pf-overview"><div class="pf-stack">'+identity(p)+chronology(p,true)+biography(p)+'</div><div class="pf-stack">'+family(id)+sourceList(p,true)+'</div></div>';
      else if(tab==='family')html='<div class="pf-family-page">'+family(id,true)+'</div>';
      else if(tab==='timeline')html=chronology(p);
      else if(tab==='sources')html=sourceList(p);
      else if(tab==='entourage'&&V4.ecriture)html=V4entourage.page({personne:V4.ids[id]});
      return '<div class="pf-screen">'+header(id,p,tab)+(feedback?'<div class="pf-feedback" role="status">'+esc(feedback)+'</div>':'')+html+'</div>';
    }
    function lignePersonne({p,id}){
      const naissance=getEvent(p,'Naissance'),deces=getEvent(p,'Décès');
      const dates=[date(naissance?.date)&&'° '+date(naissance.date),date(deces?.date)&&'† '+date(deces.date)].filter(Boolean).join(' · ');
      const resume=[dates||'Dates non renseignées',naissance?.place||deces?.place].filter(Boolean).join(' · ');
      return `<tr><td data-label="Nom et prénom"><button class="pf-person-cell" type="button" data-person="${id}">${avatar(p,'small')}<span><b>${esc(full(p))}</b><small class="pf-categorie ${p.entourage?'pf-categorie-ent':''}">${p.entourage?'Entourage':'Famille'}</small><small class="pf-liste-profession">${esc(p.alias||p.occupation||'')}</small><small class="pf-liste-resume">${esc(resume)}</small></span></button></td>
        <td data-label="Naissance"><span>${text(date(naissance?.date))}</span><small>${esc(naissance?.place||'')}</small></td>
        <td data-label="Décès"><span>${text(date(deces?.date))}</span><small>${esc(deces?.place||'')}</small></td>
        <td data-label="Famille">${p.entourage?'Hors arbre':`${relationList(id,'parent').length} parent(s) · ${relationList(id,'child').length} enfant(s)`}</td>
        <td data-label="Identité">${status(p.certainty)}</td>
        <td><span class="pf-ligne-actions">${editIcon('Changer la catégorie de '+full(p),'users-round',`data-pf-categorie-action="${id}"`)}${iconButton('Ouvrir '+full(p),'chevron-right','data-person="'+id+'"')}</span></td></tr>`;
    }

    function ligneEntourage({f,p}){
      const n=full(p),cert=({atteste:'Certain',probable:'Probable',a_verifier:'À vérifier'})[f.certitudeIdentite]||'À vérifier';
      return `<tr data-pf-entourage><td data-label="Nom et prénom"><button class="pf-person-cell" type="button" data-ent-ouvrir="${f.id}">${avatar(p,'small')}<span><b>${esc(n)}</b><small class="pf-categorie pf-categorie-ent">Entourage</small><small class="pf-liste-profession">${esc(f.metier||'')}</small><small class="pf-liste-resume">${esc([f.naissance,f.deces].filter(Boolean).join(' · ')||'Dates non renseignées')}</small></span></button></td>
        <td data-label="Naissance">${text(date(f.naissance))}<small>${esc(f.lieuNaissance||'')}</small></td>
        <td data-label="Décès">${text(date(f.deces))}<small>${esc(f.lieuDeces||'')}</small></td>
        <td data-label="Famille">${f.liens.length} lien(s) de recherche</td>
        <td data-label="Identité">${status(cert)}</td><td>${iconButton('Ouvrir '+n,'chevron-right','data-ent-ouvrir="'+f.id+'"')}</td></tr>`;
    }
    /** La liste des personnes recherche d'abord l'identité, pas les noms cités
     * dans les notes d'une autre personne. Les préfixes aident pendant la saisie. */
    const motsIdentite=valeurs=>valeurs.flat(Infinity).filter(v=>v!==null&&v!==undefined).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').match(/[a-z0-9]+/g)||[];
    function pertinenceIdentite(identite,contexte,requete){
      if(!requete.length)return 1;
      const mots=motsIdentite(identite);
      if(requete.every(q=>mots.includes(q)))return 10000;
      if(requete.every(q=>mots.some(m=>m.startsWith(q))))return 100+requete.filter(q=>mots.includes(q)).length;
      const complets=[...mots,...motsIdentite(contexte)];
      return requete.every(q=>complets.some(m=>m.startsWith(q)))?1:0;
    }
    function list(query=''){
      const proches=V4.ecriture?(V4.entourage??[]).filter(f=>!f.archive&&!f.integration?.personne):[];
      const requete=motsIdentite([query]);
      const familles=state.people.map((p,id)=>{
        const suivi=V4.ecriture?(V4.entourage??[]).filter(f=>!f.archive&&f.integration?.personne===V4.ids[id]):[];
        return {p,id,score:pertinenceIdentite([p.first,p.last,p.birthName,p.alias,p.variants,suivi.map(f=>[f.prenom,f.nom,f.nomNaissance,f.alias])],[p.occupation,p.residence,p.events.map(e=>[e.date,e.place]),suivi.map(f=>[f.domiciles,f.metier])],requete)};
      });
      const candidats=familles.filter(({p})=>categorie==='all'||categorie===(p.entourage?'entourage':'famille'))
        .concat(categorie==='famille'?[]:proches.map(f=>({f,p:{first:f.prenom,last:f.nom,sex:({M:'Homme',F:'Femme'})[f.sexe],events:[{type:'Naissance',date:f.naissance}]},score:pertinenceIdentite([f.prenom,f.nom,f.nomNaissance,f.alias],[f.metier,f.naissance,f.deces,f.lieuNaissance,f.lieuDeces,f.domiciles],requete)})));
      // Une correspondance exacte ne doit pas être noyée parmi les homonymes
      // partiels et les champs secondaires. Les recherches sans nom exact les gardent.
      const meilleur=candidats.reduce((maximum,r)=>Math.max(maximum,r.score),0);
      const rows=candidats.filter(r=>r.score>0&&r.score===meilleur);
      rows.sort((a,b)=>sort==='date'?cle(getEvent(a.p,'Naissance')?.date).localeCompare(cle(getEvent(b.p,'Naissance')?.date)):a.p.last.localeCompare(b.p.last,'fr')||a.p.first.localeCompare(b.p.first,'fr'));
      const filtre=V4.ecriture?`<label class="pf-sort"><span>Afficher</span><select data-pf-categorie aria-label="Catégorie de personnes">${[['all','Toutes'],['famille','Famille (arbre)'],['entourage','Entourage (hors arbre)']].map(([k,v])=>`<option value="${k}" ${k===categorie?'selected':''}>${v}</option>`).join('')}</select></label>`:'';
      const actions=V4.ecriture?'<div class="pf-ajouts">'+editButton('Ajouter à l’arbre','user-plus','data-pf-new',true)+editButton('Ajouter à l’entourage','users-round','data-pf-new="entourage"')+'</div>':'';
      return '<div class="pf-list-heading"><div><h1>Personnes</h1><p>'+state.people.filter(p=>!p.entourage).length+' dans l’arbre'+(V4.ecriture?' · '+(proches.length+state.people.filter(p=>p.entourage).length)+' hors arbre':'')+'</p></div>'+actions+'</div><section class="pf-card pf-people"><div class="pf-list-toolbar"><label class="mx-search">'+I('search')+'<input type="search" name="q" autocomplete="off" enterkeyhint="search" data-search data-recherche="personnes" placeholder="Nom, prénom, lieu…" aria-label="Rechercher une personne" value="'+esc(query)+'"></label>'+filtre+'<label class="pf-sort"><span>Trier par</span><select data-pf-sort aria-label="Trier les personnes"><option value="name" '+(sort==='name'?'selected':'')+'>Nom</option><option value="date" '+(sort==='date'?'selected':'')+'>Naissance</option></select></label></div><div data-resultats><div class="pf-table-scroll"><table class="pf-table"><thead><tr><th>Nom et prénom</th><th>Naissance</th><th>Décès</th><th>Liens</th><th>Identité</th><th></th></tr></thead><tbody>'+rows.map(r=>r.f?ligneEntourage(r):lignePersonne(r)).join('')+'</tbody></table>'+(rows.length?'':'<div class="pf-empty">Aucune personne trouvée.</div>')+'</div><div class="pf-list-count">'+rows.length+' résultat'+(rows.length===1?'':'s')+'</div></div></section>';
    }
    const input=(name,label,value='',placeholder='',required=false)=>'<label>'+esc(label)+'<input name="'+esc(name)+'" value="'+esc(value||'')+'" placeholder="'+esc(placeholder)+'" '+(required?'required':'')+'></label>';
    const select=(name,label,opts,value)=>'<label>'+esc(label)+'<select name="'+name+'">'+opts.map(o=>{const [k,v]=Array.isArray(o)?o:[o,o];return '<option value="'+esc(k)+'" '+(String(k)===String(value)?'selected':'')+'>'+esc(v)+'</option>';}).join('')+'</select></label>';
    const area=(name,label,value='')=>'<label class="pf-span">'+esc(label)+'<textarea name="'+name+'" rows="4">'+esc(value)+'</textarea></label>';
    function form(){
      if(!modal)return '';
      let p=P(getCurrent()),title='',fields='',del='';
      const kind=modal.kind;
      if(kind==='edit'||kind==='new'){
        if(kind==='new')p={...empty(),entourage:modal.categorie==='entourage'};
        title=kind==='new'?'Nouvelle personne':'Modifier la fiche';
        fields=input('first','Prénom(s)',p.first)+input('last','Nom principal / d’usage',p.last)+input('birthName','Nom de naissance (si différent)',p.birthName)+input('alias','Variantes orthographiques / alias',p.alias)+select('sex','Sexe',['Non renseigné','Homme','Femme','Autre'],p.sex)+select('life','Statut de vie',['Non renseigné','Vivant(e)','Décédé(e)'],p.life)+select('certainty','Fiabilité',certs,p.certainty)+select('situation','Situation familiale',Object.entries(situations),situation(p))+input('occupation','Profession',p.occupation)+input('residence','Domicile',p.residence)+input('generation','Génération',p.generation,'Ex. +2')+input('sosa','Numéro Sosa',p.sosa)+area('bio','Résumé biographique',p.bio);
        const verrou=kind==='edit'&&!p.entourage&&(p.lieFamille||V4.ids[getCurrent()]===V4.centreId);
        const categorie=select('categorie','Statut',[['famille','Famille'],['entourage','Entourage']],p.entourage?'entourage':'famille');
        fields=(verrou?categorie.replace('<select','<select disabled')+'<p class="pf-span pf-unknown">Cette personne a des liens familiaux dans l’arbre ou est la personne de référence. Ces liens doivent être conservés.</p>':categorie)+fields;
        for(const [type,prefix] of [['Naissance','birth'],['Décès','death']]){const e=getEvent(p,type);fields+='<div class="pf-form-section pf-span">'+type+'</div>'+input(prefix+'Date','Date',e?.date,'AAAA-MM-JJ, année ou date estimée')+input(prefix+'Place','Lieu',e?.place,'Commune, département, pays');}
      }
      if(kind==='event'){
        const e=p.events.find(x=>x.id===modal.id)||{type:modal.type||'Naissance',date:'',place:'',certainty:'À vérifier',source:'',details:''};
        title=modal.id==='new'?'Ajouter un événement':'Modifier un événement';
        fields=(modal.id==='new'?select('type','Type',eventTypes,e.type):'<label>Type<input value="'+esc(e.type)+'" readonly><input type="hidden" name="type" value="'+esc(e.type)+'"></label>')+input('date','Date',e.date,'AAAA-MM-JJ, année ou vers 1800')+input('place','Lieu',e.place,'Commune, département, pays')+select('certainty','Fiabilité',certs,e.certainty)+select('source','Source associée',[['','Aucune source'],...new Map([...(V4.catalogueSources??[]).map(s=>[s.id,s.title]),...p.sources.filter(s=>(s.ref||s.id).startsWith('@')).map(s=>[s.ref||s.id,s.title])]).entries()],e.source)+area('details','Informations complémentaires',e.details);
        if(modal.id!=='new')del=button('Retirer cet événement','trash-2','data-pf-delete="event"','danger');
      }
      if(kind==='source'){
        const s=p.sources.find(x=>x.id===modal.id)||{};
        title=modal.id==='new'?'Ajouter une source':'Source et citation';
        const creation=modal.id==='new';
        if(creation)fields=select('sourceRef','Source du catalogue',[['','Créer une nouvelle source'],...(V4.catalogueSources??[]).map(c=>[c.id,c.title])],'');
        fields+='<div class="pf-source-metadonnees pf-span" data-pf-source-meta><div class="pf-form-section pf-span">Source / registre</div>'+input('title','Titre de la source',s.title,'Ex. Registre paroissial',true)+select('type','Type',['Acte','Registre paroissial','État civil','Recensement','Répertoire','Document militaire','Livre','Site web','Autre'],s.type||'Acte')+input('date','Date / période',s.date)+input('repository','Dépôt / organisme',s.repository)+input('url','Lien vers le document',s.url,'https://…')+area('notes','Notes de la source (communes au registre)',s.notes)+area('transcriptionSource','Transcription commune de la source',s.transcriptionSource??'')+'</div><div class="pf-form-section pf-span">Citation propre à cette fiche</div>'+input('reference','Cote, vue, page, numéro',s.reference)+area('noteCitation','Notes de cette citation',s.noteCitation)+area('transcriptionCitation','Transcription de cette citation',s.transcriptionCitation??'');
        if(s.contexte)fields+='<p class="pf-span">Citation : '+esc(s.contexte)+' · '+esc(s.certainty||'')+'</p>';
        if(s.partages>1&&V4.ecriture)fields+='<label class="pf-span"><span>Cette source est utilisée '+s.partages+' fois. Sa cote et les notes de citation sont indépendantes.</span><span><input type="checkbox" name="modifierSourcePartagee" value="oui"> Autoriser la modification des métadonnées communes</span></label>';
        if(s.url&&/^https?:\/\//i.test(s.url))fields+='<a class="pf-source-url pf-span" target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">Consulter la source originale</a>';
        if(modal.id!=='new'&&s.modifiable!==false&&V4.ecriture)del=button('Retirer cette citation','trash-2','data-pf-delete="source"','danger');
        if(!V4.ecriture||s.modifiable===false) {
          fields='<dl class="pf-fields pf-span">'+label('Titre',s.title)+label('Type',s.type)+label('Citation',s.contexte)+label('Date',s.date)+label('Dépôt',s.repository)+label('Cote / vue',s.reference)+label('Fiabilité',s.certainty)+label('Notes du registre',s.notes)+label('Notes de cette citation',s.noteCitation)+label('Transcription',s.transcription)+'</dl>'+(s.url&&/^https?:\/\//i.test(s.url)?'<a class="pf-span" target="_blank" rel="noopener noreferrer" href="'+esc(s.url)+'">Consulter la source originale</a>':'');
          return V4ui.fenetre({titre:title,large:true,fermer:'data-pf-cancel',corps:'<div class="pf-form-body">'+fields+'</div>',actions:button('Fermer','x','data-pf-cancel')});
        }
      }
      if(kind==='link'){
        const id=getCurrent(),existing=modal.index!==undefined?state.links[modal.index]:null,other=existing?(existing.a===id?existing.b:existing.a):'';
        title=existing?'Modifier un lien familial':'Ajouter un lien familial';
        if(existing){fields='<div class="pf-span pf-form-person">'+avatar(P(other),'small')+'<b>'+esc(full(P(other)))+'</b></div>'+select('certainty','Fiabilité',certs,existing.certainty)+(existing.type==='partner'?input('relDate','Date de l’union',existing.date)+input('relPlace','Lieu de l’union',existing.place):'')+area('relNotes','Référence et commentaire',existing.notes||'');del=button('Retirer ce lien','trash-2','data-pf-delete="link"','danger');}
        else{fields=select('relation','Relation',[['parent','Parent de cette personne'],['partner','Conjoint / conjointe'],['child','Enfant de cette personne'],['sibling','Frère ou sœur']],modal.type||'parent')+select('target','Personne existante',[['','Sélectionner ou créer ci-dessous'],...state.people.map((q,i)=>[i,full(q)]).filter(([i])=>i!==id&&!P(i).entourage)],'')+select('certainty','Fiabilité',certs,'À vérifier')+'<div class="pf-span pf-source-metadonnees" data-pf-union-fields '+(modal.type==='partner'?'':'hidden')+'>'+input('relDate','Date de l’union')+input('relPlace','Lieu de l’union')+'</div>'+area('relNotes','Référence et commentaire')+'<div class="pf-span pf-source-metadonnees" data-pf-newperson><div class="pf-form-section pf-span">Ou créer une personne</div>'+input('first','Prénom(s)')+input('last','Nom principal / d’usage')+select('sex','Sexe',['Non renseigné','Homme','Femme','Autre'],'Non renseigné')+'</div>';}
      }
      if(kind==='edit')del=button('Supprimer la personne','trash-2','data-pf-supprimer','danger');
      return V4ui.fenetre({titre:title,large:true,fermer:'data-pf-cancel',formulaire:'data-pf-form="'+kind+'"',corps:'<div class="pf-form-body">'+fields+'</div>',actions:del+button('Annuler','x','data-pf-cancel')+button('Enregistrer','check','type="submit"',true)});
    }
    function open(kind,opts={}){if(!V4.ecriture&&!(kind==='source'&&opts.id!=='new'))return;modal={kind,personRef:V4.ids[getCurrent()]??null,...opts};feedback='';redraw();/* V4ui place le focus dès l'ouverture, sans voler le focus d'un champ déjà choisi. */}
    function bloquerRelecture(){if(!modal||occupe)return false;modal.perime=true;const el=app.querySelector('[data-pf-form]');if(!el)return false;const msg=el.querySelector('.pf-erreur')??el.insertBefore(Object.assign(document.createElement('p'),{className:'pf-erreur',role:'alert'}),el.querySelector('footer'));msg.textContent='L’arbre a été relu. Pour éviter de modifier une autre fiche ou citation, fermez puis rouvrez ce formulaire.';el.querySelectorAll('button[type=submit],[data-pf-delete],[data-pf-supprimer]').forEach(x=>x.disabled=true);return true;}
    /** Écrit sur le serveur, relit, puis ferme ; en cas de refus le formulaire reste rempli. */
    async function enregistrer(travail,{form=null,message='Modifications enregistrées.',apres=null}={}){
      if(occupe)return;occupe=true;form?.setAttribute('aria-busy','true');
      const {resultat,erreur,avertissement}=await V4api.faire(travail);
      occupe=false;updateNames();
      if(erreur){
        if(form?.isConnected){form.removeAttribute('aria-busy');let zone=form.querySelector('.pf-erreur');if(!zone){zone=document.createElement('p');zone.className='pf-erreur';zone.setAttribute('role','alert');form.querySelector('footer').before(zone);}zone.textContent=erreur;}
        else{feedback=erreur;redraw();}
        return;
      }
      modal=null;feedback=avertissement||message;
      if(avertissement){redraw();return;}
      if(apres){apres(resultat);return;}
      redraw();
    }
    app.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.pfCategorieAction!==undefined&&V4.ecriture){
        const i=Number(d.pfCategorieAction),p=P(i),ref=V4.ids[i];if(!p)return;
        if(!p.entourage&&p.lieFamille){alert('Cette personne possède des liens familiaux. Elle doit rester dans l’arbre.');return;}
        if(!p.entourage&&ref===V4.centreId){alert('Choisissez d’abord une autre personne de référence de l’arbre.');return;}
        const cat=p.entourage?'famille':'entourage';
        if(confirm(`${full(p)} : ${p.entourage?'remettre dans l’arbre familial':'classer dans l’entourage (hors arbre)'} ? La fiche, ses sources, ses médias, ses événements et ses notes restent intacts.`))enregistrer(()=>V4api.categorie(ref,cat),{message:'Catégorie modifiée.',apres:()=>onOpen(V4.ids.indexOf(ref))});
        return;
      }
      if(d.pfEdit!==undefined){open('edit');return}
      if(d.pfNew!==undefined){open('new',{categorie:d.pfNew==='entourage'?'entourage':'famille'});return}
      if(d.pfEvent!==undefined){open('event',{id:d.pfEvent,type:d.type});return}
      if(d.pfSource!==undefined){open('source',{id:d.pfSource});return}
      if(d.pfLink!==undefined&&!P(getCurrent())?.entourage){open('link',{type:d.pfLink});return}
      if(d.pfLinkEdit!==undefined){open('link',{index:Number(d.pfLinkEdit)});return}
      if(d.pfCancel!==undefined){modal=null;redraw();return}
      if(d.pfSupprimer!==undefined&&!modal?.perime){
        const i=getCurrent();
        if(confirm(`Supprimer ${full(P(i))} de l’arbre ? Une sauvegarde est faite juste avant.`))enregistrer(()=>V4api.supprimerPersonne(i),{form:b.closest('form'),message:'',apres:()=>window.V4aller('persons')});
        return;
      }
      if(d.pfPhoto!==undefined&&V4.ecriture){app.querySelector('[data-pf-photo-input]')?.click();return}
      if(d.pfTree!==undefined&&!P(getCurrent())?.entourage){onTree?.(getCurrent());return}
      if(d.pfDelete!==undefined&&modal&&!modal.perime){
        const id=getCurrent(),m=modal,quoi=d.pfDelete;
        const travail=quoi==='event'?()=>V4api.retirerEvenement(m.id):quoi==='source'?()=>V4api.retirerSource(id,m.id):()=>V4api.lienRetirer(state.links[m.index]);
        enregistrer(travail,{form:b.closest('form'),message:'Élément retiré de la fiche.'});
      }
    });
    app.addEventListener('submit',e=>{
      const el=e.target.closest('[data-pf-form]');if(!el||!modal)return;e.preventDefault();if(modal.perime||modal.personRef!==null&&V4.ids[getCurrent()]!==modal.personRef){bloquerRelecture();return;}const f=new FormData(el),v=k=>String(f.get(k)||'').trim();const id=getCurrent(),m=modal,kind=m.kind,saisie=Object.fromEntries([...f.keys()].map(k=>[k,v(k)]));
      if(kind==='new'&&!v('first')&&!v('last')) {
        el.elements.first.setCustomValidity('Indiquez au moins un prénom ou un nom (ex. Inconnu).');
        el.elements.first.reportValidity();
        for(const c of [el.elements.first,el.elements.last])c.addEventListener('input',()=>el.elements.first.setCustomValidity(''),{once:true});
        return;
      }
      if(kind==='new')enregistrer(()=>V4api.fiche(null,saisie),{form:el,apres:neuf=>onOpen(V4.ids.indexOf(neuf))});
      if(kind==='edit')enregistrer(()=>V4api.fiche(id,saisie),{form:el});
      if(kind==='event')enregistrer(()=>V4api.evenement(id,m.id,saisie),{form:el});
      if(kind==='source'){
        const url=v('url');if(url&&!/^https?:\/\//i.test(url)){const field=el.elements.url;field.setCustomValidity('Indiquez une adresse http:// ou https://');field.reportValidity();field.addEventListener('input',()=>field.setCustomValidity(''),{once:true});return;}
        enregistrer(()=>V4api.source(id,m.id,saisie),{form:el});
      }
      if(kind==='link'){
        if(m.index!==undefined){const l=state.links[m.index];enregistrer(()=>V4api.lienModifier(l,{certainty:v('certainty'),date:l.type==='partner'?v('relDate'):l.date,place:l.type==='partner'?v('relPlace'):l.place,notes:v('relNotes')}),{form:el});return;}
        const autre=v('target')!==''?Number(v('target')):null;
        if(autre===null&&(!v('first')&&!v('last'))){el.elements.first.setCustomValidity('Choisissez une personne existante ou renseignez au moins un prénom ou un nom.');el.elements.first.reportValidity();el.elements.first.addEventListener('input',()=>el.elements.first.setCustomValidity(''),{once:true});el.elements.target.addEventListener('change',()=>el.elements.first.setCustomValidity(''),{once:true});return;}
        enregistrer(()=>V4api.lienAjouter(id,{relation:v('relation'),autre,neuf:{first:v('first'),last:v('last'),sex:v('sex')},certainty:v('certainty'),date:v('relDate'),place:v('relPlace'),notes:v('relNotes')}),{form:el});
      }
    });
    app.addEventListener('keydown',e=>{const b=e.target.closest('[role=tab][data-person-tab]');if(!b||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const tabs=[...b.parentElement.querySelectorAll('[role=tab]')],i=tabs.indexOf(b),j=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;const k=tabs[j].dataset.personTab;tabs[j].click();app.querySelector(`[role=tab][data-person-tab="${CSS.escape(k)}"]`)?.focus();});
    app.addEventListener('change',e=>{
      if(e.target.name==='relation'){const zone=app.querySelector('[data-pf-union-fields]');if(zone){zone.hidden=e.target.value!=='partner';zone.querySelectorAll('input').forEach(x=>x.disabled=zone.hidden);}return;}
      if(e.target.name==='target'){const zone=app.querySelector('[data-pf-newperson]');if(zone){zone.hidden=e.target.value!=='';zone.querySelectorAll('input,select').forEach(x=>x.disabled=zone.hidden);}return;}
      if(e.target.name==='sourceRef'){const zone=app.querySelector('[data-pf-source-meta]');if(zone){zone.hidden=Boolean(e.target.value);zone.querySelectorAll('input,select,textarea').forEach(x=>x.disabled=Boolean(e.target.value));}return;}
      if(e.target.hasAttribute('data-pf-categorie')){categorie=e.target.value;redraw();return;}
      if(e.target.hasAttribute('data-pf-sort')){sort=e.target.value;redraw();return;}
      if(e.target.hasAttribute('data-pf-photo-input')){const f=e.target.files?.[0],id=getCurrent();if(!f||!P(id))return;feedback='Envoi de la photo…';redraw();enregistrer(()=>V4api.photo(id,f),{message:'Photo ajoutée.'});}
    });
    function reset(){modal=null;feedback='';}
    return {render,list,form,reset,people:state.people,get:P,names,full,relationList,add:(categorie='famille')=>open('new',{categorie}),action:kind=>kind==='union'?open('link',{type:'partner'}):open(kind,{id:'new'}),source:id=>open('source',{id}),refresh:updateNames,bloquerRelecture};
  }
  return {create};
})();
