/** Le panneau d’affichage : aperçu en direct, sans modifier le moteur du graphe. */
import { monterFiltres } from '../filtres-arbre.js';
import { bouton, icone, rond } from '../ui/composants.js';

export function ouvrirPanneau({ recentrer, redessiner }) {
  if (document.querySelector('.panneau[open]')) return;
  const d = Object.assign(document.createElement('dialog'), { className: 'tiroir panneau' });
  d.setAttribute('aria-labelledby', 'affichage-titre');
  d.innerHTML = `<header class="tiroir-tete"><div class="affichage-titre">${icone('curseurs')}<div><strong id="affichage-titre">Affichage de l’arbre</strong><small>Choisissez les personnes visibles.</small></div></div>${rond('fermer', 'Fermer', 'data-fermer')}</header><div class="tiroir-corps"></div>
    <footer class="panneau-pied"><span class="affichage-etat" role="status" aria-live="polite"></span><div>${bouton('Réinitialiser', { genre: 'doux', attrs: 'data-zero' })}${bouton('Recentrer', { genre: 'doux', attrs: 'data-recentrer' })}${bouton('Terminé', { attrs: 'data-fermer' })}</div></footer>`;
  document.body.append(d);
  const etat = d.querySelector('.affichage-etat');
  let demande = false, enCours = null, attente = null;
  // Un seul calcul à la fois, même lorsque plusieurs réglages changent rapidement.
  const actualiser = () => {
    clearTimeout(attente);
    if (enCours || !demande) return enCours;
    enCours = (async () => {
      while (demande) {
        demande = false;
        await redessiner();
      }
      etat.textContent = 'Arbre actualisé';
    })().catch(() => { etat.textContent = 'Impossible d’actualiser l’arbre. Réessayez.'; })
      .finally(() => { enCours = null; });
    return enCours;
  };
  const filtres = monterFiltres(d.querySelector('.tiroir-corps'), () => {
    demande = true;
    etat.textContent = 'Actualisation de l’arbre…';
    clearTimeout(attente);
    attente = setTimeout(actualiser, 120);
  });
  d.addEventListener('click', async e => {
    if (e.target.closest('[data-zero]')) filtres.reinitialiser();
    else if (e.target.closest('[data-recentrer]')) { await actualiser(); recentrer(); }
    else if (e.target === d || e.target.closest('[data-fermer]')) d.close();
  });
  d.addEventListener('close', async () => {
    d.remove();
    await actualiser();
    document.querySelector('.arbre-toile [data-options]')?.focus({ preventScroll: true });
  });
  d.showModal();
}
