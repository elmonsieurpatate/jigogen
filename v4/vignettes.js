/* Les PDF en images : la première page en miniature, toutes les pages dans la visionneuse.
   PDF.js n'est chargé qu'au premier PDF rencontré. */
window.V4pdf = (() => {
  const base = new URL('../vendor/pdfjs/', document.baseURI).href;
  let moteur;
  const pdfjs = () => (moteur ??= import(`${base}pdf.min.js`).then(m => {
    m.GlobalWorkerOptions.workerSrc = `${base}pdf.worker.min.js`;
    return m;
  }));
  const vues = new Map();          // adresse → promesse d'une image
  const ouvrir = async src => (await pdfjs()).getDocument({ url: src, isEvalSupported: false }).promise;
  async function page(doc, n, largeur) {
    const p = await doc.getPage(n), v = p.getViewport({ scale: 1 });
    const zoom = p.getViewport({ scale: largeur / v.width });
    const toile = Object.assign(document.createElement('canvas'), { width: zoom.width, height: zoom.height });
    await p.render({ canvasContext: toile.getContext('2d'), viewport: zoom }).promise;
    return toile;
  }
  // une à la fois : un téléphone n'aime pas vingt PDF ouverts ensemble
  let file = Promise.resolve();
  function miniature(src) {
    if (!vues.has(src)) {
      const travail = file.then(async () => {
        const doc = await ouvrir(src);
        try { return (await page(doc, 1, 480)).toDataURL('image/jpeg', 0.8); } finally { doc.destroy(); }
      });
      file = travail.catch(() => {});
      vues.set(src, travail);
      if (vues.size>80) vues.delete(vues.keys().next().value);
      travail.catch(()=>{if(vues.get(src)===travail)vues.delete(src);});
    }
    return vues.get(src);
  }
  const visible = new IntersectionObserver(entrees => {
    for (const { target, isIntersecting } of entrees) {
      if (!isIntersecting) continue;
      visible.unobserve(target);
      miniature(target.dataset.pdf).then(image => {
        target.querySelector('.jg-icon')?.remove();
        target.prepend(Object.assign(document.createElement('img'), { src: image, alt: '', draggable: false }));
      }).catch(() => {});           // illisible : l'icône reste
    }
  }, { rootMargin: '200px' });
  const chercher = () => document.querySelectorAll('[data-pdf]:not([data-vu])').forEach(n => { n.dataset.vu = '1'; visible.observe(n); });
  new MutationObserver(chercher).observe(document.body, { childList: true, subtree: true });

  return {
    /** Les pages l'une sous l'autre dans `zone` (30 au plus). */
    async pages(src, zone) {
      zone.textContent = 'Chargement du PDF…';
      try {
        const doc = await ouvrir(src);
        const largeur = Math.min(1600, zone.clientWidth * Math.min(devicePixelRatio, 2));
        zone.textContent = '';
        try {
          const limite=Math.min(doc.numPages,30);
          if(doc.numPages>limite){const p=document.createElement('p');p.textContent=`Aperçu des ${limite} premières pages sur ${doc.numPages}. Ouvrez Original pour lire toutes les pages.`;zone.append(p);}
          for(let n=1;n<=limite&&zone.isConnected;n++) {
            const toile=await page(doc,n,largeur);
            if(zone.isConnected)zone.append(toile);
          }
        }finally{await doc.destroy();}
      } catch {
        zone.textContent = 'Ce PDF ne s’affiche pas ici : ouvrez l’original.';
      }
    },
  };
})();
