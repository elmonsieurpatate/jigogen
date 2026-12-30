/* Avant l'affichage : la direction graphique et le thème retenus. */
(function () {
  const racine = document.documentElement;
  const lire = (cle, defaut) => { try { return localStorage.getItem(cle) || defaut; } catch { return defaut; } };
  const styles = { a: 'nova', b: 'sera', c: 'luma' };
  window.apparence = {
    da: () => racine.dataset.da,
    sombre: () => racine.classList.contains('dark'),
    choisir(da, sombre) {
      racine.dataset.da = da;
      racine.classList.toggle('dark', sombre);
      const lien = document.getElementById('bibliotheque');
      if (lien) lien.href = `vendor/basecoat-${styles[da]}.cdn.min.css`;
      try { localStorage.setItem('v2-da', da); localStorage.setItem('v2-sombre', sombre ? '1' : '0'); } catch { /* sans mémoire */ }
    },
  };
  const demande = new URLSearchParams(location.search).get('da');
  const da = styles[demande] ? demande : lire('v2-da', 'a');
  const sombre = lire('v2-sombre', matchMedia('(prefers-color-scheme: dark)').matches ? '1' : '0') === '1';
  window.apparence.choisir(styles[da] ? da : 'a', sombre);
  addEventListener('DOMContentLoaded', () => window.apparence.choisir(racine.dataset.da, window.apparence.sombre()));
}());
