/* ?theme=sombre ou clair force le thème ; sinon celui de l'appareil. */
(function () {
  const t = new URLSearchParams(location.search).get('theme');
  const sombre = t ? t === 'sombre' : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
}());
