// Les éléments communs de l'application. Un élément = un seul code : tous les écrans passent par ici.
// Leur apparence est dans style.css.
(() => {
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = nom => `<span class="jg-icon"><i data-lucide="${nom}" aria-hidden="true"></i></span>`;
  const type = attrs => (/\btype=/.test(attrs) ? '' : 'type="button" ');

  /** sorte : true = action principale, 'danger' = suppression. */
  const bouton = (texte, icone, attrs = '', sorte = false) =>
    `<button ${type(attrs)}class="${sorte === true ? 'jg-primary' : sorte === 'danger' ? 'jg-button danger' : 'jg-button'}" ${attrs}>${I(icone)}<span>${esc(texte)}</span></button>`;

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

  let dernier = null, ouvert = false;
  function modalCourante() { return document.querySelector('.jg-modal[aria-modal="true"]'); }
  function adapterFenetre() {
    const m=modalCourante();
    if(Boolean(m)!==ouvert) {
      ouvert=Boolean(m);
      if(ouvert){dernier=document.activeElement;document.body.classList.add('v4-modal-ouverte');}
      else {document.body.classList.remove('v4-modal-ouverte');if(dernier?.isConnected)dernier.focus({preventScroll:true});dernier=null;}
    }
    const fond=document.querySelector('.jg-shell');
    if(fond)fond.inert=Boolean(m&&!fond.contains(m));
    const barre=document.getElementById('jigo-mobile-header');
    if(barre)barre.inert=Boolean(m);
  }
  new MutationObserver(adapterFenetre).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('keydown',e=>{
    const m=modalCourante();if(!m)return;
    if(e.key==='Escape'){e.preventDefault();m.querySelector('header button')?.click();return;}
    if(e.key!=='Tab')return;
    const elements=[...m.querySelectorAll('button:not([disabled]),input:not([type=hidden]):not([disabled]),textarea:not([disabled]),select:not([disabled]),a[href],summary')].filter(n=>n.getClientRects().length);
    const premier=elements[0],dernier=elements.at(-1);
    if(!premier)return;
    if(e.shiftKey&&(document.activeElement===premier||!m.contains(document.activeElement))){e.preventDefault();dernier.focus();}
    else if(!e.shiftKey&&(document.activeElement===dernier||!m.contains(document.activeElement))){e.preventDefault();premier.focus();}
  });
  const ajuster=()=>document.documentElement.style.setProperty('--v4-espace-visible',`${globalThis.visualViewport?.height??innerHeight}px`);
  globalThis.visualViewport?.addEventListener('resize',ajuster);ajuster();

  window.V4ui = { esc, I, bouton, icone, fenetre };
})();
