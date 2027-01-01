/* L'historique du navigateur suit les écrans, les fiches, les dossiers et les documents ouverts.
   La position est aussi écrite dans l'adresse : recharger ne ramène pas à l'accueil, et un lien se partage.
   Une position : { page, person, tab, folder, doc }. */
window.V4historique = (position, afficher) => {
  let suspendu=false,enRetour=false,restauration=false,attente=null;
  function finirRetour(){enRetour=false;if(attente){clearTimeout(attente);attente=null;}}
  function retour(v){
    finirRetour();enRetour=true;history.back();
    // Un iframe participe à l’historique global de Safari. Ne jamais bloquer la coque
    // si le navigateur n’a pas avancé dans son historique propre.
    attente=setTimeout(()=>{if(!enRetour)return;finirRetour();if(v){history.replaceState({v4:v},'',adresse(v));rejouer(v);}else{const ici=position();history.replaceState({v4:{...ici,n:0}},'',adresse(ici));}},350);
  }
  history.scrollRestoration = 'manual';
  // Une liste de 400 personnes doit retrouver l’endroit quitté, pas son sommet.
  addEventListener('scroll', () => {
    const etat=history.state, v=etat?.v4;
    // Le focus natif d’un dialogue peut déplacer le document derrière lui.
    // Ce déplacement temporaire ne doit pas écraser la position mémorisée.
    if(suspendu||enRetour||restauration||document.querySelector('dialog[open],.jg-modal-back')||!v||!meme(v,position()))return;
    if(v.scrollY!==window.scrollY)history.replaceState({...etat,v4:{...v,scrollY:window.scrollY}},'');
  },{passive:true});
  const meme = (a, b) => a && b && ['page', 'person', 'tab', 'folder', 'doc'].every(k => a[k] === b[k]);

  function adresse(v) {
    if (v.page === 'home') return location.pathname + location.search;
    const q = new URLSearchParams({ p: v.page });
    if (v.person !== null) { q.set('q', v.person); q.set('t', v.tab); }
    if (v.folder !== null) q.set('f', v.folder);
    if (v.doc !== null) q.set('d', v.doc);
    return `#${q}`;
  }
  function lireAdresse() {
    const q = new URLSearchParams(location.hash.slice(1)), page = q.get('p');
    if (!V4coque.existe(page)) return null;
    const person=page==='persons'?(q.get('q')||null):null;
    const tabs=['profile','family','timeline','sources','media',...(V4.ecriture?['notes','entourage']:[])];
    const tab=person&&tabs.includes(q.get('t'))?q.get('t'):'profile';
    const documents=['media','notes','research','tasks'].includes(page)||person&&['media','notes'].includes(tab);
    const reprise=page==='search'&&history.state?.v4?.page==='search'?history.state.v4:{};
    return { page, person, tab, folder: documents?q.get('f'):null, doc: documents?q.get('d'):null, ...(page==='search'?{requete:reprise.requete||'',categorie:reprise.categorie||'all'}:{}) };
  }
  function rejouer(v) {
    suspendu = true;
    afficher(v);
    suspendu = false;
  }

  function normaliserEtape(){const ici=position(),etat=history.state||{};if(!etat.v4||!meme(etat.v4,ici)){history.replaceState({...etat,v4:{...(etat.v4||{n:0}),...ici}},'',adresse(ici));}}

  function restaurerDefilement(y){
    restauration=true;
    requestAnimationFrame(()=>{
      window.scrollTo(0,y);
      // Certains navigateurs restaurent le focus du dialogue après popstate.
      requestAnimationFrame(()=>{window.scrollTo(0,y);restauration=false;});
    });
  }
  addEventListener('popstate', e => {
    const v = lireAdresse() ?? (location.hash ? null : {page:'home',person:null,tab:'profile',folder:null,doc:null});
    finirRetour();
    if(!v)return;
    // Une fenêtre peut créer une étape sans changer de route. Le retour doit
    // restaurer aussi le défilement dans ce cas, pas seulement entre écrans.
    if(meme(v,position())){
      normaliserEtape();
      if(Number.isFinite(e.state?.v4?.scrollY))restaurerDefilement(e.state.v4.scrollY);
      return;
    }
    restauration=true;
    rejouer(v);normaliserEtape();
    restaurerDefilement(e.state?.v4?.scrollY||0);
  });

  addEventListener('hashchange', () => {
    const v=lireAdresse();
    if(v){if(!meme(v,position()))rejouer(v);normaliserEtape();}
  });
  return {
    /** À l'ouverture : la position gardée par le navigateur, ou celle de l'adresse. */
    reprendre() {
      const v = lireAdresse();
      if (v){rejouer(v);normaliserEtape();}
    },
    /** Après chaque affichage : une nouvelle position est une nouvelle étape. */
    noter(scrollAvant=window.scrollY) {
      if (suspendu || enRetour) return;
      const ici = position(), etat = history.state || {}, avant = etat.v4;
      if(Number.isInteger(avant?.person)){history.replaceState({v4:{...ici,n:0}},'',adresse(ici));return;}
      if (!avant) { history.replaceState({ v4: { ...ici, n: 0 } }, '', adresse(ici)); return; }
      if (meme(avant, ici)) {
        if (adresse(ici)!==location.hash&&ici.page!=='home') history.replaceState({ ...etat, v4: { ...avant, tab: ici.tab } }, '', adresse(ici));
        return;
      }
      // « retour » fait à la main (bouton de l'écran) : on recule au lieu d'empiler
      if (avant.doc && !ici.doc && meme(avant.depuis, ici)) { retour(avant.depuis); return; }
      const { depuis, origine, ...nu } = avant;
      history.replaceState({...etat,v4:{...avant,scrollY:scrollAvant}},'');
      const v4 = { ...ici, n: avant.n + 1, depuis: nu, scrollY:0 };
      if (etat.couche) history.replaceState({ v4 }, '', adresse(ici));
      else history.pushState({ v4 }, '', adresse(ici));
      // Une navigation interne ouvre une nouvelle vue. Le vieux scroll reste
      // dans l'étape précédente ; les commandes du nouveau dossier redeviennent visibles.
      if (!ici.doc && (avant.folder !== ici.folder || avant.tab !== ici.tab)) window.scrollTo(0, 0);
    },
    /** Une saisie ou un filtre modifie l'étape courante, pas la pile de retour. */
    actualiser() {
      const etat=history.state||{},ici=position();
      history.replaceState({...etat,v4:{...(etat.v4||{n:0}),...ici}},'',adresse(ici));
    },
    /** Vrai s'il y a une étape d'avant à reprendre. */
    reculer() {
      if (!(history.state?.v4?.n > 0)) return false;
      retour(history.state.v4.depuis);
      return true;
    },
  };
};
