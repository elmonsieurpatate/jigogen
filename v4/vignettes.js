/** PDF.js n'est chargé qu'à la demande. La visionneuse conserve une seule page
 * rasterisée et libère son worker dès que le document est quitté. */
window.V4pdf = (() => {
  const base = new URL('../vendor/pdfjs/', document.currentScript.src).href;
  let moteur, lecteur = null;
  const pdfjs = () => (moteur ??= import(`${base}pdf.min.js`).then(m => {
    m.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.js`;
    return m;
  }).catch(e => { moteur = null; throw e; }));
  const ouvrir = async src => (await pdfjs()).getDocument({url:src,isEvalSupported:false});
  async function rasteriser(doc,numero,largeur,actif) {
    const p = await doc.getPage(numero);
    const v = p.getViewport({scale:1}), zoom = p.getViewport({scale:Math.min(2400/Math.max(v.width,v.height),largeur/v.width)});
    const toile = Object.assign(document.createElement('canvas'),{width:Math.ceil(zoom.width),height:Math.ceil(zoom.height)});
    if (!actif()) {p.cleanup();return null;}
    try { await p.render({canvasContext:toile.getContext('2d'),viewport:zoom}).promise;return actif()?toile:null; }
    finally { p.cleanup(); }
  }

  const vues = new Map(), observes = new Set();
  let file = Promise.resolve();
  function miniature(src) {
    if (!vues.has(src)) {
      const travail = file.then(async () => {
        const tache=await ouvrir(src);
        try {
          const doc=await tache.promise;
          return (await rasteriser(doc,1,480,()=>true)).toDataURL('image/jpeg',.8);
        } finally { await tache.destroy(); }
      });
      file=travail.catch(()=>{});
      vues.set(src,travail);
      if(vues.size>80)vues.delete(vues.keys().next().value);
      travail.catch(()=>{if(vues.get(src)===travail)vues.delete(src);});
    }
    return vues.get(src);
  }
  const visible = new IntersectionObserver(entrees => {
    for(const {target,isIntersecting} of entrees) {
      if(!isIntersecting||!target.isConnected)continue;
      visible.unobserve(target);observes.delete(target);
      const src=target.dataset.pdf;
      miniature(src).then(image=>{
        if(!target.isConnected||target.dataset.pdf!==src)return;
        target.querySelector('.jg-icon')?.remove();
        target.prepend(Object.assign(document.createElement('img'),{src:image,alt:'',draggable:false}));
      }).catch(()=>{});
    }
  },{rootMargin:'200px'});

  function liberer() {
    const ancien=lecteur;
    if(!ancien)return;
    lecteur=null;
    ancien.tache?.destroy().catch(()=>{});
    ancien.zone.replaceChildren();
  }
  function surveiller() {
    for(const n of observes)if(!n.isConnected){visible.unobserve(n);observes.delete(n);}
    // Une boîte fermée reste dans le DOM : son worker doit également être libéré.
    if(lecteur&&(!lecteur.zone.isConnected||lecteur.zone.closest('dialog:not([open])')))liberer();
    document.querySelectorAll('[data-pdf]:not([data-vu])').forEach(n=>{
      n.dataset.vu='1';observes.add(n);visible.observe(n);
    });
  }
  new MutationObserver(surveiller).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  surveiller();

  function interfacePDF(zone, total) {
    zone.innerHTML=`<nav class="pdf-outils" aria-label="Navigation du PDF">
      <button type="button" data-pdf-page="-1" aria-label="Page précédente">‹</button>
      <label>Page <input type="number" min="1" max="${total}" value="1" inputmode="numeric" aria-label="Numéro de page"> / ${total}</label>
      <button type="button" data-pdf-page="1" aria-label="Page suivante">›</button>
      <button type="button" data-pdf-zoom="-1" aria-label="Réduire le PDF">−</button>
      <button type="button" data-pdf-zoom="1" aria-label="Agrandir le PDF">+</button>
    </nav><p class="pdf-etat" role="status" aria-live="polite"></p><div class="pdf-feuille"></div>`;
    return {nav:zone.firstElementChild,etat:zone.querySelector('.pdf-etat'),feuille:zone.querySelector('.pdf-feuille')};
  }
  async function pages(src, zone) {
    liberer();
    const l={zone,tache:null,numero:1,zoom:1,revision:0,occupe:false};
    lecteur=l;const actif=()=>lecteur===l&&zone.isConnected;
    zone.textContent='Chargement du PDF…';
    try {
      l.tache=await ouvrir(src);
      if(!actif()){await l.tache.destroy();return;}
      const doc=await l.tache.promise;
      if(!actif())return;
      const {nav,etat,feuille}=interfacePDF(zone,doc.numPages);
      const input=nav.querySelector('input');
      const regler = (numero,zoom=l.zoom) => {
        l.numero=Math.max(1,Math.min(doc.numPages,Math.trunc(numero)||1));l.zoom=Math.max(1,Math.min(3,zoom));
        input.value=String(l.numero);
        nav.querySelector('[data-pdf-page="-1"]').disabled=l.numero===1;
        nav.querySelector('[data-pdf-page="1"]').disabled=l.numero===doc.numPages;
        nav.querySelector('[data-pdf-zoom="-1"]').disabled=l.zoom===1;
        nav.querySelector('[data-pdf-zoom="1"]').disabled=l.zoom===3;
        l.revision++;if(!l.occupe)void afficher();
      };
      async function afficher() {
        l.occupe=true;
        try {
          let version;
          do {
            version=l.revision;
            etat.textContent=`Chargement de la page ${l.numero} sur ${doc.numPages}…`;
            feuille.replaceChildren();
            const largeur=Math.max(300,Math.min(2400,zone.clientWidth*Math.min(devicePixelRatio,2)*l.zoom));
            const toile=await rasteriser(doc,l.numero,largeur,()=>actif()&&l.revision===version);
            if(toile&&actif()&&l.revision===version){
              toile.style.width=`${l.zoom*100}%`;
              toile.setAttribute('role','img');toile.setAttribute('aria-label',`Page ${l.numero} sur ${doc.numPages}`);
              feuille.replaceChildren(toile);etat.textContent=`Page ${l.numero} sur ${doc.numPages}`;
            }
          } while(actif()&&version!==l.revision);
        }catch(e){if(actif())etat.textContent='Page illisible : ouvrez l’original.';}
        finally {l.occupe=false;}
      }
      nav.addEventListener('click',e=>{
        const b=e.target.closest('button');
        if(b?.dataset.pdfPage)regler(l.numero+Number(b.dataset.pdfPage));
        if(b?.dataset.pdfZoom)regler(l.numero,l.zoom+Number(b.dataset.pdfZoom)*.5);
      });
      input.addEventListener('change',()=>regler(Number(input.value)));
      regler(1);
    }catch(e){if(actif()){zone.textContent='Ce PDF ne s’affiche pas ici : ouvrez l’original.';l.tache?.destroy().catch(()=>{});}}
  }
  return {pages,fermer:liberer};
})();
