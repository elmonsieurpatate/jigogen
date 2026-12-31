/* Retour navigateur : une étape par fenêtre, y compris la visionneuse au-dessus
   d'une citation. Une annulation refusée ne doit ni perdre le formulaire ni la route. */
(() => {
  const couches=()=>[...document.querySelectorAll('.jg-modal-back,dialog[open]')].sort((a,b)=>a.matches('dialog')?1:b.matches('dialog')?-1:0);
  const etage=()=>Number(history.state?.couche||0);
  let avant=0;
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
      const b=derniere?.querySelector(derniere.matches('dialog')?'[data-fermer]':'.jg-modal header button');
      if(!b)break;
      b.click();
      const apres=couches().length;
      if(apres===n){history.pushState({...history.state,couche:n},'');break;}
      n=apres;
    }
    avant=couches().length;
  });
})();
