/** Paramètres : l'apparence et l'arbre affiché. */
import { regler } from '../affichage.js';
import { centre, etat, partirDe } from '../donnees.js';
import { reglage, reglagesArbre, selecteur } from '../reglages-arbre.js';
import { bouton, carte, tete } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { choixPersonnes } from '../ui/personne.js';
import { monterApparence } from './apparence.js';

function arbreAffiche() {
  if (!etat.arbre?.personnes.size) return '';
  const moi = reglage('Moi', 'Le point de départ de l’arbre à chaque ouverture.', selecteur('moi', 'Moi', choixPersonnes(etat.arbre), centre()));
  return carte(moi + reglagesArbre(),
    { titre: 'Arbre affiché', sous: 'Personne n’est supprimé : le reste est seulement hors champ' });
}

const ENREGISTRER = {
  moi: async v => { await partirDe(v); dire('Enregistré'); },
};

export function ecranReglages(zone, { recharger }) {
  zone.innerHTML = `${tete('Paramètres', 'Au rechargement, tout revient à zéro, sauf l’apparence et « Moi ».')}
    <div></div>${arbreAffiche()}<p class="centre">${bouton('✓ Valider et voir l’arbre', { href: '#arbre' })}</p>`;
  const apparence = zone.children[1];
  monterApparence(apparence, () => recharger());
  zone.onchange = async e => {
    const { reglage: cle } = e.target.dataset;
    if (!cle) return;
    try {
      if (ENREGISTRER[cle]) await ENREGISTRER[cle](e.target.value);
      else regler(cle, e.target.value);
    } catch (err) { dire(err.message); }
  };
}
