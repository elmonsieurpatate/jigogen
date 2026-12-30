/* La visionneuse : les documents en grand, l'un après l'autre (flèches, clavier ou glissement). */
window.V4galerie = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const boite = Object.assign(document.createElement('dialog'), { className: 'v4-vue' });
  document.body.append(boite);
  let pieces = [], rang = 0, details = null, depart = null;
  function dessiner() {
    const p = pieces[rang], seul = pieces.length < 2;
    boite.innerHTML = `<header><div><b>${esc(p.titre)}</b><small>${rang + 1} / ${pieces.length}${p.sous ? ` · ${esc(p.sous)}` : ''}</small></div>
      ${details ? '<button type="button" data-details>Détails</button>' : ''}<a href="${esc(p.src)}" target="_blank" rel="noopener">Original</a><button type="button" data-fermer aria-label="Fermer">✕</button></header>
      <div class="v4-scene">${p.pdf ? `<div class="v4-pages"></div>` : `<img src="${esc(p.src)}" alt="${esc(p.titre)}">`}</div>
      <button type="button" class="v4-fleche avant" data-pas="-1" aria-label="Précédent"${seul ? ' hidden' : ''}>‹</button><button type="button" class="v4-fleche apres" data-pas="1" aria-label="Suivant"${seul ? ' hidden' : ''}>›</button>`;
    if (p.pdf) V4pdf.pages(p.src, boite.querySelector('.v4-pages'));
  }
  const avancer = pas => { rang = (rang + pas + pieces.length) % pieces.length; dessiner(); };
  boite.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b?.dataset.pas) avancer(Number(b.dataset.pas));
    else if (b?.hasAttribute('data-details')) { boite.close(); details(pieces[rang]); }
    else if (b?.hasAttribute('data-fermer') || e.target.classList.contains('v4-scene')) boite.close();
  });
  boite.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') avancer(-1); if (e.key === 'ArrowRight') avancer(1); });
  // à deux doigts on agrandit : seul un glissement à un doigt change de document
  boite.addEventListener('touchstart', e => { depart = e.touches.length === 1 && (visualViewport?.scale ?? 1) < 1.05 ? e.touches[0].clientX : null; }, { passive: true });
  boite.addEventListener('touchend', e => {
    const d = depart === null ? 0 : e.changedTouches[0].clientX - depart;
    if (Math.abs(d) > 60 && pieces.length > 1) avancer(d < 0 ? 1 : -1);
  });
  return {
    ouvrir(liste, premier, voirDetails = null) {
      if (!liste.length) return;
      pieces = liste;
      rang = Math.max(0, premier);
      details = voirDetails;
      boite.showModal();
      dessiner();
    },
  };
})();
