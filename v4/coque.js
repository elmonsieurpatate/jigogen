/* La coquille : la liste des écrans, la barre latérale, la barre du haut, le menu du téléphone et les menus déroulants. */
window.V4coque = (() => {
  const { esc, I, bouton, icone } = V4ui;
  const GROUPES = [
    ['', [['home', 'Accueil', 'layout-dashboard'], ['tree', 'Arbre familial', 'network']]],
    ['Généalogie', [['persons', 'Personnes', 'users-round'], ['families', 'Familles & unions', 'heart-handshake'], ['relatives', 'Parentés', 'git-merge'], ['places', 'Lieux et carte', 'map-pin']]],
    ['Archives', [['acts', 'Actes', 'file-text'], ['sources', 'Sources', 'book-open'], ['media', 'Médiathèque', 'image']]],
    ['Recherches', [['research', 'Dossiers & pistes', 'folder-search'], ['tasks', 'Tâches', 'list-todo'], ['notes', 'Notes', 'notebook-pen']]],
    ['Gestion', [['quality', 'Qualité des données', 'shield-check'], ['share', 'Partage', 'share-2'], ['import', 'Import / export', 'arrow-down-up'], ['backup', 'Sauvegardes', 'database']]],
  ];
  const ADMINISTRATION = ['admin', 'Administration', 'settings-2'];
  /** Les écrans qui règlent le compte : réservés à qui peut écrire. */
  const GESTION = ['share', 'import', 'backup', 'admin'];
  const PAGES = [...GROUPES.flatMap(g => g[1]), ADMINISTRATION];

  const permise = ([id]) => V4.ecriture || ![...GESTION,'research','tasks','notes'].includes(id);
  const groupes = () => GROUPES.map(([nom, pages]) => [nom, pages.filter(permise)]);
  const existe = id => PAGES.filter(permise).some(p => p[0] === id);
  const titre = id => PAGES.find(p => p[0] === id)[1];
  const marque = () => (V4.marque.titre ? esc(V4.marque.titre) : 'jigo<span class="accent">Tree</span>');

  function barreLaterale(courante) {
    const lien = ([id, nom, image]) => `<button type="button" class="jg-navlink${id === courante ? ' active' : ''}" data-page="${id}" aria-current="${id === courante ? 'page' : 'false'}">${I(image)}<span>${nom}</span></button>`;
    return `<aside class="jg-sidebar">
      <div class="jg-brand"><span class="jg-brand-mark"><img src="${esc(V4.marque.logo)}" alt=""></span><span>${marque()}</span></div>
      <button type="button" class="jg-workspace" data-menu="compte"><span class="jg-familyicon">${esc(V4.initiale)}</span><span class="jg-family-name">${esc(V4.famille)}</span>${I('chevrons-up-down')}</button>
      ${groupes().map(([nom, pages]) => `${nom ? `<div class="jg-navlabel">${nom}</div>` : ''}${pages.map(lien).join('')}`).join('')}
      <div class="jg-sidebar-bottom">${permise(ADMINISTRATION) ? lien(ADMINISTRATION) : ''}
        <button type="button" class="jg-account" data-menu="compte"><span class="jg-avatar">${esc(V4.compte.slice(0, 2).toUpperCase())}</span><span><b>${esc(V4.compte.split('@')[0])}</b><small>Mon compte</small></span></button></div>
    </aside>`;
  }

  function barreDuHaut(courante) {
    const groupe = GROUPES.find(g => g[1].some(p => p[0] === courante))?.[0];
    return `<header class="jg-top">${courante === 'home' ? '' : icone('Retour', 'chevron-left', 'data-retour')}
      <div class="jg-crumb">${groupe ? `<span>${groupe}</span>${I('chevron-right')}` : ''}<b>${titre(courante)}</b></div>
      <div class="jg-right">
        <button type="button" class="jg-search" data-menu="recherche" aria-label="Recherche globale">${I('search')}<span>Rechercher partout</span><kbd>Ctrl K</kbd></button>
        ${icone('Choisir le thème', 'moon', 'data-menu="theme"')}
        ${V4.ecriture ? bouton('Nouveau', 'plus', 'data-menu="nouveau"', true) : ''}
      </div></header>`;
  }

  const choix = (texte, image, attributs) => `<button type="button" ${attributs}>${I(image)} ${esc(texte)}</button>`;
  const deroulant = (titreMenu, contenu) => `<div class="jg-menu">${titreMenu ? `<div class="jg-menu-label">${esc(titreMenu)}</div>` : ''}${contenu}</div>`;

  const MENUS = {
    theme: () => deroulant('Thème', window.theme.liste.map(t => {
      const actif = t.id === window.theme.choix();
      const image = actif ? 'check' : !t.mode ? 'settings' : t.mode === 'light' ? 'droplets' : 'moon';
      return choix(t.nom, image, `data-choisir-theme="${t.id}" aria-pressed="${actif}"`);
    }).join('')),
    nouveau: () => deroulant('Créer ou importer', [
      choix('Personne', 'user-plus', 'data-create-person'),
      choix('Union', 'heart-handshake', 'data-create-action="union"'),
      choix('Acte', 'file-text', 'data-create-action="event"'),
      choix('Source', 'book-open', 'data-create-action="source"'),
      choix('Dossier média', 'folder-plus', 'data-create-media="folder"'),
      choix('Dossier de recherche', 'folder-search', 'data-sv-nouveau="dossier" data-sv-page="research"'),
      choix('Tâche', 'list-todo', 'data-sv-nouveau="tache" data-sv-page="tasks"'),
      choix('Importer des fichiers', 'upload', 'data-create-media="upload"'),
    ].join('')),
    compte: () => deroulant(`Espace ${V4.famille}`, V4.ecriture
      ? choix('Collaborateurs', 'users', 'data-page="share"') + choix('Import / export', 'arrow-down-up', 'data-page="import"') + choix('Administration', 'settings', 'data-page="admin"')+choix('Se déconnecter','log-out','data-v4-sortir')
      : `<a class="jg-link" href="${esc(V4.app)}">Se connecter</a>`),
    recherche: saisie => {
      const gens = saisie.trim()
        ? V4.personnes.map((p, i) => ({ i, nom: [`${p.first} ${p.last}`,p.events.find(e=>e.type==='Naissance')?.date,p.events.find(e=>e.type==='Naissance')?.place].filter(Boolean).join(' · '), tout: `${p.first} ${p.last} ${p.alias} ${p.events.map(e=>e.date+' '+e.place).join(' ')}` })).filter(p => V4contient(p.tout, saisie)).slice(0, 12)
        : [];
      return deroulant('', `<label class="jg-input">${I('search')}<input type="search" name="q" autocomplete="off" enterkeyhint="search" data-global data-recherche="menu" aria-label="Rechercher" placeholder="Rechercher…" value="${esc(saisie)}"></label>
        <div class="jg-menu-resultats" data-resultats>${gens.map(p => choix(p.nom, 'user', `data-person="${p.i}"`)).join('')}
        ${PAGES.filter(p => permise(p) && V4contient(p[1], saisie)).map(([id, nom, image]) => choix(nom, image, `data-page="${id}"`)).join('')}</div>`);
    },
  };

  /** Le menu du téléphone : les mêmes écrans, dans un volet. Créé une fois. */
  function menuTelephone(aller) {
    const lien = ([id, nom, image], groupe) => `<a href="#p=${id}" class="jgm-link" data-mobile-page="${id}" data-group="${groupe}">${I(image)}<span>${nom}</span><span class="jgm-chevron">›</span></a>`;
    const entete = Object.assign(document.createElement('header'), { id: 'jigo-mobile-header' });
    entete.innerHTML = `<a class="jgm-brand" href="#p=home" data-mobile-page="home"></a>
      <details id="jigo-mobile-menu"><summary aria-label="Ouvrir le menu"><span class="jgm-hamburger" aria-hidden="true"><i></i><i></i><i></i></span></summary>
        <nav aria-label="Menu principal" class="jgm-menu-list">${groupes().map(([nom, pages]) => `${nom ? `<div class="jgm-group">${nom}</div>` : ''}${pages.map(p => lien(p, nom)).join('')}`).join('')}${permise(ADMINISTRATION) ? lien(ADMINISTRATION, 'Gestion') : ''}</nav></details>`;
    entete.addEventListener('click', e => {
      const a = e.target.closest('[data-mobile-page]');
      if (!a) return;
      e.preventDefault();
      entete.querySelector('details').open = false;
      aller(a.dataset.mobilePage);
    });
    document.getElementById('jigo').prepend(entete);
    V4icones.poser(entete);
    /* à chaque écran : la page en cours, et le logo et le titre du moment (ils se changent dans l'administration) */
    return courante => {
      entete.querySelector('.jgm-brand').innerHTML = `<span class="jgm-brandmark"><img src="${esc(V4.marque.logo)}" alt=""></span><span>${marque()}</span>`;
      entete.querySelectorAll('.jgm-link').forEach(l => (l.dataset.mobilePage === courante ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current')));
    };
  }

  /** Le titre d'un écran, sa légende et ses boutons. */
  const entete = (nom, legende, actions = '') => `<div class="jg-titlebar"><div><h1 class="jg-pagetitle">${nom}</h1><div class="jg-caption">${legende}</div></div><div class="jg-titleactions">${actions}</div></div>`;

  return { GESTION, existe, titre, entete, barreLaterale, barreDuHaut, menu: (nom, saisie) => (nom ? MENUS[nom](saisie) : ''), menuTelephone };
})();
