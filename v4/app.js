/* Le chef d'orchestre : quel écran est affiché, et ce que font les boutons communs.
   Chaque écran se dessine dans son propre fichier. */
(() => {
  const app = document.getElementById('page');
  const { esc, I } = V4ui;
  /** Les écrans montrés dans un cadre (ecran.html) : le vrai arbre, la vraie carte. */
  const CADRES = { tree: 'arbre', places: 'carte', relatives: 'parente' };
  const DOCUMENTS = ['media', 'notes'];

  const S = { page: 'home', personId: null, get person(){ const i=V4.ids.indexOf(this.personId); return i<0?null:i; }, personTab: 'profile', menu: null, saisie: { menu: '', personnes: '' } };
  let requete='',categorie='all',limiteRecherche=12;
  const noms = [];                 // les fiches, partagées entre l'écran « Personnes » et la médiathèque
  const personnes = JigoPersons.create({ app, renderApp: () => render(), I, esc, names: noms, onOpen: ouvrirFiche, getCurrent: () => S.person, getTab: () => S.personTab, onNames: () => medias.syncPeople(), onTree: i => { V4cadres.localiser(V4.ids[i]); aller('tree'); } });
  const medias = JigoMedia.create({ app, renderApp: () => render(), filtrer: () => filtrer(), people: noms, I, esc });
  const surFiche = () => S.page === 'persons' && S.person !== null;
  const surDocuments = () => DOCUMENTS.includes(S.page) || surFiche() && DOCUMENTS.includes(S.personTab);
  const surSuivi = () => ['research','tasks'].includes(S.page);

  /* Ce qui était en cours sur un écran (saisie, fenêtre, sélection) ne le suit pas sur le suivant. */
  function fermerTout() {
    V4suivi.fermer();
    V4entourage.fermer();
    personnes.reset();
    medias.reset();
    V4listes.oublier();
    S.menu = null;
    S.creation = null;
    S.saisie = { menu: '', personnes: '' };
  }
  function aller(page,cible=null) {
    if(page==='account'&&!V4ui.autoriserSortie())return;
    fermerTout();
    const dossier=page==='sources'?'sources-catalogue':null;
    S.page = V4coque.existe(page) ? (dossier?'media':page) : 'home';
    if(S.page==='search'){requete='';categorie='all';limiteRecherche=12;}
    S.personId = null;S.personTab='profile';
    if(S.page==='notes'||S.page==='media')medias.aller(null,S.page==='notes',cible?.folder??dossier,cible?.doc??null);
    if(S.page==='research'&&cible?.folder)V4suivi.aller(cible.folder,'research');
    render();
    window.scrollTo(0, 0);
  }
  const dossierDocument=(tab,id)=>tab==='sources'?'sources-person-'+id:tab==='notes'?'person-'+id+':notes':null;
  function ouvrirFiche(i, tab='profile') {
    if(!Number.isInteger(i)||!V4.ids[i])return;
    fermerTout();
    const dossier=dossierDocument(tab,V4.ids[i]);
    Object.assign(S, { page: 'persons', personId: V4.ids[i], personTab: dossier?'media':tab });
    if(dossier)medias.aller(i,false,dossier,null);
    V4accueil.memoriser(V4.ids[i]);
    render();
    window.scrollTo(0, 0);
  }

  const histoire = V4historique(
    () => {
      const dossier = surSuivi() ? V4suivi.position() : surDocuments() ? medias.position(surFiche() ? S.person : null, S.page === 'notes' || surFiche() && S.personTab === 'notes') : { folder: null, doc: null };
      return { page: S.page, person: S.personId, tab: S.personTab, folder: dossier.folder, doc: dossier.doc, ...(S.page==='search'?{requete,categorie}: {}) };
    },
    v => {
      fermerTout();
      const legacyGlobal=v.page==='sources',dossier=legacyGlobal?'sources-catalogue':v.person&&dossierDocument(v.tab,v.person);
      const enquete=v.page==='notes'||v.page==='media'&&medias.estDossier(v.folder);
      Object.assign(S, { page: enquete?'notes':legacyGlobal?'media':v.page, personId: v.person, personTab: dossier&&v.person?'media':v.tab });
      if(v.page==='search'){requete=v.requete||'';categorie=v.categorie||'all';limiteRecherche=12;}
      if(surSuivi())V4suivi.aller(v.folder,v.page);
      else medias.aller(S.person,enquete,dossier||v.folder,v.doc);
      render();
    },
  );
  const marquerMenu = V4coque.menuTelephone(aller);

  function contenu() {
    if (S.page === 'home') return V4accueil.page();
    if (S.page === 'search') return V4recherche.page(requete,categorie,limiteRecherche);
    if (S.page === 'media') return medias.render(null, false);
    if (S.page === 'notes') return medias.render(null, true);
    if (S.page === 'persons') {
      if(S.personId!==null&&S.person===null)return `<div class="jg-empty" role="status">Cette fiche n’existe plus dans l’arbre. <button type="button" data-page="persons">Retour aux personnes</button></div>`;
      if (S.person === null) return (S.creation?'<div class="pf-feedback" role="status">Choisissez une personne pour '+({union:'ajouter une union',source:'ajouter une source et sa citation',event:'ajouter un événement et sa source'}[S.creation])+'. <button type="button" data-cancel-creation>Annuler</button></div>':'')+personnes.list(S.saisie.personnes);
      return personnes.render(S.person, S.personTab) + (S.personTab==='media'&&V4.ecriture?V4entourage.medias(V4.ids[S.person]):'') + (DOCUMENTS.includes(S.personTab) ? medias.render(S.person, S.personTab === 'notes') : '');
    }
    if (V4coque.GESTION.includes(S.page)) return `<div data-v4-cadre="gestion-${S.page}"></div>`;
    if (S.page in CADRES) return `<div data-v4-cadre="${CADRES[S.page]}"></div>`;
    if (S.page === 'research' || S.page === 'tasks') return V4suivi.page(S.page);
    return V4listes.page(S.page);
  }

  const ecran = () => medias.pageEdition()?medias.rendreEdition():`<div class="jg-shell">${V4coque.barreLaterale(S.page)}<main class="jg-main">${V4coque.barreDuHaut(S.page,S.menu)}
    <div class="jg-content">${V4coque.ongletsEspace(S.page,surFiche())}${contenu()}<div class="jg-footer"><span>JigoGen · ${esc(V4.famille)}</span><span>${V4.ecriture ? 'Espace personnel' : 'Lecture seule'}</span></div></div></main></div>
    ${V4coque.menu(S.menu, S.saisie.menu)}${personnes.form()}${V4suivi.fenetre()}${V4entourage.fenetre()}${V4listes.fenetre()}`;

  function render() {
    const focus=V4ui.capturerFocus(), scrollAvant=window.scrollY, entourageAvant=V4entourage.avantRendu();
    app.classList.toggle('jg-cadre-actif',S.page in CADRES);
    app.classList.toggle('jg-document-mode', DOCUMENTS.includes(S.page) || surFiche() || surSuivi());
    const edition=medias.pageEdition();
    const enteteMobile=document.getElementById('jigo-mobile-header');if(enteteMobile)enteteMobile.hidden=edition;
    app.innerHTML = ecran();
    V4entourage.apresRendu(entourageAvant);
    histoire.noter(scrollAvant);
    V4icones.poser(app);
    V4cadres.apres(app);
    marquerMenu(S.page);
    V4ui.restaurerFocus(focus);
  }

  /* Pendant qu'on tape, seuls les résultats changent. Le champ n'est jamais recréé :
     le clavier, le collage et les propositions du téléphone restent en place. */
  function filtrer() {
    const neuf = document.createElement('template');
    neuf.innerHTML = ecran();
    const zones = neuf.content.querySelectorAll('[data-resultats]');
    app.querySelectorAll('[data-resultats]').forEach((zone, i) => { if (zones[i]) zone.replaceWith(zones[i]); });
    V4icones.poser(app);
  }

  /* Les boutons communs ; ceux d'un écran sont écoutés par son fichier. */
  app.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if(b.hasAttribute('data-menu-fermer')){S.menu=null;render();return;}
    // Une commande du menu de création transférée à Suivi doit aussi fermer
    // le menu ; sinon il reste au-dessus de la nouvelle page.
    if(S.menu&&b.closest('.jg-menu')&&d.svNouveau)S.menu=null;
    if (b.hasAttribute('data-retour')) { if(S.menu){S.menu=null;render();return;}if(V4nav.fermerDerniere()||V4cadres.fermerFenetre()||(surDocuments()&&medias.fermerDocument()))return;if (!histoire.reculer()) aller(surFiche() ? 'persons' : 'home'); }
    else if (d.personTab) {
      personnes.reset(); medias.reset(); V4entourage.fermer();
      const dossier=dossierDocument(d.personTab,S.personId);
      S.personTab=dossier?'media':d.personTab;
      if(dossier)medias.aller(S.person,false,dossier,null);
      render();
    }
    else if (b.hasAttribute('data-espaces')) {V4espaces.ouvrir();}
    else if (b.hasAttribute('data-v4-sortir')) {if(V4ui.autoriserSortie())window.V4sortir().catch(e=>alert(e.message));}
    else if (b.hasAttribute('data-recherche-ouvrir')) {
      const q=S.saisie.menu;aller('search');requete=q;histoire.actualiser();render();app.querySelector('[data-recherche=globale]')?.focus();
    }
    else if(d.rechercheType!==undefined){categorie=d.rechercheType;limiteRecherche=12;histoire.actualiser();render();}
    else if(d.recherchePlus!==undefined){categorie=d.recherchePlus;limiteRecherche+=16;histoire.actualiser();render();}
    else if(d.accTache!==undefined){aller('tasks');V4suivi.ouvrirTache(d.accTache);}
    else if (d.globalAct!==undefined) { const i=Number(d.globalAct); aller('acts'); V4listes.ouvrirDirect(i); render(); }
    else if(d.dossierDocs!==undefined){aller('notes',{folder:'enquete-'+d.dossierDocs});}
    else if(d.dossierPistes!==undefined){aller('research',{folder:'d-'+d.dossierPistes});}
    else if (d.globalMedia!==undefined) { const doc=V4.fichiers.find(f=>f.id===d.globalMedia);if(doc)aller(medias.estDocumentDossier(doc.id)?'notes':'media',{folder:doc.folder,doc:doc.id}); }
    else if(d.globalSource!==undefined){const doc=V4.fichiers.find(f=>f.source===d.globalSource),enquete=medias.estDocumentDossier(doc?.id);aller(enquete?'notes':'media',{folder:doc?.folder||'sources-catalogue'});V4listes.ouvrirSource(d.globalSource);render();}
    else if (d.globalFamily!==undefined) { aller('families'); V4listes.ouvrirFamille(d.globalFamily);render(); }
    else if (d.personSource!==undefined) {
      if(!surFiche()||S.person!==Number(d.personSource)||S.personTab!=='media')ouvrirFiche(Number(d.personSource),'sources');
      // La citation remplace la consultation du catalogue, y compris si la
      // personne et son dossier sont déjà ouverts. Un seul dialogue actif.
      V4listes.fermerFenetre();
      personnes.source(d.source);
    }
    else if (d.person !== undefined) {
      const action=S.creation;
      ouvrirFiche(Number(d.person));
      if(action)personnes.action(action);
    }
    else if (d.createAction&&V4.ecriture) {
      if(surFiche()){S.menu=null;personnes.action(d.createAction);}
      else{aller('persons');S.creation=d.createAction;render();}
    }
    else if (d.createMedia&&V4.ecriture) { aller('media'); medias.action(d.createMedia); }
    else if (b.hasAttribute('data-cancel-creation')) { S.creation=null;render(); }
    else if (b.hasAttribute('data-create-person')) { aller('persons'); personnes.add(); }
    else if (b.hasAttribute('data-create-entourage')&&V4.ecriture) { aller('persons'); personnes.add('entourage'); }
    else if (d.page) aller(d.page);
    else if (d.menu) { S.menu = S.menu === d.menu ? null : d.menu; S.saisie.menu = ''; render(); if (S.menu === 'recherche') app.querySelector('[data-global]').focus(); }
    else if (d.choisirTheme) { window.theme.choisir(d.choisirTheme); S.menu = null; render(); V4cadres.theme(); }
    else if (V4listes.clic(b)) render();
  });
  document.addEventListener('click',e=>{
    if(S.menu&&!e.target.closest?.('.jg-menu,[data-menu]')){S.menu=null;render();}
  });
  app.addEventListener('submit',e=>{
    const f=e.target.closest('[data-accueil-recherche]');if(!f)return;
    e.preventDefault();const q=String(new FormData(f).get('q')||'').trim();
    aller('search');requete=q;histoire.actualiser();render();app.querySelector('[data-recherche=globale]')?.focus();
  });
  app.addEventListener('change',e=>{if(e.target.matches('[data-type-acte]')){V4listes.filtrerType(e.target.value);render();}});
  app.addEventListener('input', e => {
    const champ = e.target.dataset.recherche;
    if (champ === undefined) return;
    if (champ === 'menu') S.saisie.menu = e.target.value;
    else if (champ === 'globale') {requete=e.target.value;limiteRecherche=12;histoire.actualiser();}
    else if (champ === 'personnes') S.saisie.personnes = e.target.value;
    else if (champ === 'liste') V4listes.chercher(e.target.value);
    else return;                       // la médiathèque écoute le sien
    filtrer();
  });
  addEventListener('keydown', e => {
    if(e.defaultPrevented)return;
    if(document.querySelector('.jg-modal,[role=dialog][aria-modal=true],dialog[open]')){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k')e.preventDefault();return;}
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      S.menu = 'recherche';
      render();
      app.querySelector('[data-global]').focus();
    } else if (e.key === 'Escape' && S.menu) { S.menu = null; render(); }
  });
  addEventListener('v4-avant-relecture', e => { medias.avantRelecture(e.detail?.anciensIds); });
  addEventListener('v4-relu', e => { personnes.refresh(); personnes.bloquerRelecture(); medias.bloquerRelecture(); medias.apresRelecture(e.detail?.anciensIds); });

  V4entourage.brancher(app,()=>render());
  V4suivi.brancher(app, () => render(), aller, filtrer);
  window.V4redessiner = () => { if(!personnes.bloquerRelecture()&&!medias.bloquerRelecture())render(); };
  window.V4sessionTerminee = () => { V4ui.finSession();V4accueil.effacerRecents();medias.effacerBrouillons();document.getElementById('jigo').replaceChildren();V4cadres.vider();location.replace(location.pathname); };
  addEventListener('v4-session-invalide',()=>{window.V4sessionTerminee();});
  addEventListener('pageshow', e=>{if(e.persisted)location.reload();});
  window.V4aller = aller;
  window.V4personne = window.V4ouvrir = ouvrirFiche;
  window.V4courante = () => (S.page === 'persons' ? S.person : null);

  // La normalisation de l’historique efface les paramètres ponctuels.
  const premiereFiche = new URLSearchParams(location.hash.slice(1)).get('nouveau')==='1';
  histoire.reprendre();
  render();
  if(V4.ecriture&&premiereFiche) { aller('persons'); personnes.add(); }
})();
