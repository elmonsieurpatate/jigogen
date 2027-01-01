// Les éléments communs de l'application. Un élément = un seul code : tous les écrans passent par ici.
// Leur apparence est dans style.css.
(() => {
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = nom => `<span class="jg-icon"><i data-lucide="${nom}" aria-hidden="true"></i></span>`;
  const type = attrs => (/\btype=/.test(attrs) ? '' : 'type="button" ');

  /** sorte : true = action principale, 'danger' = suppression. */
  const bouton = (texte, icone, attrs = '', sorte = false) =>
    `<button ${type(attrs)}aria-label="${esc(texte)}" class="${sorte === true ? 'jg-primary' : sorte === 'danger' ? 'jg-button danger' : 'jg-button'}" ${attrs}>${I(icone)}<span>${esc(texte)}</span></button>`;

  // Une citation n’est pas une deuxième source : indiquer ce qu’elle documente.
  const libelleCitation=s=>{
    const famille=String(s.cible||'').startsWith('@F');
    const contexte=s.contexte&&s.contexte!=='Fiche'?s.contexte:famille?'Union':'Fiche personnelle';
    return [contexte,s.reference].filter(Boolean).join(' · ');
  };

  /** Un bouton carré : une icône seule, avec son nom pour la lecture d'écran. */
  const icone = (nom, image, attrs = '') =>
    `<button type="button" class="jg-iconbtn" aria-label="${esc(nom)}" title="${esc(nom)}" ${attrs}>${I(image)}</button>`;

  /**
   * La fenêtre : titre et croix, contenu, actions en bas.
   * fermer = l'attribut qui ferme ; formulaire = l'attribut du <form> (sans lui, pas de formulaire).
   */
  const fenetre = ({ titre, corps, actions, fermer, formulaire = '', large = false }) => {
    const balise = formulaire ? 'form' : 'div';
    return `<div class="jg-modal-back"><${balise} class="jg-modal${large ? ' large' : ''}" ${formulaire} role="dialog" aria-modal="true" aria-label="${esc(titre)}">
      <header><h2>${esc(titre)}</h2>${icone('Fermer', 'x', fermer)}</header><div class="jg-modal-corps">${corps}</div><footer class="jg-modal-actions">${actions}</footer></${balise}></div>`;
  };

  // Une fenêtre peut être redessinée; rendre la main au même contrôle, pas au body.
  const retours={modal:null,inspecteur:null};
  let sessionFinie=false;const inertes=new Set();
  const formulaires=new WeakMap(), verificateurs=[];
  const visible=n=>Boolean(n?.isConnected&&n.getClientRects().length&&!n.closest('[inert]'));
  function decrire(n){
    if(!n?.matches('button,a,input,select,textarea,summary,[tabindex]'))return null;
    const attribut=[...n.attributes].find(a=>a.name.startsWith('data-'))??(n.name?{name:'name',value:n.name}:null);
    if(!attribut)return null;
    const selecteur=`${n.tagName.toLowerCase()}[${CSS.escape(attribut.name)}="${CSS.escape(attribut.value)}"]`;
    return {selecteur,rang:[...document.querySelectorAll(selecteur)].indexOf(n),modal:Boolean(n.closest('.jg-modal')),inspecteur:Boolean(n.closest('.mx-inspector'))};
  }
  let declencheur=null;
  document.addEventListener('click',e=>{const courant=decrire(e.target.closest?.('button,a,summary'));declencheur=courant;setTimeout(()=>{if(declencheur===courant)declencheur=null;},0);},true);
  const capturerFocus=()=>declencheur??decrire(document.activeElement);
  function retrouver(descripteur){if(!descripteur)return;const n=document.querySelectorAll(descripteur.selecteur)[descripteur.rang];if(visible(n))n.focus({preventScroll:true});}
  function restaurerFocus(focus){
    const m=modalCourante(), i=inspecteurCourant();
    if(m&&!focus?.modal){if(focus)retours.modal=focus;return;}
    if(!m&&focus?.modal){const ancien=retours.modal;retours.modal=null;setTimeout(()=>retrouver(ancien),0);return;}
    if(i&&!focus?.inspecteur){if(focus)retours.inspecteur=focus;return;}
    if(!i&&focus?.inspecteur){const ancien=retours.inspecteur;retours.inspecteur=null;setTimeout(()=>retrouver(ancien),0);return;}
    if(focus)setTimeout(()=>{if(document.activeElement===document.body)retrouver(focus);},0);
  }
  const editionCourante=()=>document.querySelector('.mx-editor-screen [data-mx-form=document]');
  function modalCourante(){return document.querySelector('.jg-modal[aria-modal="true"]');}
  function inspecteurCourant(){return document.querySelector('.mx-inspector[aria-modal="true"]');}
  function coucheCourante(){return document.querySelector('dialog[open]')?null:modalCourante()||inspecteurCourant();}
  const signature=f=>JSON.stringify([...[...new FormData(f)].filter(([k])=>k!=='q').map(([k,v])=>[k,v instanceof File?[v.name,v.size,v.name?v.lastModified:0]:String(v)]),...Array.from(f.querySelectorAll('[data-mx-rich]'),e=>e.innerHTML)]);
  const sale=f=>Boolean(f?.matches('form')&&formulaires.has(f)&&formulaires.get(f)!==signature(f));
  function confirmerFermeture(m=modalCourante()||editionCourante()) {
    if(m?.matches('form[aria-busy=true]'))return false;
    return !(m?.matches('form')&&sale(m))||confirm('Les modifications de ce formulaire ne sont pas enregistrées. Les abandonner ?');
  }
  function adapterFenetre(){
    const inspecteur=document.querySelector('.mx-inspector');
    if(inspecteur){const modal=matchMedia('(max-width:1100px)').matches;inspecteur.toggleAttribute('aria-modal',modal);if(modal){inspecteur.setAttribute('role','dialog');inspecteur.setAttribute('aria-modal','true');}else inspecteur.removeAttribute('role');}
    const f=modalCourante()||editionCourante(),m=coucheCourante();
    document.body.classList.toggle('v4-modal-ouverte',Boolean(m||document.querySelector('dialog[open]')));
    if(f?.matches('form')&&!formulaires.has(f))formulaires.set(f,signature(f));
    // Chaque frère de la couche, à tous les niveaux de sa branche DOM, devient inerte.
    // Un dialog natif s'occupe déjà de cette isolation.
    const suivants=new Set();
    if(m)for(let n=m;n?.parentElement&&n!==document.body;n=n.parentElement)for(const frere of n.parentElement.children)if(frere!==n&&!frere.matches('script,style,link'))suivants.add(frere);
    for(const n of inertes)if(!suivants.has(n)){n.inert=false;inertes.delete(n);}
    for(const n of suivants)if(!inertes.has(n)){n.inert=true;inertes.add(n);}
    if(m&&!m.contains(document.activeElement))m.querySelector(m.matches('[data-mx-form=document]')?'header button':'[data-mx-close],input:not([type=hidden]),textarea,header button')?.focus({preventScroll:true});
  }
  new MutationObserver(adapterFenetre).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  addEventListener('resize',adapterFenetre);
  // Fonctionne pour tous les formulaires, et également lors d'un retour clavier/du navigateur.
  document.addEventListener('click',e=>{
    const b=e.target.closest('.jg-modal [data-pf-cancel],.jg-modal [data-mx-cancel],.jg-modal [data-sv-fermer],.jg-modal [data-ent-fermer],.mx-editor-screen [data-mx-cancel]');
    if(b&&!confirmerFermeture()){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  const modificationsEnAttente=()=>sale(modalCourante()||editionCourante())||verificateurs.some(f=>f());
  const autoriserSortie=()=>!modificationsEnAttente()||confirm('Des brouillons ne sont pas enregistrés. Continuer au risque de les perdre ?');
  addEventListener('beforeunload',e=>{
    if(sessionFinie)return;
    if(modificationsEnAttente()){e.preventDefault();e.returnValue='';}
  });
  document.addEventListener('keydown',e=>{
    const m=coucheCourante();if(e.defaultPrevented)return;
    if(!m){if(e.key==='Escape'&&editionCourante()&&!e.target.closest?.('[data-choix-texte]')?.getAttribute('aria-expanded')?.includes('true')){e.preventDefault();editionCourante().querySelector('[data-mx-cancel]')?.click();}return;}
    if(e.key==='Escape'){
      if(e.target.closest?.('[data-choix-texte]')?.getAttribute('aria-expanded')==='true')return;
      e.preventDefault();e.stopPropagation();m.querySelector('header button,[data-mx-close]')?.click();return;
    }
    if(e.key!=='Tab')return;
    const elements=[...m.querySelectorAll('button:not([disabled]),input:not([type=hidden]):not([disabled]),textarea:not([disabled]),select:not([disabled]),a[href],summary,[contenteditable=true]')].filter(n=>visible(n));
    const premier=elements[0],dernier=elements.at(-1);
    if(!premier)return;
    if(e.shiftKey&&(document.activeElement===premier||!m.contains(document.activeElement))){e.preventDefault();dernier.focus();}
    else if(!e.shiftKey&&(document.activeElement===dernier||!m.contains(document.activeElement))){e.preventDefault();premier.focus();}
  });
  const ajuster=()=>{const v=globalThis.visualViewport,r=document.documentElement.style;r.setProperty('--v4-espace-visible',`${v?.height??innerHeight}px`);r.setProperty('--v4-viewport-top',`${v?.offsetTop??0}px`);};
  globalThis.visualViewport?.addEventListener('resize',ajuster);
  globalThis.visualViewport?.addEventListener('scroll',ajuster);
  addEventListener('resize',ajuster);ajuster();

  window.V4ui = { esc, I, bouton, icone, fenetre, libelleCitation, capturerFocus, restaurerFocus, confirmerFermeture, autoriserSortie, formulaireSale:sale, enregistrerVerificateur:f=>verificateurs.push(f), finSession:()=>{sessionFinie=true;} };
})();
