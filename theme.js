/* Le thème de tout le site. Script classique, chargé dans <head> pour que la page
   ne s'affiche jamais d'abord dans la mauvaise couleur. */
(function () {
  const CLE = 'genea-theme-2';
  const clairSysteme = matchMedia('(prefers-color-scheme: light)');
  // « mode » : ce que le reste de l'application appelle clair ou sombre
  const THEMES = [
    { id: 'clair', nom: 'Clair', mode: 'light', fond: '#f2f5fc' },
    { id: 'sombre', nom: 'Sombre', mode: 'dark', fond: '#101426' },
    { id: 'systeme', nom: 'Système' },
    { id: 'v4-graphite', nom: 'Graphite', mode: 'dark', fond: '#101318' },
    { id: 'v4-ardoise', nom: 'Ardoise', mode: 'dark', fond: '#15181d' },
    { id: 'v4-minuit', nom: 'Minuit', mode: 'dark', fond: '#0c1424' },
    { id: 'v4-foret', nom: 'Forêt', mode: 'dark', fond: '#101915' },
    { id: 'v4-carbone', nom: 'Carbone', mode: 'dark', fond: '#111111' },
    { id: 'v4-terre-brulee', nom: 'Terre brûlée', mode: 'dark', fond: '#191412' },
    { id: 'v8-sombre', nom: 'v8 - Sombre', mode: 'dark', fond: '#10232d' },
    { id: 'v8-clair', nom: 'v8 - Clair', mode: 'light', fond: '#f4f7f8' },
    { id: 'v8-aube', nom: 'v8 - Aube rose', mode: 'light', fond: '#faf0ec' },
    { id: 'v8-atlas', nom: 'v8 - Atlas papier', mode: 'light', fond: '#f4efe4' },
    { id: 'v8-embruns', nom: 'v8 - Embruns', mode: 'light', fond: '#edf3f3' },
    { id: 'v8-herbier', nom: 'v8 - Herbier', mode: 'light', fond: '#eff2e7' },
    { id: 'v8-ardoise', nom: 'v8 - Ardoise lilas', mode: 'light', fond: '#eeedf6' },
    { id: 'v8-terre', nom: 'v8 - Terre cuite', mode: 'light', fond: '#f5ece1' },
  ];
  const choix = () => {
    try { const c = localStorage.getItem(CLE); return THEMES.some(t => t.id === c) ? c : 'sombre'; } catch { return 'sombre'; }
  };
  function appliquer() {
    let t = THEMES.find(x => x.id === choix());
    if (!t.mode) t = THEMES[clairSysteme.matches ? 0 : 1];
    const { dataset } = document.documentElement;
    dataset.theme = t.mode;
    if (t.id !== 'clair' && t.id !== 'sombre') dataset.palette = t.id; else delete dataset.palette;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.fond);
  }
  window.theme = {
    liste: THEMES,
    choix,
    choisir(c) { try { localStorage.setItem(CLE, c); } catch { /* sans mémoire */ } appliquer(); },
  };
  clairSysteme.addEventListener('change', appliquer);
  appliquer();
})();
