/** La recherche de la barre du haut : ouvrir une fiche, ou la montrer sur l'arbre. */
import { personnesProposees } from './biblio.js';
import { etat } from './donnees.js';
import { chercherPersonnes } from './recherche.js';
import { aide, esc, groupe, ligne, recherche, rond } from './components/ui/composants.js';

const MONTREES = 8;

/** `fiche(id)` et `localiser(id)` ; la boîte ne propose qu'une fois un arbre chargé. */
export function brancherRecherche(zone, { fiche, localiser }) {
  zone.innerHTML = `${recherche('Rechercher une personne…')}<div class="sous-recherche" hidden></div>`;
  const champ = zone.querySelector('input'), boite = zone.lastElementChild;
  const fermer = () => { boite.hidden = true; champ.value = ''; champ.blur(); };
  const montrer = () => {
    const saisie = champ.value.trim();
    boite.hidden = !saisie || !etat.arbre;
    if (boite.hidden) return;
    const trouves = chercherPersonnes(personnesProposees(etat.arbre), saisie);
    boite.innerHTML = groupe('', trouves.slice(0, MONTREES).map(p => `<div class="rangee">${
      ligne({ titre: p.nom, detail: p.detail, apres: '', attrs: `data-choisir="${esc(p.id)}"` })}${rond('cible', `Localiser ${p.nom} sur l’arbre`, `data-localiser="${esc(p.id)}"`)}</div>`).join(''))
      + (trouves.length ? '' : aide('Personne ne correspond.')) + (trouves.length > MONTREES ? aide(`${trouves.length - MONTREES} autres : précisez.`) : '');
  };
  champ.addEventListener('input', montrer);
  champ.addEventListener('keydown', e => { if (e.key === 'Escape') fermer(); });
  boite.addEventListener('click', e => {
    const b = e.target.closest('[data-choisir],[data-localiser]');
    if (!b) return;
    const { choisir, localiser: cible } = b.dataset;
    fermer();
    if (cible) localiser(cible);
    else fiche(choisir);
  });
  document.addEventListener('pointerdown', e => { if (!zone.contains(e.target)) boite.hidden = true; });
  addEventListener('hashchange', fermer);
}
