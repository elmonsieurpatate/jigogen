/** Le tiroir « Affichage » par-dessus le graphe ; l'arbre se redessine en le fermant. */
import { monterFiltres } from '../filtres-arbre.js';
import { bouton, rond } from '../ui/composants.js';

/** `recentrer`, `redessiner` : ce que le graphe sait faire. */
export function ouvrirPanneau({ recentrer, redessiner }) {
  const d = Object.assign(document.createElement('dialog'), { className: 'tiroir panneau' });
  d.innerHTML = `<div class="tiroir-tete"><strong>Affichage</strong>${rond('fermer', 'Fermer', 'data-fermer')}</div><div class="tiroir-corps"></div>
    <div class="panneau-pied">${bouton('Réinitialiser', { genre: 'doux', attrs: 'data-zero' })}${bouton('Recentrer', { attrs: 'data-recentrer' })}</div>`;
  document.body.append(d);
  let change = false;
  const filtres = monterFiltres(d.querySelector('.tiroir-corps'), supprime => {
    change = true;
    if (supprime) d.close();                 // supprimer un repli : on montre tout de suite le résultat
  });
  d.addEventListener('click', e => {
    if (e.target.closest('[data-zero]')) filtres.reinitialiser();
    else if (e.target.closest('[data-recentrer]')) d.close('recentrer');
    else if (e.target === d || e.target.closest('[data-fermer]')) d.close();
  });
  d.addEventListener('close', async () => {
    d.remove();
    if (change) await redessiner();
    if (d.returnValue === 'recentrer') recentrer();
  });
  d.showModal();
}
