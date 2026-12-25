/* Thème clair / sombre / système. Script classique chargé dans <head>, pour
   que la page ne s'affiche jamais d'abord dans la mauvaise couleur.
   Sombre par défaut ; le choix fait sur cet appareil est gardé. */
(function () {
  var systeme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  var choix = 'sombre';
  try { choix = localStorage.getItem('genea-theme') || 'sombre'; } catch (e) { /* pas de stockage */ }

  function appliquer(nouveau) {
    if (nouveau) choix = nouveau;
    try { localStorage.setItem('genea-theme', choix); } catch (e) { /* pas de stockage */ }
    var clair = choix === 'clair' || (choix === 'systeme' && !!systeme && systeme.matches);
    document.documentElement.dataset.theme = clair ? 'light' : 'dark';
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = clair ? '#ffffff' : '#13161c';
    var select = document.getElementById('theme-switcher');
    if (select) select.value = choix;
    if (window._surTheme) window._surTheme();
  }

  window.appliquerTheme = appliquer;
  /* le fond de la scène 3D suit le thème, sauf couleur choisie à la main */
  window.fondScene = function (couleur) {
    return document.documentElement.dataset.theme === 'light' && couleur === '#000000' ? '#e9ecf1' : couleur;
  };
  if (systeme && systeme.addEventListener) systeme.addEventListener('change', function () { appliquer(); });
  appliquer();
  document.addEventListener('DOMContentLoaded', function () { appliquer(); });
})();
