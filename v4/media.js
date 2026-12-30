/* Jigo Tree: one browser-local document store for the library and person profiles. */
window.JigoMedia = (() => {
  const KEY = 'v4:documents', ROOT = 'root', TRASH = 'trash', ALL = 'associated';
  const initialFolders = [
    {id: 'branches', parent: ROOT, name: 'Branches familiales'},
    {id: 'kerlann', parent: 'branches', name: 'KERLANN'},
    {id: 'ledroff', parent: 'branches', name: 'LE DROFF'},
    {id: 'tanguy', parent: 'branches', name: 'TANGUY'},
    {id: 'gueguen', parent: 'branches', name: 'GUÉGUEN'},
    {id: 'births', parent: 'kerlann', name: 'Naissances'},
    {id: 'marriages', parent: 'kerlann', name: 'Mariages'},
    {id: 'deaths', parent: 'kerlann', name: 'Décès'},
    {id: 'photos', parent: ROOT, name: 'Photos familiales'},
    {id: 'research', parent: ROOT, name: 'Notes de recherche'},
    {id: 'people', parent: ROOT, name: 'Personnes'},
    {id: 'unclassified', parent: ROOT, name: 'Non classés'}
  ];
  const initialFiles = V4.fichiers;
  const clone = x => JSON.parse(JSON.stringify(x));
  const uid = () => 'id-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2));
  const today = () => new Date().toISOString();
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const byteLabel = n => !n ? '' : n >= 1048576 ? `${(n/1048576).toFixed(1)} Mo` : `${Math.max(1,Math.round(n/1024))} Ko`;
  const dateLabel = d => d ? new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'}) : '—';
  const storage = new Map();
  let database;
  function getDB(){
    if(database) return database;
    database = new Promise((resolve,reject) => {
      if(!window.indexedDB) { reject(new Error('Stockage local indisponible')); return; }
      const request = indexedDB.open('v4-document-files',1);
      request.onupgradeneeded = () => { if(!request.result.objectStoreNames.contains('blobs')) request.result.createObjectStore('blobs'); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return database;
  }
  async function saveBlob(id,blob){
    storage.set(id,blob);
    try {const db=await getDB(); await new Promise((resolve,reject)=>{const tx=db.transaction('blobs','readwrite');tx.objectStore('blobs').put(blob,id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});return true;}catch{return false;}
  }
  async function readBlob(id){
    if(storage.has(id))return storage.get(id);
    try {const db=await getDB();return await new Promise((resolve,reject)=>{const q=db.transaction('blobs','readonly').objectStore('blobs').get(id);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}catch{return null;}
  }
  function safeLink(raw){try {const url=new URL(raw);return ['http:','https:','mailto:'].includes(url.protocol)?url.href:null;}catch{return null;}}
  function cleanHTML(raw){
    const doc=new DOMParser().parseFromString(String(raw||''),'text/html'), out=document.createElement('div');
    const allow=new Set(['P','DIV','BR','B','STRONG','I','EM','U','S','UL','OL','LI','BLOCKQUOTE','H2','H3','A','CODE','PRE']);
    const walk=(n,dest)=>{
      if(n.nodeType===3){dest.appendChild(document.createTextNode(n.nodeValue||''));return;}
      if(n.nodeType!==1||['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH'].includes(n.tagName))return;
      if(!allow.has(n.tagName)){for(const ch of n.childNodes)walk(ch,dest);return;}
      const el=document.createElement(n.tagName.toLowerCase());
      if(n.tagName==='A'){const href=safeLink(n.getAttribute('href')||'');if(href){el.href=href;el.target='_blank';el.rel='noopener noreferrer';}}
      for(const ch of n.childNodes)walk(ch,el);dest.appendChild(el);
    };
    for(const n of doc.body.childNodes)walk(n,out);
    return out.innerHTML;
  }
  function plain(raw){const d=new DOMParser().parseFromString(String(raw||''),'text/html');return d.body.textContent||'';}
  function create({app,renderApp,people,I,esc}){
    let data;
    try{data=JSON.parse(localStorage.getItem(KEY)||'null');}catch{}
    if(!data||!Array.isArray(data.folders)||!Array.isArray(data.files))data={folders:clone(initialFolders),files:clone(initialFiles)};
    const personRoot=p=>`person-${p}`;
    function syncPeople(){people.forEach((name,p)=>{const f=data.folders.find(f=>f.id===personRoot(p));if(!f)data.folders.push({id:personRoot(p),name,parent:'people',person:p});else f.name=name;});}
    syncPeople();
    let scope=null, notes=false, folder=ROOT, search='', personFilter='', view='list', selected=null, modal=null, feedback='', sort='name', url=null;
    const drafts=new Map();const expanded=new Set([ROOT,'branches','people','kerlann','research']);
    const F=id=>data.folders.find(f=>f.id===id);
    const file=id=>data.files.find(f=>f.id===id);
    const root=()=>scope===null?ROOT:personRoot(scope);
    const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));return true;}catch{feedback='Le navigateur ne permet pas de conserver ces données durablement.';return false;}};
    const folderLabel=id=>id===ROOT?'Médiathèque':id===TRASH?'Corbeille':id===ALL?'Tous les documents associés':F(id)?.name||'Dossier';
    const children=id=>data.folders.filter(f=>f.parent===id).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
    function path(id){if(id===ROOT||id===TRASH||id===ALL)return [id];const chain=[],seen=new Set();while(id&&!seen.has(id)){seen.add(id);chain.unshift(id);if(id===ROOT)break;id=F(id)?.parent;}return chain;}
    const inScope=id=>scope===null||path(id).includes(personRoot(scope));
    const inheritedPerson=id=>path(id).map(F).filter(Boolean).find(f=>Number.isInteger(f.person))?.person;
    const linkedPeople=f=>Array.from(new Set([...(f.people||[]), ...(Number.isInteger(inheritedPerson(f.folder))?[inheritedPerson(f.folder)]:[])]));
    const personNames=f=>linkedPeople(f).map(p=>people[p]).filter(Boolean);
    const count=id=>data.files.filter(f=>f.folder===id&&(!notes||f.kind==='note')).length;
    const countLabel=id=>count(id)+' fichier'+(count(id)===1?'':'s');
    const revealFile=()=>requestAnimationFrame(()=>app.querySelector('.mx-inspector')?.scrollIntoView({block:'nearest',behavior:'smooth'}));
    const pathLabel=id=>path(id).slice(1).map(folderLabel).join(' / ')||'Médiathèque';
    const hint=(s)=>`<span class="mx-muted">${esc(s)}</span>`;
    const button=(label,icon,attrs='',main=false)=>`<button type="button" class="${main?'jg-primary':'jg-button'} mx-button" ${attrs}>${I(icon)}<span>${esc(label)}</span></button>`;
    const iconButton=(label,icon,attr)=>`<button type="button" class="mx-icon-button" aria-label="${esc(label)}" title="${esc(label)}" ${attr}>${I(icon)}</button>`;
    const tabs=(a,b)=>`${a}${b}`;
    function switchScope(p,n){if(scope===p&&notes===n)return;getDraft();scope=p;notes=n;folder=root();search='';personFilter='';selected=null;modal=null;feedback='';expanded.add(root());}
    function openFolder(id){if(id!==ROOT&&id!==TRASH&&id!==ALL&&!F(id))return;getDraft();folder=id;path(id).forEach(x=>expanded.add(x));selected=null;search='';personFilter='';feedback='';renderApp();}
    function treeNode(id,level){
      const sub=children(id),opened=expanded.has(id),label=folderLabel(id);
      return `<div class="mx-tree-node" style="--indent:${level}"><div class="mx-tree-row ${folder===id?'active':''}">${sub.length?`<button type="button" class="mx-expand" data-mx-expand="${esc(id)}" aria-label="${opened?'Replier':'Déplier'} ${esc(label)}" aria-expanded="${opened}">${I(opened?'chevron-down':'chevron-right')}</button>`:'<span class="mx-expand-space"></span>'}<button type="button" class="mx-tree-folder" data-mx-folder="${esc(id)}" ${folder===id?'aria-current="location"':''}>${I(opened&&sub.length?'folder-open':'folder')}<span>${esc(label)}</span></button></div>${opened?sub.map(f=>treeNode(f.id,level+1)).join(''):''}</div>`;
    }
    function searchResults(){
      const q=normalize(search),filter=personFilter===''?null:Number(personFilter),hasSearch=Boolean(q)||filter!==null;
      return data.files.filter(f=>{
        if(folder===TRASH)return f.folder===TRASH&&(!notes||f.kind==='note')&&(!q||normalize(f.name+' '+plain(f.body)).includes(q));
        if(f.folder===TRASH||notes&&f.kind!=='note')return false;
        if(scope!==null&&!linkedPeople(f).includes(scope)&&!inScope(f.folder))return false;
        if(filter!==null&&!linkedPeople(f).includes(filter))return false;
        if(q&&!normalize([f.name,f.format,pathLabel(f.folder),...personNames(f),plain(f.body)].join(' ')).includes(q))return false;
        if(hasSearch||folder===ALL)return true;
        if(notes&&folder===root())return true;
        if(scope!==null&&folder===root())return f.folder===folder||!inScope(f.folder)&&linkedPeople(f).includes(scope);
        return f.folder===folder;
      }).sort((a,b)=>sort==='date'?(b.updated||'').localeCompare(a.updated||''):a.name.localeCompare(b.name,'fr'));
    }
    const visibleFolders=()=>search||personFilter!==''||folder===TRASH||folder===ALL?[]:children(folder);
    const fileIcon=f=>f.kind==='note'?'file-text':/^(png|jpg|jpeg|webp|gif|heic|tif|tiff)$/i.test(f.format||'')?'file-image':'file-text';
    const fileMeta=f=>[f.kind==='note'?'Texte enrichi':f.format||'Fichier',byteLabel(f.size)].filter(Boolean).join(' · ');
    function tree(){
      const p=scope===null?'Dossiers':people[scope];
      return `<aside class="mx-sidebar"><details class="mx-tree" ${window.innerWidth>760?'open':''}><summary>${I('folder-open')} <b>${esc(p)}</b>${I('chevron-down')}</summary><div class="mx-tree-title"><span>${scope===null?'ARBORESCENCE':'DOSSIERS DE LA PERSONNE'}</span>${iconButton('Créer un dossier','folder-plus','data-mx-new-folder')}</div><div class="mx-tree-content">${treeNode(root(),0)}${scope!==null?`<button type="button" class="mx-special ${folder===ALL?'active':''}" data-mx-folder="${ALL}">${I('link-2')}<span>Documents associés</span></button>`:''}${scope===null?`<button type="button" class="mx-special ${folder===TRASH?'active':''}" data-mx-folder="${TRASH}">${I('trash-2')}<span>Corbeille</span></button>`:''}</div></details></aside>`;
    }
    function breadcrumb(){
      if(folder===TRASH||folder===ALL)return `<span class="mx-crumb-current">${esc(folderLabel(folder))}</span>`;
      const chain=path(folder),start=scope===null?0:Math.max(0,chain.indexOf(root()));
      return chain.slice(start).map((id,i)=>`${i?'<span class="mx-sep">/</span>':''}<button type="button" class="mx-crumb ${id===folder?'mx-crumb-current':''}" data-mx-folder="${esc(id)}">${esc(folderLabel(id))}</button>`).join('');
    }
    function personSelect(){return scope===null?`<label class="mx-person-filter">${I('users-round')}<select data-mx-person-filter aria-label="Rechercher par personne"><option value="">Toutes les personnes</option>${people.map((p,i)=>`<option value="${i}" ${String(i)===personFilter?'selected':''}>${esc(p)}</option>`).join('')}</select></label>`:'';}
    function toolbar(){return `<div class="mx-main-toolbar"><div class="mx-tools-left"><label class="mx-search">${I('search')}<input data-mx-search value="${esc(search)}" placeholder="Rechercher un fichier, une note…" aria-label="Rechercher dans les médias"></label>${personSelect()}</div><div class="mx-tools-right"><select class="mx-sort" data-mx-sort aria-label="Tri"><option value="name" ${sort==='name'?'selected':''}>Nom</option><option value="date" ${sort==='date'?'selected':''}>Modification</option></select><div class="mx-view-switch"><button type="button" data-mx-view="list" aria-label="Liste" aria-pressed="${view==='list'}">${I('list')}</button><button type="button" data-mx-view="grid" aria-label="Galerie" aria-pressed="${view==='grid'}">${I('layout-grid')}</button></div></div></div>`;}
    function folderTile(f){return `<button type="button" class="mx-grid-tile mx-folder-tile" data-mx-folder="${esc(f.id)}"><div class="mx-tile-icon folder">${I('folder')}</div><span class="mx-tile-name">${esc(f.name)}</span><span class="mx-tile-meta">${children(f.id).length?children(f.id).length+' dossiers · ':''}${countLabel(f.id)}</span></button>`;}
    function fileTile(f){return `<button type="button" class="mx-grid-tile ${selected===f.id?'active':''}" data-mx-file="${esc(f.id)}"><div class="mx-tile-icon ${f.kind==='note'?'note':'doc'}">${I(fileIcon(f))}</div><span class="mx-tile-name">${esc(f.name)}</span><span class="mx-tile-meta">${esc(fileMeta(f))}</span>${personNames(f).length?`<span class="mx-tile-people">${esc(personNames(f).join(', '))}</span>`:''}</button>`;}
    function list(fs,ds){
      if(view==='grid')return `<div class="mx-grid">${ds.map(folderTile).join('')}${fs.map(fileTile).join('')}</div>`;
      return `<div class="mx-table-scroll"><table class="mx-table"><thead><tr><th>Nom</th><th>Personnes associées</th><th>Type</th><th>Modification</th><th><span class="mx-sr-only">Action</span></th></tr></thead><tbody>${ds.map(f=>`<tr><td><button type="button" class="mx-file-name" data-mx-folder="${esc(f.id)}"><span class="mx-file-icon folder">${I('folder')}</span><span><b>${esc(f.name)}</b><small>${children(f.id).length?`${children(f.id).length} dossiers · `:''}${countLabel(f.id)}</small></span></button></td><td>—</td><td>Dossier</td><td>—</td><td>${iconButton('Renommer '+f.name,'settings-2',`data-mx-folder-actions="${esc(f.id)}"`)}</td></tr>`).join('')}${fs.map(f=>`<tr class="${selected===f.id?'active':''}"><td><button type="button" class="mx-file-name" data-mx-file="${esc(f.id)}"><span class="mx-file-icon ${f.kind==='note'?'note':'doc'}">${I(fileIcon(f))}</span><span><b>${esc(f.name)}</b><small>${esc(pathLabel(f.folder))}</small></span></button></td><td>${personNames(f).length?`<span class="mx-person-names">${esc(personNames(f).join(', '))}</span>`:hint('Non associé')}</td><td>${esc(fileMeta(f))}</td><td>${esc(dateLabel(f.updated))}</td><td>${iconButton('Ouvrir '+f.name,'chevron-right',`data-mx-file="${esc(f.id)}"`)}</td></tr>`).join('')}</tbody></table></div>`;
    }
    function getDraft(){if(!selected)return;const editor=app.querySelector('[data-mx-editor]'),name=app.querySelector('[data-mx-note-name]');if(editor&&name)drafts.set(selected,{name:name.value,body:editor.innerHTML});}
    function noteEditor(f){
      const draft=drafts.get(f.id)||{name:f.name,body:f.body||''};
      const tools=[['bold','B','Gras'],['italic','I','Italique'],['underline','U','Souligné'],['formatBlock','H','Titre'],['insertUnorderedList','•','Liste à puces'],['insertOrderedList','1.','Liste numérotée'],['createLink','Lien','Insérer un lien'],['removeFormat','Tx','Effacer la mise en forme']];
      return `<div class="mx-editor-area"><label class="mx-editor-label">Nom du texte<input data-mx-note-name value="${esc(draft.name)}" placeholder="Titre du texte"></label><div class="mx-editor-toolbar" role="toolbar" aria-label="Mise en forme">${tools.map(([cmd,txt,label])=>`<button type="button" class="mx-format ${cmd==='bold'?'bold':cmd==='italic'?'italic':cmd==='underline'?'underline':''}" data-mx-format="${cmd}" title="${esc(label)}" aria-label="${esc(label)}">${cmd==='createLink'?I('link-2'):txt}</button>`).join('')}</div><div class="mx-rich-editor" contenteditable="true" data-mx-editor role="textbox" aria-label="Contenu du texte" aria-multiline="true">${cleanHTML(draft.body)}</div><div class="mx-editor-footer"><span class="mx-muted">Texte enrichi · modifications locales</span>${button('Enregistrer','check','data-mx-save-note',true)}</div></div>`;
    }
    function inspector(){
      const f=file(selected);if(!f)return '';
      return `<section class="mx-inspector" aria-label="Détails du fichier"><div class="mx-inspector-head"><span class="mx-file-icon ${f.kind==='note'?'note':'doc'}">${I(fileIcon(f))}</span><div><h3>${esc(f.name)}</h3><span>${esc(fileMeta(f))}</span></div>${iconButton('Fermer','x','data-mx-close')}</div><div class="mx-inspector-actions">${folder===TRASH?button('Restaurer','archive','data-mx-restore'):button('Renommer','settings-2','data-mx-rename-file')+button('Déplacer','folder-input','data-mx-move-file')+button('Associer','users-round','data-mx-associate')+button('Télécharger','download','data-mx-download')+button('Corbeille','trash-2','data-mx-trash-file')}</div><div class="mx-file-details"><span><b>Dossier</b> ${esc(pathLabel(f.folder))}</span><span><b>Personnes</b> ${personNames(f).length?esc(personNames(f).join(', ')):'Aucune'}</span></div>${f.kind==='note'?noteEditor(f):`<div class="mx-preview" data-mx-preview="${esc(f.id)}">${f.reference?'<div class="mx-preview-empty">'+I('file-image')+'<span>Référence de démonstration</span><small>Aucun fichier original n’a été importé.</small></div>':hint('Chargement de l’aperçu…')}</div>`}</section>`;
    }
    function folderOptions(exclude=null){return [ROOT,...data.folders.map(f=>f.id)].filter(id=>id!==exclude&&(!exclude||!path(id).includes(exclude))).map(id=>`<option value="${esc(id)}">${esc(pathLabel(id))}</option>`).join('');}
    function dialog(){
      if(!modal)return '';
      const f=file(selected),target=F(modal.id||folder);let title='',fields='',action='';
      if(modal.kind==='folder'){title='Nouveau dossier';action='folder';fields=`<label>Nom du dossier<input name="name" required maxlength="120" placeholder="Ex. Actes militaires" autofocus></label><div class="mx-muted">Dans ${esc(folderLabel(folder===ALL||folder===TRASH?root():folder))}</div>`;}
      if(modal.kind==='note'){title='Nouveau fichier texte';action='note';fields=`<label>Titre<input name="name" required maxlength="180" placeholder="Ex. Transcription du mariage" autofocus></label><div class="mx-muted">Le texte sera éditable avec liens et mise en forme.</div>`;}
      if(modal.kind==='rename-file'&&f){title='Renommer le fichier';action='rename-file';fields=`<label>Nom<input name="name" required maxlength="180" value="${esc(f.name)}" autofocus></label>`;}
      if(modal.kind==='move-file'&&f){title='Déplacer le fichier';action='move-file';fields=`<label>Destination<select name="destination" required>${folderOptions()}</select></label>`;}
      if(modal.kind==='associate'&&f){title='Personnes associées';action='associate';fields=`<div class="mx-checks">${people.map((p,i)=>`<label class="mx-check"><input type="checkbox" name="people" value="${i}" ${linkedPeople(f).includes(i)?'checked':''}>${esc(p)}</label>`).join('')}</div>`;}
      if(modal.kind==='folder-actions'&&target){title=target.name;action='folder-actions';fields=`<label>Nom du dossier<input name="name" required maxlength="120" value="${esc(target.name)}"></label><label>Emplacement<select name="destination">${folderOptions(target.id).replace(`value="${esc(target.parent)}"`,`value="${esc(target.parent)}" selected`)}</select></label>${!['people','branches','unclassified'].includes(target.id)&&!Number.isInteger(target.person)?`<button type="button" class="mx-delete-folder" data-mx-delete-folder="${esc(target.id)}">${I('trash-2')} Supprimer le dossier vide</button>`:''}`;}
      return `<div class="mx-modal-backdrop"><form class="mx-modal" data-mx-form="${action}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="mx-modal-head"><h3>${esc(title)}</h3>${iconButton('Fermer','x','data-mx-cancel')}</div>${fields}<div class="mx-modal-footer">${button('Annuler','x','data-mx-cancel')}<button class="jg-primary mx-button" type="submit">${I('check')} Enregistrer</button></div></form></div>`;
    }
    function render(person=null,onlyNotes=false){
      switchScope(person,onlyNotes);
      if(url){URL.revokeObjectURL(url);url=null;}
      if(![ROOT,TRASH,ALL].includes(folder)&&!F(folder))folder=root();
      const fs=searchResults(),ds=visibleFolders(),canCreate=folder!==TRASH;
      const title=scope===null?(notes?'Notes':'Médiathèque'):(notes?'Notes de la personne':'Médias de la personne');
      const heading=scope===null?`<div class="mx-heading"><div><h2>${title}</h2><p>${notes?'Textes, transcriptions et recherches.':'Dossiers, documents et textes réunis au même endroit.'}</p></div></div>`:'';
      const summary=search||personFilter!==''?'Résultats de recherche':'Contenu';
      if(selected&&file(selected)?.kind!=='note')queueMicrotask(preview);
      return `<div class="mx-document-screen">${heading}<div class="mx-actions-bar"><div class="mx-actions-left">${canCreate?button('Nouveau dossier','folder-plus','data-mx-new-folder')+button('Nouveau texte','file-text','data-mx-new-note')+button('Importer','upload','data-mx-upload',true):''}</div><span class="mx-local-label">${I('database')} Stockage local</span></div><div class="mx-workspace">${tree()}<main class="mx-main"><div class="mx-breadcrumb"><div>${breadcrumb()}</div>${folder!==root()&&folder!==TRASH&&folder!==ALL&&F(folder)?iconButton('Options du dossier','settings-2',`data-mx-folder-actions="${esc(folder)}"`):''}</div>${toolbar()}<div class="mx-list-heading"><strong>${esc(summary)}</strong><span>${ds.length?`${ds.length} dossier${ds.length===1?'':'s'} · `:''}${fs.length} fichier${fs.length===1?'':'s'}</span></div>${ds.length||fs.length?list(fs,ds):`<div class="mx-empty">${I('folder-open')}<b>${search||personFilter!==''?'Aucun résultat':'Ce dossier est vide'}</b><span>${search||personFilter!==''?'Modifiez la recherche ou la personne sélectionnée.':'Ajoutez un dossier, un texte ou un fichier.'}</span></div>`}${canCreate?`<div class="mx-drop" data-mx-drop>${I('upload')} <span>Déposer des fichiers ici</span> <button type="button" data-mx-upload>Parcourir</button></div>`:''}${inspector()}</main></div>${feedback?`<div role="status" class="mx-feedback">${esc(feedback)}</div>`:''}<input type="file" multiple data-mx-file-input hidden>${dialog()}</div>`;
    }
    async function preview(){
      const id=selected,f=file(id);if(!f||f.reference||f.kind==='note')return;
      const element=app.querySelector(`[data-mx-preview="${id}"]`);if(!element)return;
      const blob=await readBlob(id);if(selected!==id||!element.isConnected)return;
      if(!blob){element.textContent='Original indisponible dans ce navigateur.';return;}
      url=URL.createObjectURL(blob);
      if(blob.type.startsWith('image/')){const img=document.createElement('img');img.src=url;img.alt=f.name;element.replaceChildren(img);}
      else if(blob.type==='application/pdf'){const frame=document.createElement('iframe');frame.src=url;frame.title=f.name;element.replaceChildren(frame);}
      else element.textContent='Aperçu non disponible pour ce format. Utilisez Télécharger.';
    }
    function destination(){return folder===ALL||folder===TRASH?root():folder;}
    function autoPeople(id){const p=inheritedPerson(id);return Array.from(new Set([...(scope!==null?[scope]:[]),...(Number.isInteger(p)?[p]:[])]));}
    async function upload(list){
      const dest=destination(),p=autoPeople(dest);let pending=false;let added=0;
      for(const b of Array.from(list||[])){
        if(!b.name)continue;
        const id=uid(),format=(b.name.split('.').pop()||'Fichier').toUpperCase(),f={id,folder:dest,name:b.name,kind:'file',format,people:p,size:b.size,updated:today(),mime:b.type};
        if(format==='TXT'||format==='MD'){f.kind='note';f.format='Texte';f.body='<p>'+esc(await b.text()).replace(/\r?\n/g,'<br>')+'</p>';}
        else if(!await saveBlob(id,b))pending=true;
        data.files.push(f);added++;
      }
      feedback=added?`${added} fichier${added===1?'':'s'} ajouté${added===1?'':'s'}.`:'Aucun fichier ajouté.';if(pending)feedback+=' Certains originaux ne sont disponibles que pendant cette session.';persist();renderApp();
    }
    function saveNote(){const f=file(selected);if(!f)return;getDraft();const draft=drafts.get(selected);if(!draft||!draft.name.trim()){feedback='Donnez un titre au texte.';renderApp();return;}f.name=draft.name.trim();f.body=cleanHTML(draft.body);f.updated=today();drafts.delete(f.id);feedback='Texte enregistré.';persist();renderApp();}
    function format(cmd){
      const el=app.querySelector('[data-mx-editor]');if(!el)return;
      const sel=window.getSelection();let range=sel&&sel.rangeCount&&el.contains(sel.anchorNode)?sel.getRangeAt(0).cloneRange():null;
      if(cmd==='createLink'){const link=window.prompt('Adresse du lien (https://…)');if(!link)return;const safe=safeLink(link);if(!safe){feedback='Adresse de lien non valide.';renderApp();return;}el.focus();if(range){sel.removeAllRanges();sel.addRange(range);}document.execCommand('createLink',false,safe);}
      else{el.focus();if(range){sel.removeAllRanges();sel.addRange(range);}document.execCommand(cmd,false,cmd==='formatBlock'?'H3':null);}
      getDraft();
    }
    async function download(){const f=file(selected);if(!f)return;let blob=f.kind==='note'?new Blob([`<!doctype html><meta charset="utf-8"><title>${esc(f.name)}</title>${f.body||''}`],{type:'text/html'}):await readBlob(f.id);if(!blob){feedback='Aucun original téléchargé pour cette référence.';renderApp();return;}const href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=f.kind==='note'?`${f.name.replace(/\.html$/i,'')}.html`:f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),3000);}
    function openModal(kind,id){getDraft();modal={kind,id};feedback='';renderApp();}
    app.addEventListener('paste',e=>{if(!e.target.closest('[data-mx-editor]'))return;e.preventDefault();const html=e.clipboardData?.getData('text/html');if(html)document.execCommand('insertHTML',false,cleanHTML(html));else document.execCommand('insertText',false,e.clipboardData?.getData('text/plain')||'');getDraft();});
    app.addEventListener('pointerdown',e=>{if(e.target.closest('[data-mx-format]'))e.preventDefault();});
    app.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b||!b.closest('.mx-document-screen'))return;
      const d=b.dataset;
      if(d.mxFolder!==undefined){openFolder(d.mxFolder);return;}
      if(d.mxExpand!==undefined){getDraft();expanded.has(d.mxExpand)?expanded.delete(d.mxExpand):expanded.add(d.mxExpand);renderApp();return;}
      if(d.mxView){getDraft();view=d.mxView;renderApp();return;}
      if(d.mxFile){getDraft();selected=d.mxFile;renderApp();revealFile();return;}
      if(d.mxClose!==undefined){getDraft();selected=null;renderApp();return;}
      if(d.mxNewFolder!==undefined){openModal('folder');return;}
      if(d.mxNewNote!==undefined){openModal('note');return;}
      if(d.mxUpload!==undefined){app.querySelector('[data-mx-file-input]')?.click();return;}
      if(d.mxSaveNote!==undefined){saveNote();return;}
      if(d.mxFormat){format(d.mxFormat);return;}
      if(d.mxRenameFile!==undefined){openModal('rename-file');return;}
      if(d.mxMoveFile!==undefined){openModal('move-file');return;}
      if(d.mxAssociate!==undefined){openModal('associate');return;}
      if(d.mxFolderActions){openModal('folder-actions',d.mxFolderActions);return;}
      if(d.mxDownload!==undefined){download();return;}
      if(d.mxTrashFile!==undefined){const f=file(selected);if(f){getDraft();f.originalFolder=f.folder;f.folder=TRASH;f.updated=today();selected=null;feedback='Fichier placé dans la corbeille.';persist();renderApp();}return;}
      if(d.mxRestore!==undefined){const f=file(selected);if(f){f.folder=(F(f.originalFolder)||f.originalFolder===ROOT)?f.originalFolder:ROOT;delete f.originalFolder;selected=null;feedback='Fichier restauré.';persist();renderApp();}return;}
      if(d.mxCancel!==undefined){modal=null;renderApp();return;}
      if(d.mxDeleteFolder){const id=d.mxDeleteFolder;if(children(id).length||data.files.some(f=>f.folder===id)){feedback='Ce dossier n’est pas vide. Déplacez son contenu avant de le supprimer.';modal=null;renderApp();return;}data.folders=data.folders.filter(f=>f.id!==id);if(folder===id)folder=root();modal=null;feedback='Dossier supprimé.';persist();renderApp();}
    });
    app.addEventListener('submit',e=>{
      const form=e.target.closest('[data-mx-form]');if(!form)return;e.preventDefault();const kind=form.dataset.mxForm,fd=new FormData(form),name=String(fd.get('name')||'').trim(),target=destination(),f=file(selected);
      if(kind==='folder'&&name){const id=uid();data.folders.push({id,name,parent:target});expanded.add(target);folder=id;expanded.add(id);selected=null;feedback='Dossier créé.';}
      if(kind==='note'&&name){const id=uid();data.files.push({id,folder:target,name,kind:'note',format:'Texte',people:autoPeople(target),body:'<p><br></p>',updated:today()});folder=target;selected=id;feedback='Texte créé.';}
      if(kind==='rename-file'&&f&&name){f.name=name;f.updated=today();feedback='Fichier renommé.';}
      if(kind==='move-file'&&f){const dest=String(fd.get('destination'));if(dest===ROOT||F(dest)){f.people=linkedPeople(f);f.folder=dest;f.updated=today();feedback='Fichier déplacé.';selected=null;}}
      if(kind==='associate'&&f){f.people=fd.getAll('people').map(Number).filter(x=>Number.isInteger(x)&&people[x]);f.updated=today();feedback='Associations mises à jour.';}
      if(kind==='folder-actions'){const t=F(modal?.id);if(t){const dest=String(fd.get('destination'));if(name)t.name=name;if(dest!==t.id&&!path(dest).includes(t.id)&&(dest===ROOT||F(dest))&&!Number.isInteger(t.person))t.parent=dest;feedback='Dossier modifié.';}}
      modal=null;persist();renderApp();if(kind==='note')revealFile();
    });
    app.addEventListener('input',e=>{if(e.target.hasAttribute('data-mx-search')){getDraft();search=e.target.value;const pos=e.target.selectionStart;renderApp();const input=app.querySelector('[data-mx-search]');input?.focus();input?.setSelectionRange(pos,pos);}else if(e.target.closest('[data-mx-editor]')||e.target.hasAttribute('data-mx-note-name'))getDraft();});
    app.addEventListener('change',e=>{if(e.target.hasAttribute('data-mx-file-input'))upload(e.target.files);else if(e.target.hasAttribute('data-mx-person-filter')){getDraft();personFilter=e.target.value;renderApp();}else if(e.target.hasAttribute('data-mx-sort')){getDraft();sort=e.target.value;renderApp();}});
    app.addEventListener('dragover',e=>{const drop=e.target.closest('[data-mx-drop]');if(drop){e.preventDefault();drop.classList.add('dragover');}});
    app.addEventListener('dragleave',e=>e.target.closest('[data-mx-drop]')?.classList.remove('dragover'));
    app.addEventListener('drop',e=>{if(e.target.closest('[data-mx-drop]')){e.preventDefault();upload(e.dataTransfer.files);}});
    return {render,syncPeople,reset(){getDraft();selected=null;modal=null;feedback='';},inspect(){return clone(data);}};
  }
  return {create};
})();
