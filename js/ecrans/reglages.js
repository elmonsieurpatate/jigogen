import { arbreFamilial } from '../modele.js';
/** Paramètres : l'apparence et l'arbre affiché. */
import { centre, etat, partirDe } from '../donnees.js';
import { monterFiltres } from '../filtres-arbre.js';
import { bouton, carte, liste, tete } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { choixPersonnes } from '../ui/personne.js';
import { monterApparence } from './apparence.js';

function arbreAffiche() {
  if (!arbreFamilial(etat.arbre)?.personnes.size) return '';
  const moi = liste('moi', 'Moi : le point de départ de l’arbre', choixPersonnes(arbreFamilial(etat.arbre)), centre(), 'data-moi-choix');
  return carte(`<div class="carte-corps">${moi}</div><div data-filtres></div>`,
    { titre: 'Arbre affiché', sous: 'Personne n’est supprimé : le reste est seulement hors champ' });
}

export function ecranReglages(zone, { recharger }) {
  zone.innerHTML = `${tete('Paramètres', 'Au rechargement, tout revient à zéro, sauf l’apparence et « Moi ».')}
    <div></div>${arbreAffiche()}<p class="centre">${bouton('✓ Valider et voir l’arbre', { href: '#arbre' })}</p>`;
  monterApparence(zone.children[1], () => recharger());
  const filtres = zone.querySelector('[data-filtres]');
  if (filtres) monterFiltres(filtres);
  zone.onchange = async e => {
    if (!e.target.hasAttribute('data-moi-choix')) return;
    try {
      await partirDe(e.target.value);
      dire('Enregistré');
      ecranReglages(zone, { recharger });
    } catch (err) { dire(err.message); }
  };
}
