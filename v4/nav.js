/* Retour navigateur : une étape par fenêtre, y compris la visionneuse au-dessus
   d'une citation. Une annulation refusée ne doit ni perdre le formulaire ni la route. */
(() => {
  const couches=()=>[...document.querySelectorAll('.mx-editor-screen,.jg-modal-back,dialog[open]')].sort((a,b)=>a.matches('dialog')?1:b.matches('dialog')?-1:0);
  const etage=()=>Number(history.state?.couche||0);
  let avant=0;
  function fermer(d){
    if(!d)return false;
    if(d.matches('dialog')){const b=d.querySelector('[data-fermer],[data-ent-preuve-fermer],[data-ent-preuve-annuler]');if(b){b.click();return true;}if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true;}
    const b=d.querySelector(d.matches('.mx-editor-screen')?'[data-mx-cancel]':'.jg-modal header button');if(!b)return false;b.click();return true;
  }
  window.V4nav={
    fermerDerniere(){const d=couches().at(-1);if(!d)return false;fermer(d);return true;},
    // Le scroll peut ne pas avoir encore émis son événement (Safari).
    // Mémoriser la position avant que showModal déplace le focus.
    memoriserDefilement(y=window.scrollY){
      const etat=history.state;
      if(etat?.v4)history.replaceState({...etat,v4:{...etat.v4,scrollY:y}},'');
    }
  };
  new MutationObserver(()=>{
    const n=couches().length;
    if(n===avant)return;
    const precedent=avant;avant=n;
    if(n>precedent){for(let i=precedent+1;i<=n;i++)history.pushState({...history.state,couche:i},'');}
    else if(etage()>n)history.go(-(etage()-n));
  }).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  addEventListener('popstate',e=>{
    const cible=etage();let n=couches().length;
    if(n<=cible)return;
    e.stopImmediatePropagation();
    while(n>cible){
      const derniere=couches().at(-1);
      if(!fermer(derniere))break;
      const apres=couches().length;
      if(apres===n){history.pushState({...history.state,couche:n},'');break;}
      n=apres;
    }
    avant=couches().length;
  },true);
})();
