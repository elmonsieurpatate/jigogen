/* Personnes de recherche hors arbre. Une seule fiche, plusieurs observations documentées. */
window.V4entourage=(()=>{
  const {esc,I,bouton}=V4ui;
  const types={cohabitant:'Cohabitant',employeur:'Employeur',domestique:'Domestique',voisin:'Voisin',temoin:'Témoin',parrain:'Parrain',marraine:'Marraine',parent:'Parent',enfant:'Enfant',conjoint:'Conjoint',frere_soeur:'Frère ou sœur',autre:'Autre lien'};
  const situations={'':'Non renseignée',celibataire:'Célibataire',marie:'Marié(e)',veuf:'Veuf / veuve',divorce:'Divorcé(e)',separe:'Séparé(e)',autre:'Autre'};
  const cert={atteste:'Attesté',probable:'Probable',a_verifier:'À vérifier'};
  const famille=new Set(['parent','enfant','conjoint','frere_soeur']);
  let modal=null,rendre=()=>{},occupe=false;
  const liste=()=>V4.entourage??[];
  const fiche=id=>liste().find(f=>Number(f.id)===Number(id));
  const nom=f=>[f?.prenom,f?.nom].filter(Boolean).join(' ')||'Personne non nommée';
  const personne=id=>{const p=V4.personnes[V4.ids.indexOf(id)];return p?[p.first,p.last].filter(Boolean).join(' '):'';};
  const dossier=id=>V4.suivi.find(d=>Number(d.id)===Number(id)&&d.genre==='dossier');
  const source=id=>V4.catalogueSources?.find(s=>s.id===id);
  const media=id=>V4.fichiers?.find(f=>f.obje===id&&f.folder!=='trash');
  const actif=f=>!f.archive;
  const ctxLiens=(f,ctx)=>f.liens.filter(l=>ctx.dossier?Number(l.dossier)===Number(ctx.dossier):ctx.personne?l.personne===ctx.personne:true);
  const correspond=(f,ctx)=>ctx.tout||ctxLiens(f,ctx).length>0||ctx.personne&&f.integration?.personne===ctx.personne;
  const attrCtx=ctx=>`data-ent-personne="${esc(ctx.personne??'')}" data-ent-dossier="${esc(ctx.dossier??'')}"`;
  const choix=(opts,val)=>opts.map(([id,n])=>`<option value="${esc(id)}" ${String(id)===String(val??'')?'selected':''}>${esc(n)}</option>`).join('');
  const champ=(n,t,v='',max=200)=>`<label>${t}<input name="${n}" maxlength="${max}" value="${esc(v)}"></label>`;
  const select=(n,t,opts,val)=>`<label>${t}<select name="${n}">${choix(opts,val)}</select></label>`;
  const area=(n,t,v='',max=5000)=>`<label>${t}<textarea name="${n}" maxlength="${max}" rows="3">${esc(v)}</textarea></label>`;
  const personnes=()=>V4.ids.map(id=>[id,personne(id)]).sort((a,b)=>a[1].localeCompare(b[1],'fr'));
  const dossiers=()=>V4.suivi.filter(d=>d.genre==='dossier'&&d.statut!=='ignore').map(d=>[d.id,d.titre]);
  const boutonFiche=(id,texte)=>bouton(texte,'user-round',`data-ent-ouvrir="${esc(id)}"`);
  function resume(f,ctx){
    const l=ctxLiens(f,ctx),details=[f.metier,l.map(x=>[types[x.type],x.date,x.lieu].filter(Boolean).join(' · ')).filter(Boolean).join(' / ')].filter(Boolean).join(' · ');
    return `<button type="button" class="ent-row" data-ent-ouvrir="${f.id}" data-ent-filtrable="${esc([nom(f),details,f.domiciles,f.notes].join(' '))}">${I('user-round')}<span><b>${esc(nom(f))}</b><small>${esc(details||'Hors arbre')}</small></span>${f.archive?'<span class="jg-status">Archivée</span>':''}${I('chevron-right')}</button>`;
  }
  function page(ctx){
    const tous=liste().filter(f=>(ctx.tout||actif(f))&&correspond(f,ctx));
    return `<section class="jg-panel ent-panel">
      <header class="jg-panel-title"><h2>${I('users-round')} Entourage <small>${tous.length}</small></h2>${bouton('Ajouter','plus',`data-ent-ajouter ${attrCtx(ctx)}`,true)}</header>
      <p class="ent-hint">Ces personnes peuvent éclairer vos recherches sans faire partie de votre arbre familial.</p>
      ${tous.length>4?`<label class="jg-input ent-search">${I('search')}<input type="search" data-ent-filtre placeholder="Filtrer l’entourage…" aria-label="Filtrer l’entourage"></label>`:''}
      <div class="ent-rows">${tous.map(f=>resume(f,ctx)).join('')||'<p class="jg-empty">Aucune personne d’entourage. Ajoutez un voisin, un témoin ou une personne rencontrée dans un acte.</p>'}</div>${ctx.personne?vueEnsemble(ctx.personne,tous):''}
    </section>`;
  }
  function medias(id){
    const liens=liste().filter(f=>actif(f)&&correspond(f,{personne:id})),preuves=liens.flatMap(f=>ctxLiens(f,{personne:id})).filter(l=>l.source||l.media);
    return `<section class="jg-panel ent-medias"><button type="button" class="ent-row" data-person-tab="entourage">${I('folder')}<span><b>Entourage / Proches</b><small>${liens.length} personne(s) · ${preuves.length} lien(s) documenté(s)</small></span>${I('chevron-right')}</button></section>`;
  }
  const contexte=l=>[l.personne?personne(l.personne):l.nomPersonne&&l.nomPersonne+' (ancienne référence)',l.proche?nom(fiche(l.proche)):'',l.dossier?dossier(l.dossier)?.titre??'Ancien dossier':''].filter(Boolean).join(' · ');
  function pieces(l){
    const s=source(l.source),m=media(l.media);
    return `<div class="ent-pieces">${s?bouton(s.title,'book-open',`data-global-source="${esc(s.id)}"`):l.titreSource?`<small>Source : ${esc(l.titreSource)} (ancienne référence)</small>`:''}
      ${m?bouton(m.name,'file-text',`data-global-media="${esc(m.id)}"`):l.titreMedia?`<small>Document : ${esc(l.titreMedia)} (ancienne référence)</small>`:''}</div>`;
  }
  /** Vue locale centrée sur la personne étudiée ; aucune dépendance au moteur d'arbre. */
  function vueEnsemble(id,profils){
    const contacts=profils.filter(f=>f.liens.some(l=>l.personne===id));
    if(!contacts.length)return '';
    const ids=new Set(contacts.map(f=>f.id));
    const links=contacts.flatMap(f=>f.liens.filter(l=>l.proche&&ids.has(l.proche)).map(l=>({f,l,autre:fiche(l.proche)})));
    return `<details class="ent-details ent-ensemble"><summary>${I('git-merge')} Relations <small>Vue d’ensemble</small></summary>
      <div class="ent-mini"><b class="ent-centre">${esc(personne(id))}</b><div class="ent-branches">${contacts.map(f=>{
        const liens=f.liens.filter(l=>l.personne===id);
        return `<div class="ent-branche ${liens.every(l=>famille.has(l.type))?'ent-famille':''}">${liens.map(l=>`<small>${esc([types[l.type],l.date,cert[l.certitude]].filter(Boolean).join(' · '))}</small>`).join('')}${boutonFiche(f.id,nom(f))}</div>`;
      }).join('')}</div></div>
      ${links.length?`<h3>Entre les proches</h3><div class="ent-interliens">${links.map(({f,l,autre})=>`<div class="ent-interlien ${famille.has(l.type)?'ent-famille':''}">${boutonFiche(f.id,nom(f))}<span><small>${esc([types[l.type],l.date,cert[l.certitude]].filter(Boolean).join(' · '))}</small></span>${boutonFiche(autre.id,nom(autre))}</div>`).join('')}</div>`:''}
      <p class="ent-hint">Trait plein : lien de famille saisi. Pointillé : autre lien. Les hypothèses ne changent pas votre arbre.</p>
    </details>`;
  }
  function relations(f){
    const voisins=f.liens.map((l,i)=>({l,i,n:contexte(l)||'Ancien lien'}));
    for(const autre of liste())for(const l of autre.liens)if(l.proche===f.id&&actif(autre))voisins.push({l,i:null,n:nom(autre),autre});
    if(!voisins.length)return '';
    return `<details class="ent-details"><summary>${I('git-merge')} Relations <small>Vue locale, distincte de l’arbre</small></summary>
      <div class="ent-mini"><b class="ent-centre">${esc(nom(f))}</b><div class="ent-branches">${voisins.map(({l,n,autre})=>`<div class="ent-branche ${famille.has(l.type)?'ent-famille':''}"><small>${autre?'Lien depuis ':''}${esc(types[l.type])} ${esc(l.date)} · ${esc(cert[l.certitude])}</small>${autre?boutonFiche(autre.id,n):`<b>${esc(n)}</b>`}</div>`).join('')}</div></div>
      <p class="ent-hint">Trait plein : lien de famille saisi. Pointillé : autre lien. Aucune filiation n’est déduite.</p></details>`;
  }
  const annee=v=>Number((v??'').match(/\b(\d{4})\b/)?.[1]??9999);
  function chrono(f){
    const rows=[...f.liens.filter(l=>l.date).map(l=>({date:l.date,texte:[types[l.type],contexte(l),l.lieu].filter(Boolean).join(' · '),c:cert[l.certitude]}))];
    for(const l of f.liens){const p=V4.personnes[V4.ids.indexOf(l.personne)];if(p)for(const e of p.events??[])if(e.date&&!rows.some(r=>r.date===e.date&&r.texte===personne(l.personne)+' — '+e.type))rows.push({date:e.date,texte:personne(l.personne)+' — '+e.type,c:e.certainty||'Arbre'});}
    if(f.naissance)rows.push({date:f.naissance,texte:nom(f)+' — Naissance',c:'Fiche de recherche'});
    if(f.deces)rows.push({date:f.deces,texte:nom(f)+' — Décès',c:'Fiche de recherche'});
    rows.sort((a,b)=>annee(a.date)-annee(b.date)||a.date.localeCompare(b.date,'fr'));
    return rows.length?`<details class="ent-details"><summary>${I('calendar-days')} Chronologie comparée</summary><ol class="ent-chrono">${rows.map(r=>`<li><b>${esc(r.date)}</b><span>${esc(r.texte)}<small>${esc(r.c)}</small></span></li>`).join('')}</ol></details>`:'';
  }
  function lienForm(l={},rapide=false){
    return `<div class="ent-grid">
      ${select('type','Rôle de cette personne',Object.entries(types),l.type??'cohabitant')}
      ${champ('date','Date ou période (facultatif)',l.date,100)}
    </div>
    ${rapide?'<details class="ent-details"><summary>Préciser le lien et ses preuves</summary>':''}
    <div class="ent-grid">
    ${select('personne','Personne de l’arbre',[['','Aucune'],...personnes()],l.personne)}
    ${select('proche','Autre personne hors arbre',[['','Aucune'],...liste().filter(f=>actif(f)&&f.id!==modal?.id).map(f=>[f.id,nom(f)])],l.proche)}
    ${select('dossier','Dossier de recherche',[['','Aucun'],...dossiers()],l.dossier)}
    ${select('certitude','Certitude',Object.entries(cert),l.certitude??'a_verifier')}
    ${champ('lieu','Lieu',l.lieu)}
    ${select('source','Source déjà enregistrée',[['','Aucune'],...(V4.catalogueSources??[]).map(s=>[s.id,s.title])],l.source)}
    ${select('media','Document déjà enregistré',[['','Aucun'],...(V4.fichiers??[]).filter(f=>f.obje&&f.folder!=='trash').map(f=>[f.obje,f.name])],l.media)}
    </div>${area('lien-notes','Observations sur le lien',l.notes)}${rapide?'</details>':''}`;
  }
  function profilForm(f){
    return `<div class="ent-grid">${champ('prenom','Prénom(s)',f.prenom,120)}${champ('nom','Nom',f.nom,150)}${champ('naissance','Naissance (date ou estimation)',f.naissance,100)}${champ('deces','Décès (date ou estimation)',f.deces,100)}${champ('metier','Métier',f.metier)}${select('situation','Situation familiale',Object.entries(situations),f.situation)}</div>
      ${area('domiciles','Domiciles et lieux occupés',f.domiciles,2000)}${area('notes','Notes de recherche',f.notes,10000)}`;
  }
  const fermerBouton=()=>bouton('Fermer','x','data-ent-fermer');
  function fenetre(){
    if(!modal||!V4.ecriture)return '';
    const f=fiche(modal.id);
    if(modal.mode==='ajout'){
      const c=modal.ctx,defaut={personne:c.personne,dossier:c.dossier};
      return V4ui.fenetre({titre:'Ajouter à l’entourage',fermer:'data-ent-fermer',formulaire:'data-ent-form',corps:
      `<p class="ent-hint">Une personne de recherche n’est pas ajoutée à l’arbre.</p><div class="ent-grid">${champ('prenom','Prénom(s)','',120)}${champ('nom','Nom','',150)}</div>
      ${liste().some(actif)?`<details class="ent-details"><summary>Utiliser une fiche existante</summary>${select('existant','Personne déjà enregistrée',[['','Créer une nouvelle fiche'],...liste().filter(actif).map(p=>[p.id,nom(p)])],'')}</details>`:''}
      ${lienForm(defaut,Boolean(c.personne||c.dossier))}<p data-ent-erreur role="alert" class="pf-erreur" hidden></p>`,actions:fermerBouton()+bouton('Enregistrer','check','type="submit"',true)});
    }
    if(!f)return '';
    if(modal.mode==='modifier'||modal.mode==='lien'||modal.mode==='rattacher'){
      const titre=modal.mode==='modifier'?'Modifier la fiche':modal.mode==='lien'?'Documenter un lien':'Rattacher à une fiche de l’arbre';
      let corps=modal.mode==='modifier'?profilForm(f):modal.mode==='lien'?lienForm(f.liens[modal.index]??{}):`<p class="ent-hint">Choisissez une personne déjà présente dans votre arbre si vous avez établi son identité. Aucun lien familial, événement ou doublon ne sera créé. La fiche de recherche et ses preuves sont conservées.</p>${select('personne','Fiche existante',[['','Sans rattachement'],...personnes()],f.integration?.personne)}`;
      return V4ui.fenetre({titre,fermer:'data-ent-fermer',formulaire:'data-ent-form',corps:corps+'<p data-ent-erreur role="alert" class="pf-erreur" hidden></p>',actions:fermerBouton()+bouton('Enregistrer','check','type="submit"',true)});
    }
    const liens=f.liens.map((l,i)=>`<article class="ent-observation"><div><b>${esc(types[l.type])} · ${esc(contexte(l)||'Lien ancien à vérifier')}</b><small>${esc([l.date,l.lieu,cert[l.certitude]].filter(Boolean).join(' · '))}</small></div>
      ${l.notes?`<p>${esc(l.notes)}</p>`:''}${pieces(l)}<div class="ent-actions">${bouton('Modifier','pencil',`data-ent-lien="${i}"`)}${bouton('Retirer','trash-2',`data-ent-retirer="${i}"`)}</div></article>`).join('');
    return V4ui.fenetre({titre:esc(nom(f)),fermer:'data-ent-fermer',corps:`<p class="ent-hint">Hors arbre · ${f.archive?'Archivée':f.integration?.personne?'Identité rapprochée d’une fiche existante':'Personne de recherche'}</p>
      <div class="ent-profil">${[['Naissance',f.naissance],['Décès',f.deces],['Métier',f.metier],['Situation familiale',f.situation?situations[f.situation]:''],['Domiciles',f.domiciles],['Notes',f.notes]].filter(([,v])=>v).map(([k,v])=>`<div><small>${k}</small><p>${esc(v)}</p></div>`).join('')||'<p>Aucune information biographique renseignée.</p>'}</div>
      ${f.integration?.personne?bouton('Ouvrir la fiche de l’arbre','user-round',`data-person="${V4.ids.indexOf(f.integration.personne)}"`):''}
      <div class="ent-actions">${bouton('Modifier la fiche','pencil','data-ent-modifier')}${bouton('Ajouter un lien','plus','data-ent-lien="new"',true)}</div>
      <h3>Liens et observations</h3>${liens||'<p class="ent-hint">Aucun lien actif. Documentez une observation.</p>'}${relations(f)}${chrono(f)}
      <details class="ent-details"><summary>Gérer cette fiche</summary><div class="ent-actions">${bouton('Rattacher à l’arbre','user-round','data-ent-rattacher')}${bouton(f.archive?'Restaurer':'Archiver','archive','data-ent-archiver')}</div></details><p data-ent-erreur role="alert" class="pf-erreur" hidden></p>`,
      actions:fermerBouton()});
  }
  function ouvrir(mode,id,extra={}){modal={mode,id,...extra};rendre();}
  function contexteBouton(b){return {personne:b.dataset.entPersonne||null,dossier:Number(b.dataset.entDossier)||null};}
  const lireLien=f=>({personne:f.get('personne')||null,proche:Number(f.get('proche'))||null,dossier:Number(f.get('dossier'))||null,type:f.get('type'),date:f.get('date')||'',lieu:f.get('lieu')||'',certitude:f.get('certitude'),source:f.get('source')||null,media:f.get('media')||null,notes:f.get('lien-notes')||''});
  async function sauver(op){
    if(occupe)return;occupe=true;
    const bouton=document.querySelector('[data-ent-form] button[type=submit]');if(bouton)bouton.disabled=true;
    try{
      const r=await V4api.entourage({...op,versionArbre:V4.versionArbre}),err=r.erreur??r.avertissement;
      if(err){const zone=document.querySelector('[data-ent-erreur]');if(zone){zone.hidden=false;zone.textContent=err;}return;}
      const id=r.resultat?.element?.id??op.id;
      if(id)ouvrir('fiche',Number(id));else{modal=null;rendre();}
    }catch(e){const z=document.querySelector('[data-ent-erreur]');if(z){z.hidden=false;z.textContent=e.message;}}
    finally{occupe=false;if(bouton)bouton.disabled=false;}
  }
  return {page,medias,fenetre,fermer(){modal=null;},brancher(app,redessiner){
    rendre=redessiner;
    app.addEventListener('input',e=>{if(e.target.matches('[data-ent-filtre]'))for(const b of e.target.closest('.ent-panel').querySelectorAll('[data-ent-filtrable]'))b.hidden=!V4contient(b.dataset.entFiltrable,e.target.value);});
    app.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||!V4.ecriture)return;
      const d=b.dataset,f=fiche(modal?.id);
      if(b.hasAttribute('data-ent-ajouter'))ouvrir('ajout',null,{ctx:contexteBouton(b)});
      else if(d.entOuvrir){if(fiche(d.entOuvrir))ouvrir('fiche',Number(d.entOuvrir));}
      else if(b.hasAttribute('data-ent-fermer')){modal=null;rendre();}
      else if(!f)return;
      else if(b.hasAttribute('data-ent-modifier'))ouvrir('modifier',f.id);
      else if(d.entLien!==undefined)ouvrir('lien',f.id,{index:d.entLien==='new'?null:Number(d.entLien)});
      else if(b.hasAttribute('data-ent-rattacher'))ouvrir('rattacher',f.id);
      else if(d.entRetirer!==undefined&&confirm('Retirer cette observation ? La fiche reste conservée.'))sauver({action:'lien.retirer',id:f.id,version:f.version,index:Number(d.entRetirer)});
      else if(b.hasAttribute('data-ent-archiver'))sauver({action:f.archive?'restaurer':'archiver',id:f.id,version:f.version});
    });
    app.addEventListener('submit',e=>{
      if(!e.target.matches('[data-ent-form]')||!modal)return;e.preventDefault();
      const f=new FormData(e.target),p=fiche(modal.id),base=p?{id:p.id,version:p.version}:{};
      if(modal.mode==='ajout'){
        const exist=fiche(Number(f.get('existant')));
        if(exist)sauver({action:'lien.ajouter',id:exist.id,version:exist.version,lien:lireLien(f)});
        else sauver({action:'creer',prenom:f.get('prenom')||'',nom:f.get('nom')||'',lien:lireLien(f)});
      }else if(modal.mode==='modifier')sauver({action:'modifier',...base,...Object.fromEntries(f)});
      else if(modal.mode==='lien')sauver({action:modal.index===null?'lien.ajouter':'lien.modifier',...base,index:modal.index,lien:lireLien(f)});
      else if(modal.mode==='rattacher')sauver({action:'rattacher',...base,personne:f.get('personne')||null});
    });
  }};
})();
