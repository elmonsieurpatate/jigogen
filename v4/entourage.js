window.V4entourage=(()=>{
  const {esc,I,bouton}=V4ui;
  const types={cohabitant:'Cohabitant',employeur:'Employeur',domestique:'Domestique',voisin:'Voisin',temoin:'Témoin',parrain:'Parrain',marraine:'Marraine',parent:'Parent',enfant:'Enfant',conjoint:'Conjoint',frere_soeur:'Frère ou sœur',autre:'Autre lien'};
  const situations={'':'Non renseignée',celibataire:'Célibataire',marie:'Marié(e)',veuf:'Veuf / veuve',divorce:'Divorcé(e)',separe:'Séparé(e)',autre:'Autre'};
  const cert={atteste:'Attesté',probable:'Probable',a_verifier:'À vérifier'};
  const certIdentite={atteste:'Certain',probable:'Probable',a_verifier:'À vérifier'};
  const famille=new Set(['parent','enfant','conjoint','frere_soeur']);
  let modal=null,rendre=()=>{},occupe=false,positionModal=null;
  const liste=()=>V4.entourage??[];
  const fiche=id=>liste().find(f=>Number(f.id)===Number(id));
  // Les noms dans les observations anciennes restent tels qu'ils ont été relevés.
  const nom=f=>[f?.prenom,f?.nom].filter(Boolean).join(' ')||'Personne non nommée';
  const personne=id=>{const p=V4.personnes[V4.ids.indexOf(id)];return p?[p.first,p.last].filter(Boolean).join(' '):'';};
  const dossier=id=>V4.suivi.find(d=>Number(d.id)===Number(id)&&d.genre==='dossier');
  const source=id=>id?V4.catalogueSources?.find(s=>s.id===id):null;
  const media=id=>id?V4.fichiers?.find(f=>f.obje===id&&f.folder!=='trash'):null;
  const actif=f=>!f.archive;
  const cibleRef=l=>l.personne||fiche(l.proche)?.integration?.personne||null;
  const ctxLiens=(f,ctx)=>f.liens.filter(l=>ctx.dossier?Number(l.dossier)===Number(ctx.dossier):ctx.personne?cibleRef(l)===ctx.personne||f.integration?.personne===ctx.personne:true);
  const correspond=(f,ctx)=>ctx.tout||ctxLiens(f,ctx).length>0||ctx.personne&&f.integration?.personne===ctx.personne;
  const attrCtx=ctx=>`data-ent-personne="${esc(ctx.personne??'')}" data-ent-dossier="${esc(ctx.dossier??'')}"`;
  const choix=(opts,val)=>opts.map(([id,n])=>`<option value="${esc(id)}" ${String(id)===String(val??'')?'selected':''}>${esc(n)}</option>`).join('');
  const dateChamp=(n,t,v='')=>JigoUI.label("", `${t}${JigoUI.input(`name="${n}" data-ent-date maxlength="100" value="${esc(v)}" placeholder="Ex. 06/01/1838 ou vers 1838"`)}<small class="ent-date-aide">Date exacte, année, « vers 1838 », « entre 1838 et 1840 », ou vide si inconnue.</small>`);
  const champ=(n,t,v='',max=200)=>JigoUI.label("", `${t}${JigoUI.input(`name="${n}" maxlength="${max}" value="${esc(v)}"`)}`);
  const select=(n,t,opts,val)=>JigoUI.label("", `${t}${JigoUI.select(`name="${n}"`, String(choix(opts,val)))}`);
  const area=(n,t,v='',max=5000)=>JigoUI.label("", `${t}${JigoUI.textarea(`name="${n}" maxlength="${max}" rows="3"`, String(esc(v)))}`);
  const personnes=()=>V4.ids.map(id=>[id,personne(id)]).sort((a,b)=>a[1].localeCompare(b[1],'fr'));
  const dossiers=()=>V4.suivi.filter(d=>d.genre==='dossier'&&d.statut!=='ignore').map(d=>[d.id,d.titre]);
  function resume(f,ctx){
    const l=ctxLiens(f,ctx),details=[f.metier,l.map(x=>[phrase(f,x),x.date,x.lieu].filter(Boolean).join(' · ')).filter(Boolean).join(' / ')].filter(Boolean).join(' · ');
    return JigoUI.button(`type="button" class="ent-row" data-ent-ouvrir="${f.id}" data-ent-filtrable="${esc([nom(f),details,f.domiciles,f.notes].join(' '))}"`, `${I('user-round')}<span><b>${esc(nom(f))}</b><small>${esc(details||(f.integration?.personne?'Fiche individuelle':'Entourage · hors arbre'))}</small></span>${f.archive?'<span class="jg-status">Archivée</span>':''}${I('chevron-right')}`);
  }
  /** Une observation unique est consultable depuis chaque extrémité. */
  function relationsPour(id){
    const rs=[];for(const f of liste().filter(actif))for(const [index,l] of f.liens.entries()){
      const sujet=f.integration?.personne||null,cible=cibleRef(l);
      if(sujet===id&&(cible||l.proche)&&cible!==id||cible===id&&sujet!==id)rs.push({f,l,index,autre:sujet===id?cible:sujet,proche:sujet===id?fiche(l.proche):f});
    }return rs;
  }
  function carteRelation({f,l,index,autre,proche}){
    const cibleConnue=autre&&V4.ids.includes(autre);
    const titre=cibleConnue?nomLie(personne(autre),`data-person="${V4.ids.indexOf(autre)}"`,true):proche?nomLie(nom(proche),`data-ent-ouvrir="${proche.id}"`,true):esc(dossier(l.dossier)?.titre||'Observation');
    return `<article class="ent-observation"><div>${titre}<p>${phrase(f,l,true)}</p><small>${esc([l.date,l.lieu,cert[l.certitude]].filter(Boolean).join(' · '))}</small></div>${l.notes?`<p>${esc(l.notes)}</p>`:''}${pieces(l)}<div class="ent-actions">${bouton('Modifier le lien','pencil',`data-ent-editer-ref="${f.id}" data-ent-index="${index}"`)}${bouton('Retirer le lien','trash-2',`data-ent-retirer-ref="${f.id}" data-ent-index="${index}"`)}</div></article>`;
  }
  function cartesRelations(id){
    const rs=relationsPour(id);
    return rs.length?`<div class="ent-relations-directes">${rs.map(carteRelation).join('')}</div>`:'';
  }
  function relationsFamille(id,type){
    return relationsPour(id).filter(({f,l})=>{
      const inverse=f.integration?.personne!==id;
      const t=l.type==='parent'?(inverse?'parent':'child'):l.type==='enfant'?(inverse?'child':'parent'):l.type==='conjoint'?'partner':l.type==='frere_soeur'?'sibling':'';
      return t===type;
    });
  }
  const cartesFamille=rs=>rs.map(carteRelation).join('');
  function observationsDossier(id){
    const observations=liste().filter(f=>actif(f)&&f.integration?.personne===id).flatMap(f=>f.liens.map((l,index)=>({f,l,index})).filter(({l})=>!cibleRef(l)&&!l.proche));
    return observations.length?`<details class="ent-details"><summary>Autres observations (${observations.length})</summary>${observations.map(carteRelation).join('')}</details>`:'';
  }
  function page(ctx){
    const tous=liste().filter(f=>(ctx.tout||actif(f))&&correspond(f,ctx));
    const dossiersVisibles=ctx.personne?tous.filter(f=>!f.integration?.personne&&!relationsPour(ctx.personne).some(r=>r.proche?.id===f.id)):tous;
    const nb=ctx.personne?new Set(relationsPour(ctx.personne).map(r=>r.autre||'recherche-'+r.proche?.id)).size:tous.length;
    return JigoUI.card("section", `class="jg-panel ent-panel" data-ent-contexte="${esc(ctx.personne?'personne:'+ctx.personne:ctx.dossier?'dossier:'+ctx.dossier:'tous')}"`, `
      <header class="jg-panel-title"><h2>${I('users-round')} Entourage <small>${nb}</small></h2>${ctx.personne?bouton('Lier une personne','link-2',`data-ent-lier-personne="${esc(ctx.personne)}"`,true):''}${bouton('Ajouter une personne','plus',`data-ent-ajouter ${attrCtx(ctx)}`,!ctx.personne)}</header>
      <p class="ent-hint">Les relations sont visibles dans les deux fiches, indépendamment de l’arbre familial.</p>
      ${ctx.personne?cartesRelations(ctx.personne)+observationsDossier(ctx.personne):''}
      ${dossiersVisibles.length>4?JigoUI.label("class=\"jg-input ent-search\"", `${I('search')}${JigoUI.input("type=\"search\" data-ent-filtre placeholder=\"Filtrer les dossiers…\" aria-label=\"Filtrer les dossiers de recherche\"")}`):''}
      ${ctx.personne?vueEnsemble(ctx.personne,tous):''}
      <div class="ent-rows">${dossiersVisibles.map(f=>resume(f,ctx)).join('')||(!nb?'<p class="jg-empty">Aucune personne liée. Vous pouvez ajouter une relation.</p>':'')}</div>
    `);
  }
  function medias(id){
    const liens=relationsPour(id),preuves=liens.filter(({l})=>l.source||l.media);
    const nombre=new Set(liens.map(r=>r.autre||'recherche-'+r.proche?.id)).size;
    return `<section class="ent-medias">${JigoUI.button("type=\"button\" class=\"ent-row\" data-person-tab=\"entourage\"", `${I('folder')}<span><b>Entourage / Proches</b><small>${nombre} personne${nombre===1?'':'s'} · ${preuves.length} lien${preuves.length===1?'':'s'} documenté${preuves.length===1?'':'s'}</small></span>${I('chevron-right')}`)}</section>`;
  }

  const pArbre=id=>V4.personnes[V4.ids.indexOf(id)];
  const pRattache=f=>pArbre(f?.integration?.personne);
  function nomLie(n,attribut,html){
    return html&&attribut?JigoUI.button(`class="ent-nom" type="button" ${attribut}`, String(esc(n))):html?esc(n):n;
  }
  function cible(l,html){
    if(l.personne)return nomLie(personne(l.personne)||l.nomPersonne||'Personne de l’arbre',V4.ids.includes(l.personne)?`data-person="${V4.ids.indexOf(l.personne)}"`:'',html);
    if(l.proche){const p=fiche(l.proche);return nomLie(nom(p),p?`data-ent-ouvrir="${esc(p.id)}"`:'',html);}
    if(l.nomPersonne)return nomLie(l.nomPersonne+' (ancienne référence)','',html);
    return '';
  }
  /** Le sujet est toujours le profil portant le lien, y compris les liens inverses. */
  function phrase(f,l,html=false){
    const a=nomLie(nom(f),`data-ent-ouvrir="${esc(f.id)}"`,html),b=cible(l,html),sur=l.certitude==='atteste',sexe=pRattache(f)?.sex||({M:'Homme',F:'Femme',U:'Autre'})[f.sexe];
    if(!b){const texte=l.dossier?' : recherche liée au dossier « '+(dossier(l.dossier)?.titre||'Ancien dossier')+' » ('+(types[l.type]||'lien')+')':' : ancien lien sans destinataire (à vérifier)';return a+(html?esc(texte):texte);}
    const est=sur?' est ':' serait ',role=sexe==='Homme'?'le frère':sexe==='Femme'?'la sœur':'frère ou sœur';
    const parent=sexe==='Homme'?'le père':sexe==='Femme'?'la mère':'un parent';
    const enfant=sexe==='Homme'?'le fils':sexe==='Femme'?'la fille':'l’enfant';
    const conjoint=sexe==='Homme'?'le conjoint':sexe==='Femme'?'la conjointe':'en couple';
    const action={
      cohabitant:sur?' vit dans le même foyer que ':' vivrait dans le même foyer que ',
      employeur:sur?' emploie ':' emploierait ',
      domestique:est+'domestique chez ',
      voisin:est+'voisin(e) de ',
      temoin:est+'témoin pour ',
      parrain:est+'le parrain de ',
      marraine:est+'la marraine de ',
      parent:est+parent+' de ',
      enfant:est+enfant+' de ',
      conjoint:est+conjoint+(conjoint==='en couple'?' avec ':' de '),
      frere_soeur:est+role+' de ',
      autre:sur?' a un lien avec ':' aurait un lien avec '
    }[l.type]||' a un lien avec ';
    const liaison=/ de $/.test(action)&&/^[aeiouyàâäéèêëîïôöùûü]/i.test(cible(l,false))?action.replace(/ de $/,' d’'):action;
    return a+(html?esc(liaison):liaison)+b;
  }
  function preuveBouton(label,titre,ic,attr){return JigoUI.button(`type="button" class="jg-button ent-preuve" ${attr} title="${esc(titre)}" aria-label="${esc(label+' : '+titre)}"`, `${I(ic)}<span>${esc(label)}</span>`);}
  function listePieces(l){
    const s=source(l.source),m=media(l.media),items=[];
    if(s)items.push({cle:'source:'+s.id,html:preuveBouton('Acte / source',s.title,'book-open',`data-ent-source="${esc(s.id)}"${m?` data-ent-scan="${esc(m.id)}"`:''} `)});
    else if(l.titreSource)items.push({cle:'ancienS:'+l.titreSource,html:`<small>Source : ${esc(l.titreSource)} (ancienne référence)</small>`});
    if(m)items.push({cle:'media:'+m.id,html:preuveBouton('Voir le scan',m.name,'file-text',`data-ent-media="${esc(m.id)}"`)});
    else if(l.titreMedia)items.push({cle:'ancienM:'+l.titreMedia,html:`<small>Document : ${esc(l.titreMedia)} (ancienne référence)</small>`});
    return items;
  }
  const fusionPreuves=(...listes)=>[...new Map(listes.flat().map(x=>[x.cle,x])).values()];
  const afficherPreuves=items=>items?.length?`<div class="ent-pieces">${items.map(x=>x.html).join('')}</div>`:'';
  const pieces=l=>afficherPreuves(listePieces(l));

  // Un vrai dialogue natif au-dessus de la page : ne redessine ni ne change
  // la navigation, conserve les details ouverts, le focus et le défilement.
  let consultation=null;
  const lienSecurise=v=>typeof v==='string'&&/^https?:\/\//i.test(v)?v:'';
  const fichierSecurise=v=>{try{const u=new URL(v,location.href);return u.protocol==='https:'||u.protocol==='http:'?u.href:'';}catch{return '';}};
  function lirePreuve(kind,id,scan,declencheur){
    const precedent=consultation;
    if(!precedent){
      const d=document.createElement('dialog');d.className='ent-consultation';d.setAttribute('aria-label','Consulter la preuve');
      const scroll={x:scrollX,y:scrollY},focus=declencheur;
      V4nav.memoriserDefilement();
      consultation={d,scroll,focus,retour:null};
      d.addEventListener('close',()=>{d.remove();if(consultation?.d===d)consultation=null;
        requestAnimationFrame(()=>{if(focus?.isConnected)focus.focus({preventScroll:true});scrollTo(scroll.x,scroll.y);});});
      d.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.hasAttribute('data-ent-preuve-fermer'))d.close();
        else if(b.hasAttribute('data-ent-preuve-retour')&&consultation?.retour){const r=consultation.retour;consultation.retour=null;lirePreuve(...r);}
        else if(b.dataset.entVoirScan){consultation.retour=['source',consultation.id,b.dataset.entVoirScan,null];lirePreuve('media',b.dataset.entVoirScan,null,null);}
      });
      document.body.append(d);
    }
    const {d}=consultation;consultation.id=id;
    let titre,corps,actions='';
    const section=(nom,texte)=>`<section><h3>${nom}</h3><p>${esc(texte||'Non renseigné.')}</p></section>`;
    if(kind==='source'){
      const s=source(id);titre=s?.title||'Source indisponible';
      corps=s?section('Source du catalogue',[s.type,s.date,s.repository].filter(Boolean).join(' · '))+
        ((lienSecurise(s.url)||String(s.notes??'').split('\n').map(l=>lienSecurise(l.trim())).find(Boolean))?`<a class="ent-original" href="${esc(lienSecurise(s.url)||String(s.notes??'').split('\n').map(l=>lienSecurise(l.trim())).find(Boolean))}" target="_blank" rel="noopener noreferrer">Consulter l’original en ligne</a>`:'')+
        section('Notes',s.notes)+section('Transcription',s.transcription):'<p>La source n’est plus disponible.</p>';
      const scans=(V4.fichiers??[]).filter(f=>f.obje&&f.folder!=='trash'&&(f.id===scan||s?.mediaIds?.includes(f.obje)));
      actions=scans.map((f,i)=>preuveBouton(scans.length===1?'Voir le scan':'Voir le scan '+(i+1),f.name,'file-text',`data-ent-voir-scan="${esc(f.id)}"`)).join('');
    }else{
      const f=V4.fichiers?.find(x=>x.id===id&&x.folder!=='trash');titre=f?.name||'Document indisponible';
      const documents=f?(f.pieces?.length?f.pieces:[{name:f.name,src:f.src,lien:f.lien,format:f.format,manquant:f.manquant}]):[];
      corps=documents.map(p=>{
        const src=p.src&&!p.manquant?fichierSecurise(p.src):'',lien=lienSecurise(p.lien),n=p.name||titre;
        return `<section><h3>${esc(n)}</h3>${src&&/^(png|jpe?g|gif|webp)$/i.test(p.format||'')?`<a href="${esc(src)}" target="_blank" rel="noopener noreferrer"><img src="${esc(src)}" alt="${esc(n)}"></a>`:''}${src?`<a class="ent-original" href="${esc(src)}" target="_blank" rel="noopener noreferrer">Ouvrir le fichier original</a>`:lien?`<a class="ent-original" href="${esc(lien)}" target="_blank" rel="noopener noreferrer">Consulter l’original en ligne</a>`:'<p>Fichier original non disponible.</p>'}</section>`;
      }).join('')||'<p>Document non disponible.</p>';
      if(consultation.retour)actions=bouton('Retour à la source','arrow-left','data-ent-preuve-retour');
    }
    d.setAttribute('aria-label',titre);
    d.innerHTML=`<div class="ent-consultation-cadre"><header><h2>${esc(titre)}</h2>${JigoUI.button("type=\"button\" class=\"jg-iconbtn\" aria-label=\"Fermer\" data-ent-preuve-fermer", "×")}</header><div class="ent-consultation-corps">${corps}</div><footer>${actions}${bouton('Fermer','x','data-ent-preuve-fermer')}</footer></div>`;
    // Le SVG des icônes est facultatif ici, le nom accessible reste permanent.
    if(!d.open)d.showModal();
    d.querySelector('header button')?.focus({preventScroll:true});
  }
  addEventListener('v4-session-invalide',()=>{if(consultation){consultation.d.close();consultation=null;}});


  // Les fiches s'ouvrent au-dessus du contenu d'arrière-plan ; un redraw ne
  // doit ni fermer les accordéons ni faire remonter l'utilisateur. Clé par
  // personne/dossier, aussi valable lorsqu'il revient d'une autre fiche.
  const etatsEntourage=new Map();
  function cleDetails(d,i){
    for(const c of ['ent-ensemble','ent-frise','ent-frise-interne','ent-carte'])if(d.classList.contains(c))return c;
    return 'detail:'+i+':'+(d.querySelector(':scope > summary')?.textContent??'').trim();
  }
  function avantRendu(){
    const panel=document.querySelector('.ent-panel[data-ent-contexte]');
    if(!panel)return null;
    const cle=panel.dataset.entContexte,etat=[...panel.querySelectorAll('details')].map((d,i)=>[cleDetails(d,i),d.open]);
    etatsEntourage.set(cle,new Map(etat));
    return {cle,y:scrollY};
  }
  function apresRendu(avant){
    const panel=document.querySelector('.ent-panel[data-ent-contexte]');
    if(!panel)return;
    const cle=panel.dataset.entContexte,etat=etatsEntourage.get(cle);
    if(etat)for(const [i,d] of [...panel.querySelectorAll('details')].entries())d.open=Boolean(etat.get(cleDetails(d,i)));
    if(avant?.cle===cle)requestAnimationFrame(()=>scrollTo(0,avant.y));
  }
  addEventListener('v4-session-invalide',()=>etatsEntourage.clear());
  /** Créer/joindre une pièce sans quitter (ni reconstruire) le formulaire en cours.
   * Une source enregistrée est conservée au catalogue même si le lien est annulé. */
  let creationPreuve=null;
  function ouvrirCreationPreuve(outer,declencheur){
    if(creationPreuve||!outer?.isConnected)return;
    const d=document.createElement('dialog');d.className='ent-consultation ent-creation-preuve';d.setAttribute('aria-label','Créer une source ou joindre un scan');
    creationPreuve=d;let busy=false,termine=false;
    const champSource=declencheur.dataset.entCreerPreuve||'source';
    const cibleSource=outer.elements[champSource];if(!cibleSource){creationPreuve=null;return;}
    const choixActuel=cibleSource.value;
    d.innerHTML=JigoUI.form("class=\"ent-consultation-cadre\" data-ent-preuve-form", `
      <header><h2>Source ou scan</h2>${JigoUI.button("type=\"button\" class=\"jg-iconbtn\" aria-label=\"Fermer\" data-ent-preuve-annuler", "×")}</header>
      <div class="ent-consultation-corps">
        <p class="ent-hint">La pièce créée reste au catalogue. Elle sera sélectionnée dans votre lien en cours, sans créer de personne ni de filiation.</p>
        ${select('source','À quelle source joindre le scan ?',[['','Créer une nouvelle source'],...(V4.catalogueSources??[]).map(s=>[s.id,s.title])],choixActuel)}
        <div data-ent-source-neuve class="ent-grid">
          ${JigoUI.label("", `Titre de la source ${JigoUI.input("name=\"titre\" maxlength=\"250\" required placeholder=\"Ex. Recensement 1861\"")}`)}
          ${champ('depot','Dépôt ou archives','',250)}
          ${champ('date','Date ou période','',100)}
          ${champ('cote','Cote / vue / numéro','',250)}
          ${JigoUI.label("", `Lien original (facultatif)${JigoUI.input("type=\"url\" name=\"lien\" maxlength=\"1500\" placeholder=\"https://…\"")}`)}
        </div>
        <details class="ent-details" data-ent-source-precisions><summary>Notes et transcription (facultatif)</summary>
          ${area('note','Notes de la source','',4000)}${area('transcription','Transcription','',20000)}
        </details>
        ${JigoUI.label("class=\"ent-upload\"", `Joindre une image / PDF (10 Mo maximum)
          ${JigoUI.input("type=\"file\" name=\"scan\" accept=\".jpg,.jpeg,.png,.webp,.gif,.pdf,image/jpeg,image/png,image/webp,image/gif,application/pdf\"")}
        `)}
        <p class="ent-hint" data-ent-scan-info></p><p class="pf-erreur" data-ent-preuve-erreur role="alert" hidden></p>
      </div>
      <footer>${bouton('Annuler','x','data-ent-preuve-annuler')}${bouton('Enregistrer la preuve','check','type="submit"',true)}</footer>`);
    const form=d.querySelector('form'),zone=d.querySelector('[data-ent-preuve-erreur]');
    const configurer=()=>{
      const existe=Boolean(form.elements.source.value);
      for(const groupe of d.querySelectorAll('[data-ent-source-neuve],[data-ent-source-precisions]')){groupe.hidden=existe;groupe.querySelectorAll('input,textarea').forEach(e=>e.disabled=existe);}
      form.elements.scan.required=existe;
      d.querySelector('[data-ent-scan-info]').textContent=existe?'Le fichier sera ajouté à cette source existante.':'Vous pouvez créer la source sans scan ou joindre les deux à la fois.';
    };
    form.elements.source.addEventListener('change',configurer);configurer();
    const fermer=()=>{if(!busy)d.close();};
    d.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
    d.addEventListener('click',e=>{if(e.target.closest('[data-ent-preuve-annuler]'))fermer();});
    d.addEventListener('close',()=>{d.remove();if(creationPreuve===d)creationPreuve=null;if(declencheur.isConnected)declencheur.focus({preventScroll:true});});
    form.addEventListener('submit',async e=>{
      e.preventDefault();if(busy||termine)return;
      const fd=new FormData(form),f=fd.get('scan'),fichier=f?.name?f:null;
      const val=k=>String(fd.get(k)||'').trim();
      busy=true;zone.hidden=true;
      const envoi=form.querySelector('button[type=submit]');envoi.disabled=true;
      try{
        const r=await V4api.preuveEntourage({source:val('source'),titre:val('titre'),depot:val('depot'),date:val('date'),cote:val('cote'),lien:val('lien'),note:val('note'),transcription:val('transcription'),fichier});
        if(r.erreur||r.avertissement){termine=r.statut==='a_verifier'||Boolean(r.avertissement);zone.hidden=false;zone.textContent=r.erreur||r.avertissement;return;}
        const preuve=r.resultat,s=source(preuve?.source),m=media(preuve?.media);
        if(!s||preuve?.media&&!m||!outer.isConnected){termine=true;zone.hidden=false;zone.textContent='La preuve a été enregistrée. Rouvrez ce formulaire pour la sélectionner dans le catalogue.';return;}
        // Actualiser seulement les listes : aucun autre champ ni détail du brouillon ne change.
        for(const n of ['source','sourceNaissance','sourceDeces']){
          const choixSource=outer.elements[n];if(!choixSource)continue;
          choixSource.innerHTML=choix([['','Aucune'],...(V4.catalogueSources??[]).map(x=>[x.id,x.title])],n===champSource?s.id:choixSource.value);
        }
        const choixMedia=outer.elements.media;
        if(choixMedia){const mediaChoisi=champSource==='source'&&m?m.obje:choixMedia.value;choixMedia.innerHTML=choix([['','Aucun'],...(V4.fichiers??[]).filter(x=>x.obje&&x.folder!=='trash').map(x=>[x.obje,x.name])],mediaChoisi);}
        const msg=outer.querySelector('[data-ent-preuve-selection="'+champSource+'"]');if(msg){msg.hidden=false;msg.textContent='Sélectionné : '+s.title+(m?' · '+m.name:'')+'. Enregistrez '+(champSource==='source'?'le lien':'la fiche')+' pour terminer.';}
        busy=false;d.close();
      }catch(e){zone.hidden=false;zone.textContent=e.message;}
      finally{busy=false;envoi.disabled=termine;}
    });
    document.body.append(d);d.showModal();form.elements.source.focus({preventScroll:true});
  }
  addEventListener('v4-session-invalide',()=>{if(creationPreuve?.open)creationPreuve.close();});
  /** Les dates restent celles des actes ou des observations. Un intervalle ou
   * une année seule est un repère, pas un jour fictif. */
  function repere(valeur){
    const t=String(valeur??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const mois=['jan','fev','mar','avr','mai','jun','jul','aou','sep','oct','nov','dec'];
    const noms={janvier:1,fevrier:2,feb:2,mars:3,avril:4,apr:4,mai:5,may:5,juin:6,juillet:7,aout:8,aug:8,septembre:9,octobre:10,novembre:11,decembre:12};
    const an=Number(t.match(/\b(\d{3,4})\b/)?.[1]??0);
    if(!an)return {an:0,cle:0};
    let d=0,m=0,exact=false,r;
    if((r=/^(\d{3,4})-(\d{1,2})-(\d{1,2})$/.exec(t))){m=+r[2];d=+r[3];}
    else if((r=/^(\d{1,2})[/.](\d{1,2})[/.](\d{3,4})$/.exec(t))){m=+r[2];d=+r[1];}
    else if((r=/^(\d{1,2}|1er)\s+([a-z]+)\s+(\d{3,4})$/.exec(t))){m=noms[r[2]]??mois.indexOf(r[2])+1;d=r[1]==='1er'?1:+r[1];}
    const jours=[31,an%4===0&&(an%100!==0||an%400===0)?29:28,31,30,31,30,31,31,30,31,30,31];
    exact=m>=1&&m<=12&&d>=1&&d<=jours[m-1];
    return {an,cle:exact?m*100+d:0};
  }

  function preuvesEvenement(p,e){
    const refs=new Set(e.sourceCitations??[]);
    const citations=(p.sources??[]).filter(s=>refs.has(s.id)||s.id===e.sourceCitation||s.id===e.source||s.ref===e.source);
    const sources=new Map(citations.map(s=>[s.ref||s.id,s]));
    if(e.source&&!sources.has(e.source)){const s=source(e.source);if(s)sources.set(s.id,s);}
    return [...sources.values()].map(s=>{
      const ref=s.ref||s.id,label=[s.title,s.reference].filter(Boolean).join(' · ');
      return {cle:'source:'+ref,html:source(ref)?preuveBouton('Acte / source',label,'book-open',`data-ent-source="${esc(ref)}"`):
        /^https?:\/\//i.test(s.url??'')?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(label)}">Acte / source</a>`:`<small>${esc(label)}</small>`};
    });
  }
  // Correspondance stricte : même jour normalisé, ou même année isolée
  // (l'année seule ne contredit pas une date plus détaillée).
  const memeDate=(a,b)=>{
    if(!a||!b)return false;
    const x=repere(a),y=repere(b);
    if(!x.an||x.an!==y.an)return false;
    if(x.cle&&y.cle)return x.cle===y.cle;
    return String(a).trim()===String(b).trim()||/^\d{3,4}$/.test(String(a).trim())||/^\d{3,4}$/.test(String(b).trim());
  };
  const naissanceDeces=f=>[['Naissance',f.naissance],['Décès',f.deces]];
  function friseCommune(id,contacts,links){

    const rows=[], vus=new Map(), centre=V4.ids.indexOf(id);
    const p0=V4.personnes[centre];if(!p0)return '';
    const ajouter=(r,cle)=>{if(vus.has(cle))return vus.get(cle);const row={...r,...repere(r.date)};vus.set(cle,row);rows.push(row);return row;};
    const ev=(p,e,titre,genre,lien='')=>{
      const c=e.certainty||'Référence indiquée';
      return ajouter({date:e.date,titre,lieu:e.place,statut:[c,lien].filter(Boolean).join(' · '),genre,
        hypothese:/hypothèse|probable|à vérifier/i.test(c+' '+lien),notes:e.details,preuves:preuvesEvenement(p,e)},'event:'+e.id);
    };
    (p0.events??[]).forEach(e=>ev(p0,e,personne(id)+' · '+e.type,'vie'));
    // Seulement la famille immédiate ; pas de déduction de parenté ou de date.
    for(const l of V4.liens??[]){
      let indice,role,typesRetenus;
      if(l.type==='parent'&&l.b===centre){indice=l.a;role='Parent';typesRetenus=['Décès'];}
      else if(l.type==='parent'&&l.a===centre){indice=l.b;role='Enfant';typesRetenus=['Naissance','Décès'];}
      else if(l.type==='partner'&&(l.a===centre||l.b===centre)){indice=l.a===centre?l.b:l.a;role='Conjoint / conjointe';typesRetenus=['Décès'];}
      else continue;
      const p=V4.personnes[indice];if(!p||indice===centre)continue;
      if(role==='Parent')role=p.sex==='Homme'?'Père':p.sex==='Femme'?'Mère':role;
      if(role==='Enfant')role=p.sex==='Homme'?'Fils':p.sex==='Femme'?'Fille':role;
      for(const e of p.events??[])if(typesRetenus.includes(e.type))ev(p,e,e.type+' · '+role+' : '+personne(V4.ids[indice]),'famille',l.certainty?'Lien : '+l.certainty:'');
    }
    const fusionNotes=(a,b)=>[...new Set([a,b].filter(Boolean))].join('\n\n');
    const fusionnes=new Set();
    for(const f of contacts){
      const liens=f.liens.filter(l=>l.personne===id&&famille.has(l.type));
      if(!liens.length)continue;
      const p=pRattache(f);
      for(const [titre,date] of naissanceDeces(f)){
        const events=(p?.events??[]).filter(e=>e.type===titre&&e.date);
        for(const e of events){
          // L'acte de l'arbre reste la référence ; le lien de recherche garde sa propre fiabilité.
          const similaires=liens.filter(l=>memeDate(l.date,e.date)&&(repere(l.date).cle&&repere(e.date).cle||String(l.date).trim()===String(e.date).trim()));
          const l=similaires[0]??liens[0];
          const row=ev(p,e,titre+' de '+nom(f),'famille');
          row.titre=titre+' de '+nom(f);
          row.titreHtml=esc(titre+' de ')+nomLie(nom(f),`data-ent-ouvrir="${esc(f.id)}"`,true);
          row.relationHtml=(similaires.length?similaires:[l]).map(x=>phrase(f,x,true)).join(' ; ');
          row.statut=[row.statut,'Lien : '+[...new Set((similaires.length?similaires:[l]).map(x=>cert[x.certitude]||'À vérifier'))].join(' / ')].filter(Boolean).join(' · ');
          row.hypothese=row.hypothese||(similaires.length?similaires:[l]).some(x=>x.certitude!=='atteste');
          for(const lien of similaires){fusionnes.add(lien);row.notes=fusionNotes(row.notes,lien.notes);row.preuves=fusionPreuves(row.preuves,listePieces(lien));}
        }
        // Un écart réel de date reste visible, jamais écrasé par l'arbre.
        if(date&&!events.some(e=>memeDate(e.date,date))){const k=titre==='Naissance'?'Naissance':'Deces',c=f['certitude'+k]||'a_verifier';
          ajouter({date,titre:titre+' de '+nom(f),titreHtml:esc(titre+' de ')+nomLie(nom(f),`data-ent-ouvrir="${esc(f.id)}"`,true),genre:'famille',lieu:f['lieu'+k],
            statut:events.length?'Date de la fiche de recherche différente de l’arbre · à contrôler':'Fiche de recherche · '+(cert[c]||'À vérifier').toLowerCase(),hypothese:events.length>0||c!=='atteste',preuves:listePieces({source:f['source'+k],titreSource:f['titreSource'+k]})},'profil:'+f.id+':'+titre);}

      }
    }
    const observation=(f,l)=>{
      if(fusionnes.has(l))return;
      ajouter({date:l.date,titre:phrase(f,l),titreHtml:phrase(f,l,true),lieu:l.lieu,statut:cert[l.certitude]||'À vérifier',genre:famille.has(l.type)?'famille':'social',hypothese:l.certitude!=='atteste',notes:l.notes,preuves:listePieces(l)},'observation:'+f.id+':'+f.liens.indexOf(l));
    };
    for(const {f,l} of relationsPour(id))observation(f,l);
    const interne=links.map(({f,l})=>({date:l.date,...repere(l.date),titre:phrase(f,l),titreHtml:phrase(f,l,true),lieu:l.lieu,statut:cert[l.certitude]||'À vérifier',genre:famille.has(l.type)?'famille':'social',hypothese:l.certitude!=='atteste',notes:l.notes,preuves:listePieces(l)}));
    for(const f of contacts)if(f.situation&&situations[f.situation])interne.push({date:'',an:0,cle:0,titre:'Situation familiale · '+nom(f),genre:'social',statut:'Fiche de recherche · période inconnue',notes:situations[f.situation],hypothese:true});
    return rendreFrise(rows,'ent-frise', 'Chronologie commune · autour de '+personne(id),
      'Les événements de cette personne, de sa famille immédiate et ses liens directs. Les dates approximatives restent des repères, sans ordre supposé.')+
      (interne.length?rendreFrise(interne,'ent-frise-interne','Liens entre les proches','Ces relations concernent les personnes de l’entourage entre elles. Elles ne prouvent pas la présence ou une relation de la personne étudiée à ces dates.'):'');
  }
  function rendreFrise(rows,classe,titre,hint){
    const afficher=r=>`<li class="ent-frise-row ent-${r.genre}${/^\d{3,4}$/.test(String(r.date??'').trim())?' ent-annee-seule':''}${r.hypothese?' ent-hypothese':''}"><div class="ent-frise-date">${esc(r.date||'Non daté')}</div><div class="ent-frise-evenement"><b>${r.titreHtml||esc(r.titre)}</b>${r.relationHtml?`<small class="ent-direction">${r.relationHtml}</small>`:''}<small>${esc([({vie:'Vie',famille:'Famille',social:'Entourage'})[r.genre],r.lieu,r.statut].filter(Boolean).join(' · '))}</small>${r.notes?`<details class="ent-frise-note"><summary>Observation</summary><p>${esc(r.notes)}</p></details>`:''}${afficherPreuves(r.preuves)}</div></li>`;
    const groupes=new Map();
    for(const r of rows.filter(r=>r.an).sort((a,b)=>a.an-b.an)){
      if(!groupes.has(r.an))groupes.set(r.an,[]);groupes.get(r.an).push(r);
    }
    const bloc=(an,rs)=>{const jours=rs.filter(r=>r.cle).sort((a,b)=>a.cle-b.cle),approx=rs.filter(r=>!r.cle);
      return `<section class="ent-frise-annee"><h4>${an}</h4>${jours.length?`<ol>${jours.map(afficher).join('')}</ol>`:''}${approx.length?`<p class="ent-frise-approx">Périodes et dates approximatives</p><ol>${approx.map(afficher).join('')}</ol>`:''}</section>`;};
    // Par année entière : éviter de couper arbitrairement un groupe de dates.
    const blocs=[...groupes].flatMap(([an,rs])=>{
      const tri=rs.filter(r=>r.cle).sort((a,b)=>a.cle-b.cle).concat(rs.filter(r=>!r.cle));
      const pages=[];for(let i=0;i<tri.length;i+=20)pages.push({an,rs:tri.slice(i,i+20)});
      return pages;
    });
    const afficherBlocs=bs=>bs.map(({an,rs})=>bloc(an,rs)).join('');
    const nonDates=rows.filter(r=>!r.an),suite=blocs.slice(3);
    return `<details class="ent-details ${classe}"><summary>${I('calendar-days')} ${esc(titre)} <small>${rows.length} repère(s)</small></summary>
      <p class="ent-hint">${esc(hint)} Les hypothèses restent signalées.</p>
      ${afficherBlocs(blocs.slice(0,3))}${suite.length?`<details class="ent-details"><summary>Afficher la suite · ${suite.reduce((n,b)=>n+b.rs.length,0)} repères</summary>${afficherBlocs(suite)}</details>`:''}
      ${nonDates.length?`<details class="ent-details"><summary>Dates inconnues · ${nonDates.length}</summary><ol>${nonDates.map(afficher).join('')}</ol></details>`:''}
      ${rows.length?'':'<p class="ent-hint">Aucun repère chronologique disponible.</p>'}
    </details>`;
  }


  /** Vue locale centrée sur la personne étudiée ; aucune dépendance au moteur d'arbre. */
  function vueEnsemble(id,profils){
    const contacts=profils.filter(f=>f.liens.some(l=>cibleRef(l)===id&&f.integration?.personne!==id));
    const ids=new Set(contacts.map(f=>f.id));
    const links=contacts.flatMap(f=>f.liens.filter(l=>l.proche&&ids.has(l.proche)&&cibleRef(l)!==id).map(l=>({f,l,autre:fiche(l.proche)})));
    return `<details class="ent-details ent-ensemble"><summary>${I('git-merge')} Relations <small>Vue d’ensemble</small></summary>
      ${friseCommune(id,contacts,links)}
      <details class="ent-details ent-carte"><summary>${I('git-merge')} Carte des relations</summary><div class="ent-mini"><b class="ent-centre">${esc(personne(id))}</b><div class="ent-branches">${relationsPour(id).map(({f,l})=>`<div class="ent-branche ${famille.has(l.type)?'ent-famille':''}"><div class="ent-direction">${phrase(f,l,true)}<small>${esc([l.date,cert[l.certitude]].filter(Boolean).join(' · '))}</small></div></div>`).join('')}</div></div>
      <p class="ent-hint">Trait plein : lien de famille saisi. Pointillé : autre lien. Les hypothèses ne changent pas votre arbre.</p></details>
    </details>`;
  }
  function relations(f){
    const voisins=f.liens.map(l=>({l,sujet:f}));
    for(const autre of liste())for(const l of autre.liens)if(l.proche===f.id&&actif(autre))voisins.push({l,sujet:autre});
    if(!voisins.length)return '';
    return `<details class="ent-details"><summary>${I('git-merge')} Relations <small>Vue locale, distincte de l’arbre</small></summary>
      <div class="ent-mini"><b class="ent-centre">${esc(nom(f))}</b><div class="ent-branches">${voisins.map(({l,sujet})=>`<div class="ent-branche ${famille.has(l.type)?'ent-famille':''}"><div class="ent-direction">${phrase(sujet,l,true)}<small>${esc([l.date,cert[l.certitude]].filter(Boolean).join(' · '))}</small></div></div>`).join('')}</div></div>
      <p class="ent-hint">Trait plein : lien de famille saisi. Pointillé : autre lien. Aucune filiation n’est déduite.</p></details>`;
  }
  function chrono(f){
    const rows=[...f.liens.filter(l=>l.date).map(l=>({date:l.date,texte:phrase(f,l),html:phrase(f,l,true),c:cert[l.certitude],preuves:listePieces(l)}))];
    for(const l of f.liens){const p=pArbre(l.personne);if(p)for(const e of p.events??[])if(e.date&&!rows.some(r=>r.date===e.date&&r.texte===personne(l.personne)+' — '+e.type))rows.push({date:e.date,texte:personne(l.personne)+' — '+e.type,c:e.certainty||'Arbre',preuves:preuvesEvenement(p,e)});}
    for(const [titre,date] of naissanceDeces(f)){
      const p=pRattache(f),events=(p?.events??[]).filter(e=>e.type===titre&&e.date);
      for(const e of events)rows.push({date:e.date,texte:nom(f)+' — '+titre,c:e.certainty||'Arbre',preuves:preuvesEvenement(p,e)});
      if(date&&!events.some(e=>memeDate(e.date,date))){const k=titre==='Naissance'?'Naissance':'Deces';rows.push({date,texte:nom(f)+' — '+titre,c:events.length?'Date différente de l’arbre · à contrôler':'Fiche de recherche · '+(cert[f['certitude'+k]]||'À vérifier'),preuves:listePieces({source:f['source'+k],titreSource:f['titreSource'+k]})});}
    }
    rows.sort((a,b)=>repere(a.date).an-repere(b.date).an||repere(a.date).cle-repere(b.date).cle);
    return rows.length?`<details class="ent-details"><summary>${I('calendar-days')} Chronologie comparée</summary><ol class="ent-chrono">${rows.map(r=>`<li><b>${esc(r.date)}</b><span>${r.html||esc(r.texte)}<small>${esc(r.c)}</small>${afficherPreuves(r.preuves)}</span></li>`).join('')}</ol></details>`:'';
  }
  function lienForm(l={},rapide=false){
    return `<div class="ent-grid">
      ${select('type','Cette personne est…',Object.entries(types),l.type??'cohabitant')}
      ${dateChamp('date','Date ou période (facultatif)',l.date)}
    </div><p class="ent-hint ent-direction-apercu" data-ent-direction></p>
    ${rapide?'<details class="ent-details"><summary>Préciser le lien et ses preuves</summary>':''}
    <div class="ent-grid">
    ${select('personne','Par rapport à une personne de l’arbre',[['','Aucune'],...personnes()],l.personne)}
    ${select('proche','Ou par rapport à une autre personne hors arbre',[['','Aucune'],...liste().filter(f=>actif(f)&&f.id!==modal?.id).map(f=>[f.id,nom(f)])],l.proche)}
    ${select('dossier','Dossier de recherche',[['','Aucun'],...dossiers()],l.dossier)}
    ${select('certitude','Certitude',Object.entries(cert),l.certitude??'a_verifier')}
    ${champ('lieu','Lieu',l.lieu)}
    ${select('source','Source déjà enregistrée',[['','Aucune'],...(V4.catalogueSources??[]).map(s=>[s.id,s.title])],l.source)}
    ${select('media','Document déjà enregistré',[['','Aucun'],...(V4.fichiers??[]).filter(f=>f.obje&&f.folder!=='trash').map(f=>[f.obje,f.name])],l.media)}
    </div><div class="ent-actions ent-preuve-action">${bouton('Créer une source / joindre un scan','file-plus','data-ent-creer-preuve="source"')}</div><p class="ent-hint" role="status" data-ent-preuve-selection="source" hidden></p>${area('lien-notes','Observations sur le lien',l.notes)}${rapide?'</details>':''}`;
  }

  function profilForm(f={},creation=false,ouvert=false){
    const sexe=[['','Non renseigné'],['M','Homme'],['F','Femme'],['U','Autre']];
    const biographie=`<div class="ent-grid">
      ${champ('nomNaissance','Nom de naissance (facultatif)',f.nomNaissance,150)}
      ${champ('alias','Variantes / alias',f.alias,250)}
      ${select('sexe','Sexe',sexe,f.sexe)}
      ${select('vie','Statut de vie',[['','Non renseigné'],['vivant','Vivant(e)'],['decede','Décédé(e)']],f.vie)}
      ${champ('metier','Métier',f.metier)}
      ${select('situation','Situation familiale',Object.entries(situations),f.situation)}
      ${dateChamp('naissance','Naissance',f.naissance)}
      ${champ('lieuNaissance','Lieu de naissance',f.lieuNaissance,250)}
      ${select('certitudeNaissance','Fiabilité de la naissance',Object.entries(cert),f.certitudeNaissance??'a_verifier')}
      <div class="ent-fait-preuve">${select('sourceNaissance','Source de naissance',[['','Aucune'],...(V4.catalogueSources??[]).map(s=>[s.id,s.title])],f.sourceNaissance)}${bouton('Créer / joindre un scan','file-plus','data-ent-creer-preuve="sourceNaissance"')}<p class="ent-hint" role="status" data-ent-preuve-selection="sourceNaissance" hidden></p></div>
      ${dateChamp('deces','Décès',f.deces)}
      ${champ('lieuDeces','Lieu de décès',f.lieuDeces,250)}
      ${select('certitudeDeces','Fiabilité du décès',Object.entries(cert),f.certitudeDeces??'a_verifier')}
      <div class="ent-fait-preuve">${select('sourceDeces','Source de décès',[['','Aucune'],...(V4.catalogueSources??[]).map(s=>[s.id,s.title])],f.sourceDeces)}${bouton('Créer / joindre un scan','file-plus','data-ent-creer-preuve="sourceDeces"')}<p class="ent-hint" role="status" data-ent-preuve-selection="sourceDeces" hidden></p></div>
      </div>${area('domiciles','Domiciles et lieux occupés',f.domiciles,2000)}${area('notes','Notes de recherche',f.notes,10000)}`;
    const identite=`<div class="ent-grid" data-ent-identite>${champ('prenom','Prénom(s)',f.prenom,120)}${champ('nom','Nom',f.nom,150)}${select('certitudeIdentite','Certitude de l’identité',Object.entries(certIdentite),f.certitudeIdentite??'a_verifier')}</div>`;
    return identite+(creation?`<details class="ent-details" data-ent-bio ${ouvert?'open':''}><summary>Informations détaillées (facultatif)</summary>${biographie}</details>`:biographie);
  }
  function relevesAnterieurs(id){
    if(!id)return '';
    const releves=liste().filter(f=>f.integration?.personne===id&&(f.naissance||f.deces||f.domiciles||f.notes||f.situation||f.sourceNaissance||f.sourceDeces));
    return releves.length?`<details class="ent-details"><summary>Relevés antérieurs conservés</summary>${releves.map(f=>`<div class="ent-profil">${faitsProfil(f)}${[['Domiciles relevés',f.domiciles],['Situation relevée',situations[f.situation]],['Observations d’origine',f.notes]].filter(([,v])=>v).map(([k,v])=>`<div><small>${esc(k)}</small><p>${esc(v)}</p></div>`).join('')}</div>`).join('')}</details>`:'';
  }
  function faitsProfil(f){
    return [['Naissance','Naissance','naissance'],['Décès','Deces','deces']].map(([label,cle,date])=>{
      const v=[f[date],f['lieu'+cle]].filter(Boolean).join(' · ');
      if(!v&&!f['source'+cle]&&!f['titreSource'+cle])return '';
      return `<div><small>${label} · ${esc(cert[f['certitude'+cle]]||'À vérifier')}</small><p>${esc(v||'Date inconnue')}</p>${pieces({source:f['source'+cle],titreSource:f['titreSource'+cle]})}</div>`;
    }).join('');
  }
  const fermerBouton=()=>bouton('Fermer','x','data-ent-fermer');
  function fenetre(){
    if(!modal||!V4.ecriture)return '';
    const f=fiche(modal.id);
    if(modal.mode==='lier-personnes'){return V4ui.fenetre({titre:'Lier à '+esc(personne(modal.sujet)),fermer:'data-ent-fermer',formulaire:'data-ent-form',corps:`${JigoUI.label("", "Personnes à lier")}${V4choix.plusieurs([], 'destinataires')}<p class="ent-hint">Choisissez une ou plusieurs personnes. Le lien apparaîtra dans chacune des fiches.</p>${select('type','Nature du lien depuis '+esc(personne(modal.sujet)),Object.entries(types),modal.type||'cohabitant')}${select('certitude','Certitude',Object.entries(cert),'a_verifier')}${dateChamp('date','Date ou période (facultatif)')}${champ('lieu','Lieu')}<details class="ent-details"><summary>Sources, document et observations (facultatif)</summary>${select('source','Source',[['','Aucune'],...(V4.catalogueSources??[]).map(s=>[s.id,s.title])])}${select('media','Document',[['','Aucun'],...(V4.fichiers??[]).filter(f=>f.obje&&f.folder!=='trash').map(f=>[f.obje,f.name])])}${area('lien-notes','Observations sur le lien')}</details><p data-ent-erreur role="alert" class="pf-erreur" hidden></p>`,actions:fermerBouton()+bouton('Enregistrer','check','type="submit"',true)});}
    if(modal.mode==='ajout'){
      const c=modal.ctx,defaut={personne:c.personne,dossier:c.dossier},sansLien=!c.personne&&!c.dossier;
      return V4ui.fenetre({titre:sansLien?'Nouvelle personne d’entourage':'Ajouter à l’entourage',fermer:'data-ent-fermer',formulaire:'data-ent-form',corps:
      `<p class="ent-hint">Entourage : personne de recherche, distincte de l’arbre familial. Vous pouvez compléter tous ses renseignements maintenant ou plus tard.</p>${profilForm({},true,sansLien)}
      ${liste().some(actif)?`<details class="ent-details"><summary>Utiliser une fiche existante</summary>${select('existant','Personne déjà enregistrée',[['','Créer une nouvelle fiche'],...liste().filter(actif).map(p=>[p.id,nom(p)])],'')}</details>`:''}
      ${sansLien?`<details class="ent-details"><summary>Documenter un lien maintenant (facultatif)</summary>${lienForm(defaut,false)}</details>`:lienForm(defaut,true)}<p data-ent-erreur role="alert" class="pf-erreur" hidden></p>`,actions:fermerBouton()+bouton('Enregistrer','check','type="submit"',true)});
    }
    if(!f)return '';
    if(modal.mode==='modifier'||modal.mode==='lien'||modal.mode==='rattacher'||modal.mode==='integrer'){
      const titre=modal.mode==='modifier'?'Modifier la fiche':modal.mode==='lien'?'Documenter un lien':modal.mode==='integrer'?'Ajouter à l’arbre familial':'Rattacher à une fiche de l’arbre';
      let corps=modal.mode==='modifier'?profilForm(f):modal.mode==='lien'?lienForm(f.liens[modal.index]??{}):modal.mode==='integrer'?`<p class="ent-hint">Une fiche familiale distincte sera créée pour ${esc(nom(f))}. Les noms, métier, dates utilisables, lieux et fiabilité seront repris. Les anciens libellés de dates non interprétables resteront dans le dossier de recherche. Les liens, notes et documents de recherche resteront accessibles dans son onglet Entourage. Aucun parent, conjoint ou enfant ne sera ajouté automatiquement.</p><p class="ent-hint">Si cette personne est déjà dans votre arbre, choisissez plutôt « Rattacher à une fiche existante ».</p>`:`<p class="ent-hint">Choisissez une personne déjà présente dans votre arbre si vous avez établi son identité. Aucun lien familial, événement ou doublon ne sera créé. La fiche de recherche et ses preuves sont conservées. Retirer le rattachement ne supprime pas la personne de l’arbre.</p>${select('personne','Fiche existante',[['','Sans rattachement'],...personnes()],f.integration?.personne)}`;
      return V4ui.fenetre({titre,fermer:'data-ent-fermer',formulaire:'data-ent-form',corps:corps+'<p data-ent-erreur role="alert" class="pf-erreur" hidden></p>',actions:fermerBouton()+bouton(modal.mode==='integrer'?'Créer dans l’arbre':'Enregistrer','check','type="submit"',true)});
    }
    const liens=f.liens.map((l,i)=>`<article class="ent-observation"><div><b>${phrase(f,l,true)}</b><small>${esc([l.date,l.lieu,cert[l.certitude]].filter(Boolean).join(' · '))}</small></div>
      ${l.notes?`<p>${esc(l.notes)}</p>`:''}${pieces(l)}<div class="ent-actions">${bouton('Modifier','pencil',`data-ent-lien="${i}"`)}${bouton('Retirer','trash-2',`data-ent-retirer="${i}"`)}</div></article>`).join('');
    return V4ui.fenetre({titre:esc(nom(f)),fermer:'data-ent-fermer',corps:`<p class="ent-hint"><span class="ent-categorie">${f.integration?.personne?(pRattache(f)?.entourage?'Entourage · dossier de recherche':'Famille · dossier de recherche'):'Entourage · hors arbre'}</span> · Identité : ${esc(certIdentite[f.certitudeIdentite]||'À vérifier')}${f.archive?' · Archivée':''}</p>
      <div class="ent-profil">${faitsProfil(f)}${[['Nom de naissance',f.nomNaissance],['Variantes',f.alias],['Sexe',({M:'Homme',F:'Femme',U:'Autre'})[f.sexe]],['Statut de vie',({vivant:'Vivant(e)',decede:'Décédé(e)'})[f.vie]],['Métier',f.metier],['Situation familiale',f.situation?situations[f.situation]:''],['Domiciles',f.domiciles],['Notes',f.notes]].filter(([,v])=>v).map(([k,v])=>`<div><small>${k}</small><p>${esc(v)}</p></div>`).join('')||'<p>Aucune information biographique renseignée.</p>'}</div>
      ${f.integration?.personne?bouton('Ouvrir la fiche individuelle','user-round',`data-person="${V4.ids.indexOf(f.integration.personne)}"`):''}
      <div class="ent-actions">${bouton('Modifier la fiche','pencil','data-ent-modifier')}${bouton('Ajouter un lien','plus','data-ent-lien="new"',true)}</div>
      <h3>Liens et observations</h3>${liens||'<p class="ent-hint">Aucun lien actif. Documentez une observation.</p>'}${relations(f)}${chrono(f)}
      <details class="ent-details"><summary>Gérer cette fiche</summary><div class="ent-actions">${bouton(f.integration?.personne?'Modifier / retirer le rattachement':'Rattacher à une fiche existante','user-round','data-ent-rattacher') + (!f.archive&&!f.integration?.personne?bouton('Créer la fiche hors arbre','user-plus','data-ent-materialiser',true)+bouton('Créer la fiche dans l’arbre','user-plus','data-ent-integrer'):'')}${bouton(f.archive?'Restaurer':'Archiver','archive','data-ent-archiver')}</div></details><p data-ent-erreur role="alert" class="pf-erreur" hidden></p>`,
      actions:fermerBouton()});
  }
  function ouvrir(mode,id,extra={}){
    if(mode==='fiche'){const f=fiche(id),i=V4.ids.indexOf(f?.integration?.personne);if(i>=0){V4nav.memoriserDefilement();modal=null;positionModal=null;window.V4ouvrir(i,'profile');return;}}
    if(!modal){positionModal=scrollY;V4nav.memoriserDefilement();}modal={mode,id,...extra};rendre();majDirection(document.querySelector('[data-ent-form]'));}
  function fermerModal(){const y=positionModal;positionModal=null;modal=null;rendre();if(Number.isFinite(y))requestAnimationFrame(()=>{scrollTo(0,y);requestAnimationFrame(()=>scrollTo(0,y));});}
  function contexteBouton(b){return {personne:b.dataset.entPersonne||null,dossier:Number(b.dataset.entDossier)||null};}
  const lireLien=f=>({personne:f.get('personne')||null,proche:Number(f.get('proche'))||null,dossier:Number(f.get('dossier'))||null,type:f.get('type'),date:f.get('date')||'',lieu:f.get('lieu')||'',certitude:f.get('certitude'),source:f.get('source')||null,media:f.get('media')||null,notes:f.get('lien-notes')||''});


  const champsProfil=['prenom','nom','nomNaissance','alias','sexe','vie','naissance','lieuNaissance','deces','lieuDeces','metier','situation','domiciles','notes','certitudeIdentite','certitudeNaissance','certitudeDeces','sourceNaissance','sourceDeces'];
  function lireProfil(fd){return Object.fromEntries(champsProfil.filter(k=>fd.has(k)).map(k=>[k,k.startsWith('source')?fd.get(k)||null:fd.get(k)||'']));}
  function validerDates(form,ancien={}){
    const valider=V4api.dateEntourage;
    if(!valider)return true;
    for(const input of form.querySelectorAll('[data-ent-date]')){
      if(input.disabled||input.value===String(ancien[input.name]??''))continue;
      try{valider(input.value);}catch(e){const z=form.querySelector('[data-ent-erreur]');z.hidden=false;z.textContent=e.message;input.closest('details')?.setAttribute('open','');input.focus();return false;}
    }
    return true;
  }
  function majDirection(form){
    const cible=form?.querySelector('[data-ent-direction]');if(!cible)return;
    const fd=new FormData(form),f=fiche(Number(fd.get('existant')))||fiche(modal?.id)||{prenom:fd.get('prenom')||'Cette personne',nom:fd.get('nom')||''};
    const lien=lireLien(fd);
    cible.textContent=lien.personne||lien.proche||lien.dossier?phrase(f,lien):'Choisissez par rapport à qui vous documentez ce lien.';
  }
  async function sauver(op){
    if(occupe)return;occupe=true;
    const bouton=document.querySelector('[data-ent-form] button[type=submit]');if(bouton)bouton.disabled=true;
    try{
      const r=await V4api.entourage({...op,versionArbre:V4.versionArbre}),err=r.erreur??r.avertissement;
      if(err){const zone=document.querySelector('[data-ent-erreur]');if(zone){zone.hidden=false;zone.textContent=err;}return;}
      const element=r.resultat?.element,id=element?.id??op.id;
      if(op.action==='lier.personnes'||op.depuisFiche){fermerModal();return;}
      if((op.materialiser||op.action==='materialiser')&&element?.integration?.personne){modal=null;window.V4ouvrir(V4.ids.indexOf(element.integration.personne),'profile');return;}
      if(id)ouvrir('fiche',Number(id));else{modal=null;rendre();}
    }catch(e){const z=document.querySelector('[data-ent-erreur]');if(z){z.hidden=false;z.textContent=e.message;}}
    finally{occupe=false;if(bouton)bouton.disabled=false;}
  }
  return {page,medias,relationsFamille,cartesFamille,relevesAnterieurs,fenetre,avantRendu,apresRendu,ajouter:()=>ouvrir('ajout',null,{ctx:{tout:true}}),fermer(){modal=null;positionModal=null;},brancher(app,redessiner){
    rendre=redessiner;
    app.addEventListener('input',e=>{if(e.target.matches('[data-ent-filtre]'))for(const b of e.target.closest('.ent-panel').querySelectorAll('[data-ent-filtrable]'))b.hidden=!V4contient(b.dataset.entFiltrable,e.target.value);if(e.target.closest('[data-ent-form]'))majDirection(e.target.closest('[data-ent-form]'));});
    app.addEventListener('change',e=>{
      const form=e.target.closest('[data-ent-form]');if(!form)return;
      if(e.target.name==='existant'){
        const utilise=Boolean(e.target.value);
        for(const section of form.querySelectorAll('[data-ent-identite],[data-ent-bio]')){section.hidden=utilise;section.querySelectorAll('input,select,textarea').forEach(n=>n.disabled=utilise);}
      }
      if(e.target.name==='proche'&&e.target.value&&form.elements.personne)form.elements.personne.value='';
      else if(e.target.name==='personne'&&e.target.value&&form.elements.proche)form.elements.proche.value='';
      majDirection(form);
    });
    app.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||!V4.ecriture)return;
      const d=b.dataset,f=fiche(modal?.id);
      if(d.entSource!==undefined){lirePreuve('source',d.entSource,d.entScan,b);return;}
      else if(d.entMedia!==undefined){lirePreuve('media',d.entMedia,null,b);return;}
      else if(b.hasAttribute('data-ent-creer-preuve')){ouvrirCreationPreuve(b.closest('[data-ent-form]'),b);return;}
      else if(d.entLierPersonne!==undefined)ouvrir('lier-personnes',null,{sujet:d.entLierPersonne,type:d.entType});
      else if(d.entEditerRef!==undefined)ouvrir('lien',Number(d.entEditerRef),{index:Number(d.entIndex),depuisFiche:true});
      else if(d.entRetirerRef!==undefined&&confirm('Retirer ce lien des deux fiches ?')){const p=fiche(Number(d.entRetirerRef));if(p)sauver({action:'lien.retirer',id:p.id,version:p.version,index:Number(d.entIndex),depuisFiche:true});}
      else if(b.hasAttribute('data-ent-ajouter'))ouvrir('ajout',null,{ctx:contexteBouton(b)});
      else if(d.entOuvrir){if(fiche(d.entOuvrir))ouvrir('fiche',Number(d.entOuvrir));}
      else if(b.hasAttribute('data-ent-fermer')){fermerModal();}
      else if(!f)return;
      else if(b.hasAttribute('data-ent-modifier'))ouvrir('modifier',f.id);
      else if(d.entLien!==undefined)ouvrir('lien',f.id,{index:d.entLien==='new'?null:Number(d.entLien)});
      else if(b.hasAttribute('data-ent-rattacher'))ouvrir('rattacher',f.id);
      else if(b.hasAttribute('data-ent-materialiser'))sauver({action:'materialiser',id:f.id,version:f.version});
      else if(b.hasAttribute('data-ent-integrer'))ouvrir('integrer',f.id);
      else if(d.entRetirer!==undefined&&confirm('Retirer cette observation ? La fiche reste conservée.'))sauver({action:'lien.retirer',id:f.id,version:f.version,index:Number(d.entRetirer)});
      else if(b.hasAttribute('data-ent-archiver'))sauver({action:f.archive?'restaurer':'archiver',id:f.id,version:f.version});
    });
    app.addEventListener('submit',e=>{
      if(!e.target.matches('[data-ent-form]')||!modal)return;e.preventDefault();
      const f=new FormData(e.target),p=fiche(modal.id),base=p?{id:p.id,version:p.version}:{};
      const ancien=modal.mode==='lien'?p?.liens[modal.index]??{}:p??{};
      if(!validerDates(e.target,ancien))return;
      if(modal.mode==='lier-personnes'){const personnes=f.getAll('destinataires').map(Number).map(i=>V4.ids[i]).filter(Boolean);if(!personnes.length){const z=e.target.querySelector('[data-ent-erreur]');z.hidden=false;z.textContent='Choisissez une ou plusieurs personnes.';return;}sauver({action:'lier.personnes',sujet:modal.sujet,personnes,lien:lireLien(f)});return;}
      if(modal.mode==='ajout'){
        const exist=fiche(Number(f.get('existant'))),lien=lireLien(f),lie=Boolean(lien.personne||lien.proche||lien.dossier);
        if(!lie&&(exist||lien.date||lien.lieu||lien.notes||lien.source||lien.media)){const z=e.target.querySelector('[data-ent-erreur]');z.hidden=false;z.textContent='Choisissez une personne ou un dossier pour enregistrer ce lien.';return;}
        if(exist)sauver({action:'lien.ajouter',id:exist.id,version:exist.version,lien});
        else sauver({action:'creer',materialiser:true,...lireProfil(f),...(lie?{lien}:{})});
      }else if(modal.mode==='modifier')sauver({action:'modifier',...base,...lireProfil(f)});
      else if(modal.mode==='lien')sauver({action:modal.index===null?'lien.ajouter':'lien.modifier',...base,index:modal.index,lien:lireLien(f),depuisFiche:modal.depuisFiche});
      else if(modal.mode==='rattacher')sauver({action:'rattacher',...base,personne:f.get('personne')||null});
      else if(modal.mode==='integrer')sauver({action:'integrer',...base});
    });
  }};
})();