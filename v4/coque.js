/* La coquille : la liste des écrans, la barre latérale, la barre du haut, le menu du téléphone et les menus déroulants. */
window.V4coque = (() => {
  const { esc, I, bouton, icone } = V4ui;
  const GROUPES = [
    ['', [['home', 'Accueil', 'layout-dashboard'], ['tree', 'Arbre familial', 'network'], ['search','Rechercher','search']]],
    ['Généalogie', [['persons', 'Personnes', 'users-round'], ['families', 'Familles & unions', 'heart-handshake'], ['relatives', 'Parentés', 'git-merge'], ['places', 'Lieux et carte', 'map-pin']]],
    ['Archives', [['acts', 'Actes', 'file-text'], ['sources', 'Sources', 'book-open'], ['media', 'Médiathèque', 'image']]],
    ['Recherches', [['research', 'Dossiers & pistes', 'folder-search'], ['tasks', 'Tâches', 'list-todo'], ['notes', 'Notes', 'notebook-pen']]],
    ['Gestion', [['quality', 'Qualité des données', 'shield-check'], ['share', 'Partage', 'share-2'], ['import', 'Import / export', 'arrow-down-up'], ['backup', 'Sauvegardes', 'database']]],
  ];
  const ADMINISTRATION = ['admin', 'Administration', 'settings-2'];
  const COMPTE=['account','Mon compte','user-round'];
  /** Les écrans qui règlent le compte : réservés à qui peut écrire. */
  const GESTION = ['share', 'import', 'backup', 'admin','account'];
  const PAGES = [...GROUPES.flatMap(g => g[1]), ADMINISTRATION,COMPTE];

  const permise = ([id]) => id==='admin'?V4.admin:id==='account'?V4.connecte||V4.ecriture:['share','import','backup'].includes(id)?V4.proprietaire??V4.ecriture:V4.ecriture || ((V4.connecte||V4.ecriture)&&['research','tasks','notes'].includes(id)) || ![...GESTION,'research','tasks','notes'].includes(id);
  const groupes = () => GROUPES.map(([nom, pages]) => [nom, pages.filter(permise)]);
  const existe = id => PAGES.filter(permise).some(p => p[0] === id);
  const titre = id => PAGES.find(p => p[0] === id)[1];
  const marque = () => (V4.marque.titre ? esc(V4.marque.titre) : 'jigo<span class="accent">Tree</span>');

  const logo = () => V4.marque.logo ? `<img src="${esc(V4.marque.logo)}" alt="">` : esc(V4.initiale||'J');

  function barreLaterale(courante) {
    const lien = ([id, nom, image]) => `<button type="button" class="jg-navlink${id === courante ? ' active' : ''}" data-page="${id}" aria-current="${id === courante ? 'page' : 'false'}">${I(image)}<span>${nom}</span></button>`;
    return `<aside class="jg-sidebar">
      <div class="jg-brand"><span class="jg-brand-mark">${logo()}</span><span>${marque()}</span></div>
      <button type="button" class="jg-workspace" ${V4.connecte?'data-espaces':'data-menu="compte"'}><span class="jg-familyicon">${esc(V4.initiale)}</span><span class="jg-family-name">${esc(V4.famille)}</span>${I('chevrons-up-down')}</button>
      ${groupes().map(([nom, pages]) => `${nom ? `<div class="jg-navlabel">${nom}</div>` : ''}${pages.map(lien).join('')}`).join('')}
      <div class="jg-sidebar-bottom">${permise(ADMINISTRATION) ? lien(ADMINISTRATION) : ''}
        <button type="button" class="jg-account" data-menu="compte"><span class="jg-avatar">${esc(V4.compte.slice(0, 2).toUpperCase())}</span><span><b>${esc(V4.compte.split('@')[0])}</b><small>Mon compte</small></span></button></div>
    </aside>`;
  }

  function barreDuHaut(courante,menu) {
    const groupe = GROUPES.find(g => g[1].some(p => p[0] === courante))?.[0];
    return `<header class="jg-top">${courante === 'home' ? '' : icone('Retour', 'chevron-left', 'data-retour')}
      <div class="jg-crumb">${groupe ? `<span>${groupe}</span>${I('chevron-right')}` : ''}<b>${titre(courante)}</b></div>
      <div class="jg-right">
        <button type="button" class="jg-search" data-menu="recherche" aria-expanded="${menu==='recherche'}" aria-label="Recherche globale">${I('search')}<span>Rechercher partout</span><kbd>Ctrl K</kbd></button>
        ${icone('Choisir le thème', 'moon', `data-menu="theme" aria-expanded="${menu==='theme'}"`)}
        ${V4.ecriture ? bouton('Nouveau', 'plus', `data-menu="nouveau" aria-expanded="${menu==='nouveau'}"`, true) : ''}
      </div></header>`;
  }

  const choix = (texte, image, attributs, detail='') => `<button type="button" ${attributs}>${I(image)}<span class="jg-menu-copy">${esc(texte)}${detail?`<small>${esc(detail)}</small>`:''}</span></button>`;
  const deroulant = (titreMenu, contenu) => `<div class="jg-menu">${titreMenu ? `<div class="jg-menu-label">${esc(titreMenu)}</div>` : ''}${contenu}</div>`;

  const MENUS = {
    theme: () => {
      const actuel=window.theme.choix(), liste=window.theme.liste;
      const option=t=>choix(t.nom, t.id===actuel?'check':!t.mode?'settings':t.mode==='light'?'droplets':'moon',
        `data-choisir-theme="${esc(t.id)}" aria-pressed="${t.id===actuel}"`);
      const dossier=(mode,nom)=>{
        const themes=liste.filter(t=>t.mode===mode),actif=themes.find(t=>t.id===actuel);
        return `<details class="jg-theme-group" data-theme-group="${mode}"><summary>${I('folder')}<span>${nom}<small>${actif?esc(actif.nom)+' · ':''}${themes.length} thèmes</small></span>${I('chevron-right')}</summary><div class="jg-theme-options">${themes.map(option).join('')}</div></details>`;
      };
      return deroulant('Thème', liste.filter(t=>!t.mode).map(option).join('')+dossier('light','Clair')+dossier('dark','Sombre'));
    },
    nouveau: () => deroulant('Créer ou importer', [
      choix('Personne de l’arbre', 'user-plus', 'data-create-person'),
      choix('Personne d’entourage (hors arbre)', 'users-round', 'data-create-entourage'),
      choix('Union', 'heart-handshake', 'data-create-action="union"'),
      choix('Acte', 'file-text', 'data-create-action="event"'),
      choix('Source', 'book-open', 'data-create-action="source"'),
      choix('Dossier média', 'folder-plus', 'data-create-media="folder"'),
      choix('Dossier de recherche', 'folder-search', 'data-sv-nouveau="dossier" data-sv-page="research"'),
      choix('Tâche', 'list-todo', 'data-sv-nouveau="tache" data-sv-page="tasks"'),
      choix('Importer des fichiers', 'upload', 'data-create-media="upload"'),
    ].join('')),
    compte: () => deroulant(`Espace ${V4.famille}`, (V4.connecte||V4.ecriture)
      ? (V4.connecte?choix('Mes arbres','network','data-espaces'):'')+choix('Mon compte et paramètres','user-round','data-page="account"') + (V4.proprietaire??V4.ecriture?choix('Partage','users','data-page="share"'):'') + ((V4.proprietaire??V4.ecriture)?choix('Import / export','arrow-down-up','data-page="import"'):'') + (V4.admin?choix('Administration','settings','data-page="admin"'):'')+choix('Se déconnecter','log-out','data-v4-sortir')
      : `<a class="jg-link" href="?connexion=1">Se connecter</a>`),
    recherche: saisie => {
      const q=saisie.trim(),{total,html}=V4recherche.rapide(q);
      const pages=PAGES.filter(p=>permise(p)&&V4contient(p[1],q));
      return deroulant('', `<label class="jg-input">${I('search')}<input type="search" name="q" autocomplete="off" enterkeyhint="search" data-global data-recherche="menu" aria-label="Rechercher partout" placeholder="Personne, acte, note…" value="${esc(saisie)}"></label>
        <div class="jg-menu-resultats" data-resultats><p role="status" class="jg-menu-hint">${q?(total?`${total} résultat${total===1?'':'s'}`:'Aucun résultat.'):'Recherchez dans votre arbre et ses documents.'}</p>
        ${q?`<button class="rg-ouvrir" type="button" data-recherche-ouvrir>Voir tous les résultats ${I('arrow-right')}</button>`:''}
        ${html}${pages.length?`<div class="jg-menu-label">Pages</div>${pages.map(([id,nom,image])=>choix(nom,image,`data-page="${id}"`)).join('')}`:''}</div>`);

    },
  };

  /** Le menu du téléphone : les mêmes écrans, dans un volet. Créé une fois. */
  function menuTelephone(aller) {
    const lien = ([id, nom, image], groupe) => `<a href="#p=${id}" class="jgm-link" data-mobile-page="${id}" data-group="${groupe}">${I(image)}<span>${nom}</span><span class="jgm-chevron">›</span></a>`;
    const entete = Object.assign(document.createElement('header'), { id: 'jigo-mobile-header' });
    entete.innerHTML = `<a class="jgm-brand" href="#p=home" data-mobile-page="home"></a>
      ${V4.connecte?'<button type="button" class="jgm-arbre" data-espaces aria-label="Changer d’arbre"></button>':''}<details id="jigo-mobile-menu"><summary aria-label="Ouvrir le menu"><span class="jgm-hamburger" aria-hidden="true"><i></i><i></i><i></i></span></summary>
        <nav aria-label="Menu principal" class="jgm-menu-list">${groupes().map(([nom, pages]) => `${nom ? `<div class="jgm-group">${nom}</div>` : ''}${pages.map(p => lien(p, nom)).join('')}`).join('')}${permise(ADMINISTRATION) ? lien(ADMINISTRATION, 'Gestion') : ''}<div class="jgm-group">Compte</div>${V4.connecte?'<button type="button" class="jgm-link" data-espaces>Mes arbres</button>':''}${(V4.connecte||V4.ecriture)?lien(COMPTE,'Compte')+`<button type="button" class="jgm-link" data-mobile-sortir>${I('log-out')}<span>Se déconnecter</span></button>`:`<a class="jgm-link" href="?connexion=1">${I('user')}<span>Se connecter</span></a>`}</nav></details>`;
    entete.addEventListener('click', e => {
      if(e.target.closest('[data-espaces]')){entete.querySelector('details').open=false;V4espaces.ouvrir();return;}
      if(e.target.closest('[data-mobile-sortir]')){if(!V4ui.autoriserSortie())return;entete.querySelector('details').open=false;window.V4sortir().catch(e=>alert(e.message));return;}
      const a = e.target.closest('[data-mobile-page]');
      if (!a) return;
      e.preventDefault();
      entete.querySelector('details').open = false;
      aller(a.dataset.mobilePage);
    });
    const dock=Object.assign(document.createElement('nav'),{id:'jigo-mobile-dock'});
    dock.setAttribute('aria-label','Accès rapides');
    const dest=[['home','Accueil','layout-dashboard'],['tree','Arbre','network'],['persons','Personnes','users-round'],['acts','Archives','file-text']];
    dock.innerHTML=dest.map(([id,label,icon])=>`<button type="button" data-dock-page="${id}">${I(icon)}<span>${label}</span></button>`).join('')+`<button type="button" data-dock-more aria-label="Plus de fonctions">${I('more')}<span>Plus</span></button>`;
    dock.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.hasAttribute('data-dock-more'))entete.querySelector('details').open=true;
      else if(b.dataset.dockPage)aller(b.dataset.dockPage);
    });
    document.getElementById('jigo').prepend(entete);
    document.getElementById('jigo').append(dock);
    V4icones.poser(dock);
    V4icones.poser(entete);
    /* à chaque écran : la page en cours, et le logo et le titre du moment (ils se changent dans l'administration) */
    return courante => {
        entete.querySelector('.jgm-brand').innerHTML = `<span class="jgm-brandmark">${logo()}</span><span>${marque()}</span>`;
      if(V4.connecte){
        const selecteur=entete.querySelector('.jgm-arbre');
        selecteur.innerHTML=`${I('network')}<span class="jgm-arbre-nom">${esc(V4.famille)}</span>${I('chevron-down')}`;
        selecteur.setAttribute('aria-label','Changer d’arbre : '+V4.famille);
        V4icones.poser(selecteur);
      }
      entete.querySelectorAll('.jgm-link').forEach(l => (l.dataset.mobilePage === courante ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current')));
      const actif=['acts','sources','media'].includes(courante)?'acts':courante;
      dock.querySelectorAll('[data-dock-page]').forEach(b=>b.dataset.dockPage===actif?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
      dock.querySelector('[data-dock-more]').classList.toggle('actif',!dest.some(d=>d[0]===actif));
    };
  }

  function ongletsEspace(page){
    const familles=[
      {label:'Archives',routes:[['acts','Actes'],['sources','Sources'],['media','Médiathèque']]},
      {label:'Recherches',routes:[['research','Dossiers & pistes'],['tasks','Tâches'],['notes','Notes']]},
    ];
    const groupe=familles.find(g=>g.routes.some(r=>r[0]===page));
    if(!groupe)return '';
    return `<nav class="jg-espace-tabs" aria-label="${groupe.label}">${groupe.routes.filter(r=>existe(r[0])).map(([id,nom])=>`<button type="button" data-page="${id}" aria-current="${page===id?'page':'false'}">${nom}</button>`).join('')}</nav>`;
  }

  /** Le titre d'un écran, sa légende et ses boutons. */
  const entete = (nom, legende, actions = '') => `<div class="jg-titlebar"><div><h1 class="jg-pagetitle">${nom}</h1><div class="jg-caption">${legende}</div></div><div class="jg-titleactions">${actions}</div></div>`;

  return { GESTION, existe, titre, entete, barreLaterale, barreDuHaut, ongletsEspace, menu: (nom, saisie) => (nom ? MENUS[nom](saisie) : ''), menuTelephone };
})();
