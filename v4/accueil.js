/** Tableau de travail généalogique : les actions avant les statistiques. */
window.V4accueil = (() => {
  const {esc,I}=V4ui;
  const cle=()=>`jigo-v4-recent-${V4.compteId??0}`;
  function memoire(){if(!V4.ecriture)return [];try{return JSON.parse(sessionStorage.getItem(cle())||'[]').filter(id=>V4.ids.includes(id));}catch{return [];}}
  function memoriser(id){if(!V4.ecriture||!V4.ids.includes(id))return;try{sessionStorage.setItem(cle(),JSON.stringify([id,...memoire().filter(x=>x!==id)].slice(0,5)));}catch{}}
  function effacerRecents(){try{sessionStorage.removeItem(cle());}catch{}}
  const dateNaissance=p=>p.events.find(e=>e.type==='Naissance');
  const nom=p=>[p?.first,p?.last].filter(Boolean).join(' ')||'Personne sans nom';
  const ligne=(titre,detail,icon,attrs)=>`<button type="button" class="acc-ligne" ${attrs}><span class="acc-ligne-icone">${I(icon)}</span><span><b>${esc(titre)}</b><small>${esc(detail)}</small></span>${I('chevron-right')}</button>`;
  const bloc=(titre,contenu,action='')=>`<section class="jg-panel acc-panel"><header><h2>${esc(titre)}</h2>${action}</header>${contenu}</section>`;
  const voir=(nomPage,page)=>`<button type="button" class="jg-link" data-page="${page}">${esc(nomPage)} ${I('arrow-right')}</button>`;
  function recent(){
    const vus=memoire();
    const ids=vus.length?vus:V4.recents.map(r=>V4.ids[r.i]).filter(Boolean);
    const liste=ids.map(id=>({i:V4.ids.indexOf(id),p:V4.personnes[V4.ids.indexOf(id)]})).filter(x=>x.p).slice(0,4);
    return bloc(vus.length?'Reprendre une fiche':'Dernières personnes ajoutées',liste.length?liste.map(({i,p})=>ligne(nom(p),[dateNaissance(p)?.date,dateNaissance(p)?.place].filter(Boolean).join(' · ')||'Fiche individuelle','user-round',`data-person="${i}"`)).join(''):'<p class="acc-empty">Ouvrez une personne pour la retrouver ici.</p>',voir('Toutes','persons'));
  }
  function taches(){
    const liste=(V4.afaire??[]).slice(0,4);
    return bloc('Recherches à poursuivre',liste.length?liste.map(x=>{
      const i=V4.ids.indexOf(x.personne);
      return ligne(x.titre,x.qui,'list-todo',x.id?`data-acc-tache="${esc(x.id)}"`:i>=0?`data-person="${i}"`:'data-page="tasks"');
    }).join(''):'<p class="acc-empty">Pas de recherche en attente. Créez une tâche lorsque vous butez sur un ancêtre.</p>',voir('Mes tâches','tasks'));
  }
  const action=(titre,detail,icone,teinte,attrs)=>`<button type="button" class="acc-action ${teinte}" ${attrs}><span class="acc-action-icone">${I(icone)}</span><span><b>${esc(titre)}</b><small>${esc(detail)}</small></span>${I('arrow-right')}</button>`;

  /** N'afficher que les repères utiles : les libellés complets ne peuvent pas
   * se casser en chiffres verticaux, même avec 22 périodes sur iPhone. */
  function naissances(){
    const barres=V4.barres??[];
    if(!barres.length)return '<p class="acc-empty">Aucune date de naissance renseignée pour le moment.</p>';
    const haut=Math.max(1,...barres),n=barres.length,periode=i=>V4.debut+i*20;
    const positions=[...new Set([0,Math.round((n-1)/4),Math.round((n-1)/2),Math.round((n-1)*3/4),n-1])];
    const mobiles=new Set([0,Math.round((n-1)/2),n-1]);
    return `<div class="jg-chart-content">
      <div class="jg-chart-meta"><span>Naissances par période de 20 ans</span><b>${esc(V4.stats.debut)}–${esc(V4.stats.fin)}</b></div>
      <div class="acc-chart" role="img" aria-label="Naissances par période de 20 ans, ${barres.reduce((a,b)=>a+b,0)} dates renseignées">
        <div class="acc-chart-bars" style="--bins:${n}">${barres.map((v,i)=>`<div class="acc-chart-col" title="${periode(i)}–${periode(i)+19} : ${v} naissance(s)"><div class="acc-chart-bar" style="--hauteur:${100*v/haut}%"></div></div>`).join('')}</div>
        <div class="acc-chart-axe" aria-hidden="true">${positions.map((i,j)=>`<span class="${mobiles.has(i)?'acc-chart-major':''} ${j===0?'debut':j===positions.length-1?'fin':''}" style="--position:${n===1?50:100*i/(n-1)}%">${periode(i)}</span>`).join('')}</div>
      </div>
      <details class="acc-chart-detail"><summary>Voir les chiffres par période</summary><dl>${barres.map((v,i)=>`<div><dt>${periode(i)}–${periode(i)+19}</dt><dd>${v}</dd></div>`).join('')}</dl></details></div>`;
  }
  function indicateurs(){
    const t=V4.stats;
    return `<div class="acc-stats"><button type="button" data-page="persons"><b>${t.personnes}</b><span>Personnes</span></button><button type="button" data-page="tree"><b>${t.generations}</b><span>Générations</span></button><button type="button" data-page="sources"><b>${t.sources}</b><span>Citations</span></button><button type="button" data-page="quality"><b>${t.verifier}</b><span>À vérifier</span></button></div>`;
  }
  return {
    memoriser,effacerRecents,
    page:()=>`<div class="accueil-metier">
      <section class="acc-hero"><div><p class="acc-kicker">${esc(V4.famille)}</p><h1>Votre espace de généalogie</h1><p>Explorez votre famille, retrouvez vos preuves et avancez dans vos recherches.</p></div>
        <form data-accueil-recherche><label class="jg-input" aria-label="Rechercher dans votre arbre">${I('search')}<input type="search" name="q" placeholder="Nom, lieu, année, acte…" autocomplete="off"></label><button type="submit" class="jg-primary">Rechercher</button></form></section>
      <div class="acc-actions">${action('Explorer l’arbre','Voir les générations','network','bleu','data-page="tree"')}${action('Trouver une personne','Consulter et compléter une fiche','users-round','violet','data-page="persons"')}${action('Consulter les preuves','Actes, sources et documents','file-text','vert','data-page="acts"')}${V4.ecriture?action('Suivre mes recherches','Questions, pistes et tâches','folder-search','orange','data-page="research"'):''}</div>
      <div class="acc-grille">${recent()}${V4.ecriture?taches():bloc('Lecture de l’arbre','<p class="acc-empty">Vous pouvez explorer les personnes et les documents accessibles depuis cet arbre partagé.</p>')}</div>
      <section class="jg-panel acc-reperes"><header><h2>Quelques repères</h2></header>${indicateurs()}${naissances()}</section>
    </div>`,
  };
})();
