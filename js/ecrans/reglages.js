/** Paramètres : l'apparence et l'arbre affiché. */
import { affichage, regler, TOUTES } from '../affichage.js';
import { centre, etat, partirDe } from '../donnees.js';
import { NIVEAUX } from '../filtres.js';
import { bouton, carte, liste, tete } from '../components/ui/composants.js';
import { dire } from '../ui/message.js';
import { choixPersonnes } from '../ui/personne.js';
import { monterApparence } from './apparence.js';

const NOMBRES = [...[0, 1, 2, 3, 4, 5, 6].map(n => [n, n]), [TOUTES, 'Toutes']];
const SURLIGNAGES = [['', 'Rien'], ...NIVEAUX.map((n, i) => [`fiabilite:${i}`, n]), ...[0, 1, 2, 3, 4].map(i => [`generation:${i}`, `Génération ${i}`])];
const REGLAGES = [
  ['profondeurAscendante', 'Générations au-dessus', 'Parents, grands-parents…', NOMBRES],
  ['profondeurDescendante', 'Générations en dessous', 'Enfants, petits-enfants…', NOMBRES],
  ['collateraux', 'Collatéraux', 'Frères, sœurs, oncles…', [['aucun', 'Aucun'], ['lignee', 'Lignée'], ['tous', 'Tous']]],
  ['conjointsCollateraux', 'Conjoints des collatéraux', '', [['oui', 'Oui'], ['non', 'Non']]],
  ['colorerPar', 'Colorer par', 'La couleur des fiches.', [['fiabilite', 'Fiabilité'], ['generation', 'Génération'], ['patronyme', 'Nom'], ['aucun', 'Aucun']]],
  ['surligner', 'Surligner', 'Fait ressortir une partie.', SURLIGNAGES],
];

const reglage = (titre, detail, controle) => `<div class="reglage-rang"><div><strong>${titre}</strong>${detail ? `<small>${detail}</small>` : ''}</div>${controle}</div>`;
const selecteur = (cle, titre, options, actif) => liste(cle, '', options, actif, `data-reglage="${cle}" aria-label="${titre}"`);

function arbreAffiche() {
  if (!etat.arbre?.personnes.size) return '';
  const moi = reglage('Moi', 'Le point de départ de l’arbre à chaque ouverture.', selecteur('moi', 'Moi', choixPersonnes(etat.arbre), centre()));
  return carte(moi + REGLAGES.map(([cle, titre, detail, options]) => reglage(titre, detail, selecteur(cle, titre, options, affichage[cle]))).join(''),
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
