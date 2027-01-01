window.V4suivi = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = V4ui.I;
  const STATUTS = { a_faire: 'À faire', en_cours: 'En cours', fait: 'Terminé' };
  const TEINTES = { a_faire: 'orange', en_cours: 'purple', fait: 'green' };
  const NOMS = { dossier: 'dossier de recherche', piste: 'piste', tache: 'tâche' };
  let fiche = null, erreur = '', faites = false, menu = null, traine = null, redessiner = () => {}, vueCourante = null, choisi = null, requete = '', arbreMobile = false;
  let ouvrirDocumentsApresCreation=false, allerDocuments=()=>{};
  const memoires = new Map();
  const cleMemoire = vue => `jigo-suivi-ouvert-${V4.compteId ?? V4.compte ?? 'visiteur'}-${vue}`;
  function memoire(vue = vueCourante) {
    const cle = cleMemoire(vue);
    if (!memoires.has(cle)) {
      let val = {};
      try { val = JSON.parse(sessionStorage.getItem(cle) || '{}') ?? {}; } catch { /* sans stockage */ }
      memoires.set(cle, typeof val === 'object' && !Array.isArray(val) ? val : {});
    }
    return memoires.get(cle);
  }
  function memoriser(cle, ouvert, vue = vueCourante) {
    const val = memoire(vue); val[cle] = ouvert;
    try { sessionStorage.setItem(cleMemoire(vue), JSON.stringify(val)); } catch { /* sans stockage */ }
  }
  const cleDossier = id => `d-${id}`;
  const ouvert = (cle, defaut = false) => Object.hasOwn(memoire(), cle) ? memoire()[cle] === true : defaut;
  const ouvrirDossier = id => { if (!id) return; for (const vue of ['tasks','research']) memoriser(cleDossier(id), true, vue); };
  function garderChoix(id) { choisi = id; const val=memoire();val.selection=id;try{sessionStorage.setItem(cleMemoire(vueCourante),JSON.stringify(val));}catch{/* sans stockage */} }
  const estBureau = () => matchMedia('(min-width:901px)').matches;



  const nom = i => `${V4.personnes[i].first} ${V4.personnes[i].last}`.trim();
  const place = id => V4.ids.indexOf(id);
  const personne = id => (place(id) >= 0 ? nom(place(id)) : '');
  const tous = genre => V4.suivi.filter(x => x.genre === genre);
  const un = id => V4.suivi.find(x => String(x.id) === String(id));
  const jour = d => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const bouton = V4ui.bouton;
  const nouveau = (genre, texte, parent = '', fort = false) => (V4.ecriture ? bouton(texte, 'plus', `data-sv-nouveau="${genre}" data-parent="${parent}"`, fort) : '');
  const titre = (t, sous, actions) => `<div class="jg-titlebar"><div><div class="jg-pagetitle">${t}</div><div class="jg-caption">${sous}</div></div><div class="jg-toolbar-group">${actions}</div></div>`;
  const vide = t => `<div class="jg-empty">${t}</div>`;

  // ── Les lignes : des tâches, des pistes, et les suggestions tirées de l'arbre ──
  const cle = x => (x.id ? String(x.id) : `s${x.rang}`);
  /** Une suggestion se manie comme une tâche ; elle n'est enregistrée qu'au premier geste. */
  const suggestion = (p, rang) => ({ rang, genre: 'tache', titre: p.titre, details: '', statut: 'a_faire', parent_id: null, personne: p.personne, echeance: null, source: p });
  const suggestions = () => {
    const deja = new Set(tous('tache').map(x => `${x.titre}|${x.personne}`));
    return V4.propositions.map(suggestion).filter(x => !deja.has(`${x.titre}|${x.personne}`));
  };
  const trouver = k => (k[0] === 's' ? suggestion(V4.propositions[k.slice(1)], Number(k.slice(1))) : un(k));
  const dossierDe = x => (x.parent_id && un(x.parent_id)?.genre === 'dossier' ? un(x.parent_id) : null);
  const action = (texte, icone, attrs, danger = false) => JigoUI.button(`type="button" role="menuitem" class="${danger ? 'danger' : ''}" ${attrs}`, `${I(icone)}<span>${esc(texte)}</span>`);
  function points(x) {
    if (!V4.ecriture) return '';
    const k = cle(x);
    const vers = x.genre === 'dossier' ? [] : [...tous('dossier').filter(d => d !== dossierDe(x)).map(d => [d.id, d.titre]), ...(dossierDe(x) ? [['', 'Sans dossier']] : [])];
    return `<span class="sv-actions">${JigoUI.button(`type="button" class="mx-points" data-sv-menu="${k}" aria-label="Actions pour ${esc(x.titre)}" aria-haspopup="menu" aria-expanded="${menu === k}"`, String(I('more')))}${menu === k ? `<div class="mx-pop" role="menu">
      ${action('Modifier', 'pencil', `data-sv-ouvrir="${k}"`)}
      ${vers.map(([id, t]) => action(id ? `Ranger dans « ${t} »` : 'Sortir du dossier', 'folder-input', `data-sv-ranger="${k}" data-vers="${id}"`)).join('')}
      ${action('Supprimer', 'trash-2', `data-sv-jeter="${k}"`, true)}</div>` : ''}</span>`;
  }

  /** La coche, le titre (qui ouvre la modification), les repères, la personne et « ⋯ ». */
  function ligne(x) {
    const k = cle(x), retard = x.echeance && x.statut !== 'fait' && x.echeance < new Date().toISOString().slice(0, 10);
    const reperes = [x.source ? `Suggestion · ${x.source.qui}` : '', x.echeance && `${retard ? 'En retard · ' : ''}${jour(x.echeance)}`, x.details?.split('\n')[0]].filter(Boolean);
    const i = place(x.personne);
    return `<div class="sv-ligne ${x.genre==='tache' && x.statut === 'fait' ? 'faite' : ''}" ${V4.ecriture ? `draggable="true" data-sv-glisser="${k}"` : ''}>
      ${x.genre==='tache'? JigoUI.button(`type="button" class="sv-coche" role="checkbox" aria-checked="${x.statut === 'fait'}" aria-label="Terminé : ${esc(x.titre)}" data-sv-cocher="${k}" ${V4.ecriture ? '' : 'disabled'}`, String(x.statut === 'fait' ? I('check') : '')) : `<span class="sv-piste-icone" aria-hidden="true">${I('folder-search')}</span>`}
      ${JigoUI.button(`type="button" class="sv-texte" data-sv-ouvrir="${k}"`, `<b>${esc(x.titre)}</b>${reperes.length ? `<small class="${retard ? 'retard' : ''}">${esc(reperes.join(' · '))}</small>` : ''}`)}
      ${i >= 0 ? JigoUI.button(`type="button" class="sv-personne" data-person="${i}" title="Ouvrir sa fiche"`, `${I('user')}<span>${esc(nom(i))}</span>`) : ''}
      ${x.genre === 'piste' || x.statut === 'en_cours' ? `<span class="jg-status ${TEINTES[x.statut]}">${x.genre === 'piste' ? 'Piste · ' : ''}${STATUTS[x.statut]}</span>` : ''}${points(x)}</div>`;
  }

  /** Deux vues du même suivi : dossiers/pistes et tâches cochables.
   * Le classement par dossier est commun ; aucun élément n'est dupliqué. */
  const compte = (n, singulier, pluriel) => `${n} ${n === 1 ? singulier : pluriel}`;
  const actifs = genre => tous(genre).filter(x=>x.statut!=='ignore');
  const enfants = (id,genre) => V4.suivi.filter(x=>x.statut!=='ignore'&&String(x.parent_id)===String(id)&&(!genre||x.genre===genre));
  const nonRanges = () => V4.suivi.filter(x=>x.genre!=='dossier'&&x.statut!=='ignore'&&!dossierDe(x));
  const titreDossier=d=>d.titre;
  const racine = 'root';
  const vueTaches=()=>vueCourante==='tasks';
  const genreVue=()=>vueTaches()?'tache':'piste';
  const titreVue=()=>vueTaches()?'Tâches':'Pistes de recherche';
  const dossiersTries=()=>tous('dossier').filter(d=>d.statut!=='ignore').slice().sort((a,b)=>a.titre.localeCompare(b.titre,'fr',{numeric:true}));
  // Les anciens liens p-ID/t-ID restent lisibles après la séparation.
  function normaliser(id) {
    if(/^([pt])-(\d+)$/.test(id??''))return 'd-'+id.slice(2);
    return id;
  }
  function noeud(id) {
    const genre=genreVue(),taches=vueTaches(),dossiers=dossiersTries().map(d=>cleDossier(d.id));
    if(id===racine)return {nom:titreVue(),icone:taches?'list-todo':'folder-open',sous:[...(taches?['all-tasks']:['all-pistes']),...dossiers,'libres',...(taches&&suggestions().length?['suggestions']:[])]};
    if(id==='all-tasks'&&taches)return {nom:'Toutes les tâches',icone:'list-todo',lignes:actifs('tache'),type:'tache'};
    if(id==='all-pistes'&&!taches)return {nom:'Toutes les pistes',icone:'folder-search',lignes:actifs('piste'),type:'piste'};
    if(id==='libres')return {nom:'Sans dossier',icone:'folder',lignes:nonRanges().filter(x=>x.genre===genre),type:genre,depot:''};
    if(id==='suggestions'&&taches)return {nom:'Suggestions de l’arbre',icone:'list-todo',lignes:suggestions(),type:'suggestion'};
    const m=/^d-(\d+)$/.exec(id??'');if(!m)return null;
    const d=un(m[1]);if(!d||d.genre!=='dossier'||d.statut==='ignore')return null;
    return {nom:titreDossier(d),icone:'folder',d,lignes:enfants(d.id,genre),type:genre,depot:String(d.id)};
  }
  function navigation(id,fermerMobile=true) {
    if(!noeud(id))return;
    if(id!==choisi){requete='';faites=false;}
    const v=noeud(id);if(v.d)ouvrirDossier(v.d.id);
    memoriser(racine,true);garderChoix(id);
    if(fermerMobile&&!estBureau())arbreMobile=false;
  }
  function arbreLigne(id,niveau=0) {
    const n=noeud(id);if(!n)return '';
    const branches=n.sous??[],o=ouvert(id,id===racine||id===cleDossier(tous('dossier')[0]?.id));
    const k=esc(id),estActif=choisi===id;
    const aria=estActif?'aria-current="location"':'';
    const depot=n.depot===undefined?'':`data-sv-depot="${esc(n.depot)}"`;
    const c=n.lignes?.length;
    return `<div class="mx-tree-node" data-depth="${Math.min(12,niveau)}"><div class="mx-tree-row ${estActif?'active':''}" ${depot}>
      ${branches.length?JigoUI.button(`type="button" class="mx-expand" data-sv-expand="${k}" aria-label="${o?'Replier':'Déplier'} ${esc(n.nom)}" aria-expanded="${o}"`, String(I(o?'chevron-down':'chevron-right'))):'<span class="mx-expand-space"></span>'}
      ${JigoUI.button(`type="button" class="mx-tree-folder" data-sv-nav="${k}" ${aria}`, `${I(branches.length&&o?'folder-open':n.icone)}<span>${esc(n.nom)}</span>${c!==undefined?`<small class="sv-compteur">${c}</small>`:''}`)}
      </div>${o?branches.map(x=>arbreLigne(x,niveau+1)).join(''):''}</div>`;
  }
  function arborescence() {
    const n=noeud(choisi)??noeud(racine);
    return `<aside class="mx-sidebar sv-explorer-sidebar"><details class="sv-explorer-tree" ${estBureau()||arbreMobile?'open':''}>
      <summary>${I('folder-open')}<b>${esc(n.nom)}</b>${I('chevron-down')}</summary>
      <div class="mx-tree-title"><span>ARBORESCENCE</span>${V4.ecriture?V4ui.icone('Créer un dossier','folder-plus','data-sv-nouveau="dossier"'):''}</div>
      <div class="mx-tree-content">${arbreLigne(racine)}</div></details></aside>`;
  }
  function chemin(n) {
    const seg=[['root',titreVue()]];
    if(n.d)seg.push([cleDossier(n.d.id),n.d.titre]);
    if(choisi!=='root'&&(!n.d||choisi!==cleDossier(n.d.id)))seg.push([choisi,n.nom]);
    return seg.map(([id,nom],i)=>i===seg.length-1?`<b aria-current="location">${esc(nom)}</b>`:`${JigoUI.button(`type="button" data-sv-nav="${esc(id)}"`, String(esc(nom)))}${I('chevron-right')}`).join('');
  }
  const correspond=x=>!requete||V4contient([x.titre,x.details,personne(x.personne),STATUTS[x.statut],dossierDe(x)?.titre].filter(Boolean).join(' '),requete);
  function carteDossier(d) {
    const p=enfants(d.id,'piste').length,t=enfants(d.id,'tache').length;
    return `<div class="sv-dossier-ligne" data-sv-depot="${d.id}">${JigoUI.button(`type="button" class="sv-carpeta" data-sv-nav="${cleDossier(d.id)}"`, `${I('folder')}<span><b>${esc(d.titre)}</b><small>${esc([personne(d.personne),vueTaches()?compte(t,'tâche','tâches'):compte(p,'piste','pistes')].filter(Boolean).join(' · '))}</small></span>${I('chevron-right')}`)}${points(d)}</div>`;
  }
  function listes(n) {
    if(choisi===racine&&!requete){const dossiers=dossiersTries();return `<div data-resultats><div class="mx-list-heading"><strong>Dossiers</strong><span>${compte(dossiers.length,'dossier','dossiers')}</span></div>${dossiers.map(carteDossier).join('')||vide('Aucun dossier. Créez-en un pour chaque question à résoudre.')}</div>`;}
    const dossiers=choisi===racine?dossiersTries().filter(correspond):[];
    let lignes=choisi===racine?actifs(genreVue()):n.lignes??[];
    if(n.type==='tache')lignes=lignes.filter(x=>(x.statut==='fait')===faites);
    lignes=lignes.filter(correspond).sort((a,b)=>(a.echeance||'9999').localeCompare(b.echeance||'9999'));
    return `<div data-resultats><div class="mx-list-heading"><strong>Contenu</strong><span>${dossiers.length?compte(dossiers.length,'dossier','dossiers')+' · ':''}${compte(lignes.length,'élément','éléments')}</span></div>
      ${dossiers.map(carteDossier).join('')}${lignes.map(ligne).join('')}${!lignes.length&&!dossiers.length?'<div class="mx-empty">'+I('folder-open')+'<b>'+(requete?'Aucun résultat':'Ce dossier est vide')+'</b><span>'+(requete?'Modifiez votre recherche.':(vueTaches()?'Ajoutez une tâche.':'Ajoutez une piste.'))+'</span></div>':''}</div>`;
  }
  function explorer() {
    const n=noeud(choisi)??noeud(racine);
    const parent=n.d?.id??'';
    const actionDossier=nouveau('dossier','Dossier'), actionPiste=nouveau('piste','Piste',parent), actionTache=nouveau('tache','Tâche',parent,true);
    const total=actifs('tache'), nTaches=n.type==='tache'?n.lignes:total;
    const onglet=(v,t,m)=>JigoUI.button(`type="button" class="jg-button ${faites===v?'sv-actif':''}" aria-pressed="${faites===v}" data-sv-faites="${v?1:''}"`, `${t} (${m})`);
    return `<div class="mx-document-screen sv-explorer"><div class="jg-titlebar"><div><div class="jg-pagetitle">${titreVue()}</div><div class="jg-caption">${vueTaches()?'Organisez et cochez vos tâches par dossier.':'Organisez vos hypothèses et pistes de recherche.'}</div></div></div>
      <div class="mx-actions-bar"><div class="mx-actions-left">${actionDossier}${vueTaches()?actionTache:actionPiste}${!vueTaches()&&n.d?bouton('Documents du dossier','folder-open',`data-dossier-docs="${n.d.id}"`):''}</div></div>
      <div class="mx-workspace sv-explorer-workspace">${arborescence()}<main class="mx-main sv-explorer-main" ${n.depot===undefined?'':`data-sv-depot="${esc(n.depot)}"`}>
        <div class="mx-breadcrumb"><div>${chemin(n)}</div>${n.d&&choisi===cleDossier(n.d.id)?points(n.d):''}</div>
        <div class="sv-explorer-toolbar">${JigoUI.label("class=\"jg-input\" aria-label=\"Rechercher dans les recherches\"", `${I('search')}${JigoUI.input(`type="search" data-sv-recherche autocomplete="off" placeholder="Rechercher dans ce dossier…" value="${esc(requete)}"`)}`)}
          ${n.type==='tache'?`<div class="sv-filtre-taches">${onglet(false,'À faire',nTaches.filter(x=>x.statut!=='fait').length)}${onglet(true,'Terminées',nTaches.filter(x=>x.statut==='fait').length)}</div>`:''}</div>
        ${n.d&&choisi===cleDossier(n.d.id)&&n.d.details?`<p class="sv-details">${esc(n.d.details)}</p>`:''}
        ${choisi==='suggestions'?'<p class="sv-details">Suggestions automatiques : elles deviennent de vraies tâches seulement si vous les reprenez.</p>':''}${listes(n)}
        ${!vueTaches()&&V4.ecriture&&(n.d||choisi===racine)?V4entourage.page(n.d?{dossier:Number(n.d.id),personne:n.d.personne??null}:{tout:true}):''}
        ${n.d&&V4.ecriture?`<div class="sv-pied">${vueTaches()?nouveau('tache','Tâche',parent):nouveau('piste','Piste',parent)}</div>`:''}
      </main></div></div>`;
  }

  function fenetre() {
    if (!fiche) return '';
    const x = fiche, neuf = !x.id && !x.source, champ = V4.ecriture ? '' : 'disabled';
    const choix = (liste, choisi) => liste.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(choisi ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('');
    const titreFenetre = neuf ? `${x.genre === 'dossier' ? 'Nouveau' : 'Nouvelle'} ${NOMS[x.genre]}` : NOMS[x.genre].replace(/^./, c => c.toUpperCase());
    return V4ui.fenetre({ titre: titreFenetre, fermer: 'data-sv-fermer', formulaire: 'data-sv-form', corps: `
      ${JigoUI.label("", `Intitulé${JigoUI.input(`name="titre" maxlength="200" required value="${esc(x.titre)}" ${champ}`)}`)}
      ${JigoUI.label("", `Notes${JigoUI.textarea(`name="details" rows="4" maxlength="5000" ${champ}`, String(esc(x.details)))}`)}
      ${x.genre === 'dossier' ? '' : JigoUI.label("", `Dossier${JigoUI.select(`name="parent" ${champ}`, String(choix([['', 'Sans dossier'], ...tous('dossier').map(d => [d.id, d.titre])], x.parent_id)))}`)}
      <div class="sv-champ">Personne concernée${V4choix.champ({ choisie: x.personne, identifiant: true, attrs: 'name="personne"', desactive: !V4.ecriture })}</div>
      ${JigoUI.label("", `État${JigoUI.select(`name="statut" ${champ}`, String(choix(Object.entries(STATUTS), x.statut)))}`)}
      ${x.genre === 'tache' ? JigoUI.label("", `Échéance${JigoUI.input(`type="date" name="echeance" value="${esc(x.echeance)}" ${champ}`)}`) : ''}
      ${erreur ? `<p class="pf-erreur" role="alert">${esc(erreur)}</p>` : ''}`,
      actions: `${!neuf && V4.ecriture ? bouton('Supprimer', 'trash-2', 'data-sv-supprimer', 'danger') : ''}${bouton('Fermer', 'x', 'data-sv-fermer')}${V4.ecriture ? bouton('Enregistrer', 'check', 'type="submit"', true) : ''}` });
  }

  /** Une ou plusieurs écritures ; la fenêtre reste ouverte si le serveur refuse. */
  async function ecrire(...elements) {
    menu = null;
    const anciens = new Set(tous('dossier').map(x=>String(x.id)));
    const {erreur:e,avertissement}=await V4api.suivi(elements.length===1?elements[0]:elements);
    erreur=e??avertissement??'';
    if (!e&&!avertissement) {
      const nouveauDossier=tous('dossier').find(d=>!anciens.has(String(d.id)));
      if(ouvrirDocumentsApresCreation&&nouveauDossier){fiche=null;ouvrirDocumentsApresCreation=false;allerDocuments(nouveauDossier.id);return;}
      for(const d of tous('dossier'))if(!anciens.has(String(d.id))){ouvrirDossier(d.id);navigation(cleDossier(d.id),false);}
      for(const x of elements) {
        if(x.action==='creer'&&x.genre!=='dossier') {
          if(x.parent&&choisi!==cleDossier(x.parent))navigation(cleDossier(x.parent),false);
          else if(!x.parent&&choisi!== 'all-tasks'&&choisi!== 'all-pistes')navigation('libres',false);
        }
        if(x.action==='supprimer'&&!noeud(choisi))navigation(racine,false);
      }
      fiche = null;
    }
    redessiner();
  }
  /** La trace qui empêche une suggestion reprise ou supprimée de revenir. */
  const ecarter = p => ({ action: 'creer', genre: 'tache', titre: p.titre, personne: p.personne, statut: 'ignore' });
  /** Change une ligne ; une suggestion devient alors une vraie tâche. */
  function changer(x, valeurs) {
    if (x.id) return ecrire({ action: 'modifier', id: x.id, ...valeurs });
    const { titre: t, personne: p, details, statut } = x;
    return ecrire(ecarter(x.source), { action: 'creer', genre: 'tache', titre: t, personne: p, details, statut, ...valeurs });
  }
  const jeter = x => {
    if (!confirm(`Supprimer « ${x.titre} » ?`)) { menu = null; return redessiner(); }
    return ecrire(x.id ? { action: 'supprimer', id: x.id } : ecarter(x.source));
  };
  const ouvrir = x => { fiche = x; erreur = ''; menu = null; redessiner(); };

  return {
    page: nomPage => { if(vueCourante!==nomPage){vueCourante=nomPage;choisi=normaliser(memoire().selection);requete='';faites=false;}if(!noeud(choisi))choisi=nomPage==='tasks'?'all-tasks':racine;return explorer(); },
    position: () => ({folder:choisi,doc:null}),
    aller(id,vue){vueCourante=vue;id=normaliser(id);choisi=noeud(id)?id:(vue==='tasks'?'all-tasks':racine);requete='';faites=false;},
    fenetre,
    ouvrirTache(id){const x=V4.suivi.find(v=>String(v.id)===String(id)&&v.genre==='tache');if(x)ouvrir({...x});},
    fermer() { ouvrirDocumentsApresCreation=false;fiche = null; erreur = ''; menu = null; vueCourante=null;choisi=null;requete=''; },
    brancher(app, rendre, aller, filtrer) {
      redessiner = rendre;allerDocuments=id=>aller('notes',{folder:'enquete-'+id});
      let bureau=estBureau();
      addEventListener('resize',()=>{const d=estBureau();if(d===bureau)return;bureau=d;const t=app.querySelector('.sv-explorer-tree');if(t)t.open=d||arbreMobile;});
      app.addEventListener('toggle',e=>{if(e.target.matches?.('.sv-explorer-tree')&&e.target.isConnected&&!estBureau())arbreMobile=e.target.open;},true);
      app.addEventListener('input',e=>{if(e.target.matches('[data-sv-recherche]')){requete=e.target.value;filtrer();}});
      app.addEventListener('click', e => {
        const b = e.target.closest('button'), d = b?.dataset;
        if (menu && !d?.svMenu && !e.target.closest('.sv-actions')) { menu = null; if (!b) redessiner(); }
        if (!b) return;
        if (d.svNav) { navigation(d.svNav);redessiner(); }
        else if(d.svExpand){memoriser(d.svExpand,b.getAttribute('aria-expanded')!=='true');redessiner();}
        else if (d.svNouveau) {
          if (d.svPage) aller(d.svPage);
          ouvrirDocumentsApresCreation=d.svDocuments!==undefined;                  // depuis le menu « Nouveau »
          ouvrir({ genre: d.svNouveau, titre: '', details: '', statut: 'a_faire', parent_id: d.parent || null, personne: null, echeance: null });
        } else if (d.svMenu) { menu = menu === d.svMenu ? null : d.svMenu; redessiner(); }
        else if (d.svOuvrir) ouvrir({ ...trouver(d.svOuvrir) });
        else if (d.svCocher) { const x = trouver(d.svCocher); if(x?.genre==='tache')changer(x, { statut: x.statut === 'fait' ? 'a_faire' : 'fait' }); }
        else if (d.svRanger) changer(trouver(d.svRanger), { parent: d.vers || null });
        else if (d.svJeter) jeter(trouver(d.svJeter));
        else if (d.svFaites !== undefined) { faites = Boolean(d.svFaites); redessiner(); }
        else if (b.hasAttribute('data-sv-fermer')) { ouvrirDocumentsApresCreation=false;fiche = null; redessiner(); }
        else if (b.hasAttribute('data-sv-supprimer')) jeter(fiche);
      });
      app.addEventListener('dragstart', e => { const n = e.target.closest?.('[data-sv-glisser]'); if (!n) return; traine = n.dataset.svGlisser; e.dataTransfer.setData('text/plain', trouver(traine).titre); e.dataTransfer.effectAllowed = 'move'; });
      app.addEventListener('dragend', () => { traine = null; });
      app.addEventListener('dragover', e => { const z = e.target.closest?.('[data-sv-depot]'); if (z && traine) { e.preventDefault(); z.classList.add('mx-survol'); } });
      app.addEventListener('dragleave', e => { const z = e.target.closest?.('[data-sv-depot]'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('mx-survol'); });
      app.addEventListener('drop', e => {
        const z = e.target.closest?.('[data-sv-depot]');
        if (!z || !traine) return;
        e.preventDefault();
        z.classList.remove('mx-survol');
        const x = trouver(traine), vers = z.dataset.svDepot;
        traine = null;
        if (String(dossierDe(x)?.id ?? '') !== vers) { ouvrirDossier(vers); changer(x, { parent: vers || null }); }
      });
      app.addEventListener('submit', e => {
        if (!e.target.matches('[data-sv-form]')) return;
        e.preventDefault();
        const valeurs = Object.fromEntries(new FormData(e.target));
        Object.assign(fiche, valeurs, { parent_id: valeurs.parent || null });   // gardé si le serveur refuse
        const element = { action: fiche.id ? 'modifier' : 'creer', id: fiche.id, genre: fiche.genre, ...valeurs };
        ecrire(...(fiche.source && !fiche.id ? [ecarter(fiche.source), element] : [element]));
      });
    },
  };
})();