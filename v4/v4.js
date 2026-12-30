/* Ce que la maquette n'avait pas : la vraie carte et le vrai arbre, à la place de ses tableaux. */
window.V4ext = (() => {
  let carte, cadre;
  const sombre = () => (document.documentElement.style.colorScheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
  const theme = () => cadre?.contentWindow.postMessage({ theme: sombre() ? 'sombre' : 'clair' }, location.origin);
  function placer(zone) {
    const r = zone.getBoundingClientRect();
    Object.assign(cadre.style, { top: `${r.top + scrollY}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${Math.max(360, innerHeight - r.top - scrollY)}px` });
  }
  function arbre(app) {
    const zone = app.querySelector('[data-v4-arbre]');
    if (!zone) { if (cadre) cadre.style.visibility = 'hidden'; return; }
    if (!cadre) {                    // créé une fois : l'arbre garde sa place quand on revient
      cadre = Object.assign(document.createElement('iframe'), { id: 'v4-arbre', title: 'Arbre familial', src: '../v3/arbre.html' });
      document.body.append(cadre);
      addEventListener('message', e => {
        if (e.source !== cadre.contentWindow) return;
        if (e.data.pret) theme();
        if (e.data.fiche) window.V4ouvrir(V4.ids.indexOf(e.data.fiche));
      });
      addEventListener('resize', () => { const z = document.querySelector('[data-v4-arbre]'); if (z) placer(z); });
    }
    cadre.style.visibility = 'visible';
    placer(zone);
  }
  function lieux(app) {
    const boite = app.querySelector('[data-v4-carte]');
    carte?.remove(); carte = null;
    if (!boite || !window.L) return;
    carte = L.map(boite).setView([48, -3.4], 8);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(carte);
    for (const [nom, pos] of Object.entries(V4.lieux)) {
      const liste = V4.usages[nom];
      L.circleMarker(pos, { radius: 6 + liste.length, color: '#fff', weight: 2, fillColor: '#6653bf', fillOpacity: .9 }).addTo(carte)
        .bindPopup(`<strong>${nom}</strong>${liste.map(p => `<br><button type="button" data-v4-fiche="${p.i}">${p.nom}</button>`).join('')}`);
    }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-v4-fiche]'); if (b) window.V4ouvrir(Number(b.dataset.v4Fiche)); });
  return { apres(app) { arbre(app); lieux(app); }, theme };
})();
