/* La visionneuse : les documents en grand, l'un après l'autre (flèches, clavier ou glissement). */
window.V4galerie = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const boite = Object.assign(document.createElement('dialog'), { className: 'v4-vue' });
  document.body.append(boite);
  let pieces = [], rang = 0, details = null, depart = null;
  let zoom=1;
  function appliquerZoom() {
    const scene=boite.querySelector('.v4-scene'),img=scene?.querySelector('img');
    if(!img)return;
    img.style.width=zoom===1?'':`${zoom*100}%`;
    img.style.maxWidth=zoom===1?'':'none';
    img.style.maxHeight=zoom===1?'':'none';
    scene.style.overflow=zoom===1?'':'auto';
    scene.style.placeItems=zoom===1?'':'start';
  }
  function dessiner() {
    const p = pieces[rang], seul = pieces.length < 2;
    boite.setAttribute('aria-label',`Visionneuse : ${p.titre||'Document'}`);
    zoom=1;
    boite.innerHTML = `<header><div><b>${esc(p.titre)}</b><small>${rang + 1} / ${pieces.length}${p.sous ? ` · ${esc(p.sous)}` : ''}</small></div>
      ${p.pdf?'':'<button type="button" data-zoom="-1" aria-label="Réduire">−</button><button type="button" data-zoom="1" aria-label="Agrandir">+</button>'}${details ? '<button type="button" data-details>Détails</button>' : ''}<a href="${esc(p.src)}" target="_blank" rel="noopener">Original</a><button type="button" data-fermer aria-label="Fermer">✕</button></header>
      <div class="v4-scene">${p.pdf ? `<div class="v4-pages"></div>` : `<img src="${esc(p.src)}" alt="${esc(p.titre)}">`}</div>
      <button type="button" class="v4-fleche avant" data-pas="-1" aria-label="Précédent"${seul ? ' hidden' : ''}>‹</button><button type="button" class="v4-fleche apres" data-pas="1" aria-label="Suivant"${seul ? ' hidden' : ''}>›</button>`;
    if (p.pdf) V4pdf.pages(p.src, boite.querySelector('.v4-pages'));
  }
  const avancer = pas => { rang = (rang + pas + pieces.length) % pieces.length; dessiner(); };
  boite.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b?.dataset.zoom){zoom=Math.max(1,Math.min(5,zoom+Number(b.dataset.zoom)*.5));appliquerZoom();}
    else if (b?.dataset.pas) avancer(Number(b.dataset.pas));
    else if (b?.hasAttribute('data-details')) { boite.close(); details(pieces[rang]); }
    else if (b?.hasAttribute('data-fermer') || e.target.classList.contains('v4-scene')) boite.close();
  });
  boite.addEventListener('keydown', e => { if(e.target.closest?.('.v4-pages')||e.defaultPrevented)return; if (e.key === 'ArrowLeft') avancer(-1); if (e.key === 'ArrowRight') avancer(1); });
  // à deux doigts on agrandit : seul un glissement à un doigt change de document
  boite.addEventListener('touchstart',e=>{
    depart=e.touches.length===1&&zoom===1&&(globalThis.visualViewport?.scale??1)<1.05?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;
  },{passive:true});
  boite.addEventListener('touchmove',e=>{if(e.touches.length!==1)depart=null;},{passive:true});
  boite.addEventListener('touchcancel',()=>{depart=null;});
  boite.addEventListener('touchend',e=>{
    if(!depart)return;
    const dx=e.changedTouches[0].clientX-depart.x,dy=e.changedTouches[0].clientY-depart.y;
    depart=null;
    if(Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy)&&pieces.length>1)avancer(dx<0?1:-1);
  });
  return {
    ouvrir(liste, premier, voirDetails = null) {
      if (!liste.length) return;
      pieces = liste;
      rang = Math.max(0, Math.min(liste.length-1,premier));
      details = voirDetails;
      boite.inert=false;dessiner();boite.showModal();boite.querySelector('[data-fermer]')?.focus();
    },
  };
})();
