/* Ce que la maquette n'avait pas : le vrai arbre et la vraie carte, à la place de ses tableaux. */
window.V4ext = (() => {
  const cadres = {};
  let cherche = '', gardee = null;
  function placer(cadre, zone) {
    const r = zone.getBoundingClientRect();
    Object.assign(cadre.style, { top: `${r.top + scrollY}px`, left: `${r.left}px`, width: `${r.width}px`, height: `${Math.max(360, innerHeight - r.top - scrollY)}px` });
  }
  function creer(vue) {            // créé une fois : l'arbre garde sa place quand on revient
    const gestion = vue.startsWith('gestion-');
    const src = gestion ? `ecran.html?vue=gestion&page=${vue.slice(8)}` : `ecran.html?vue=${vue}${vue === 'arbre' && cherche ? `&localiser=${encodeURIComponent(cherche)}` : ''}`;
    if (vue === 'arbre') cherche = '';
    const title = { arbre: 'Arbre familial', carte: 'Carte des lieux', parente: 'Calcul de parenté' }[vue] ?? 'Gestion';
    const cadre = Object.assign(document.createElement('iframe'), { className: 'v4-cadre', id: `v4-${vue}`, title, src });
    document.body.append(cadre);
    return cadre;
  }
  const theme = () => document.documentElement.style.colorScheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const teinter = cadre => cadre.contentWindow.postMessage({ theme: theme() }, location.origin);
  addEventListener('message', e => {
    if (e.origin !== location.origin) return;
    if (e.data.fiche) window.V4ouvrir(V4.ids.indexOf(e.data.fiche));
    if (e.data.page) window.V4aller(e.data.page);
    // un réglage a changé (logo, « moi », import…) : on relit, sans fermer l'écran qui l'a fait
    if (e.data.relu) { gardee = e.source; V4relire().then(() => window.V4redessiner()).finally(() => { gardee = null; }); }
  });
  addEventListener('resize', () => { const z = document.querySelector('[data-v4-cadre]'); if (z) placer(cadres[z.dataset.v4Cadre], z); });
  // après une écriture, l'arbre et la carte seront redessinés à la prochaine visite
  addEventListener('v4-relu', () => { for (const [vue, c] of Object.entries(cadres)) { if (c.contentWindow === gardee) continue; c.remove(); delete cadres[vue]; } });
  return {
    /** Le prochain affichage de l'arbre se centre sur cette personne. */
    localiser(id) { cherche = id; cadres.arbre?.remove(); delete cadres.arbre; },
    theme: () => Object.values(cadres).forEach(teinter),
    apres(app) {
      const zone = app.querySelector('[data-v4-cadre]');
      for (const c of Object.values(cadres)) c.style.visibility = 'hidden';
      if (!zone) return;
      const vue = zone.dataset.v4Cadre, cadre = cadres[vue] ??= creer(vue);
      cadre.style.visibility = 'visible';
      placer(cadre, zone);
    },
  };
})();
