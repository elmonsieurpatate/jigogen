import { arbreFamilial } from '../modele.js';
/** Ce qui reste à vérifier dans l'arbre. */
import { incoherences } from '../controles.js';
import { etat } from '../donnees.js';
import { carte, tete } from '../ui/composants.js';

export function ecranQualite(zone) {
  const gens = [...arbreFamilial(etat.arbre).personnes.values()];
  const mesures = [['Fiches sans source', 'Personnes à documenter.', gens.filter(p => !p.citations).length],
    ['Incohérences', 'Dates ou liens à vérifier.', incoherences(arbreFamilial(etat.arbre)).length],
    ['Fiches sans date de naissance', 'Pensez aux actes d’état civil.', gens.filter(p => !p.naissance?.date).length]];
  zone.innerHTML = tete('Qualité des données', 'À traiter') + carte(mesures.map(([titre, detail, n]) =>
    `<div class="reglage-rang"><div><strong>${titre}</strong><small>${detail}</small></div><b>${n}</b></div>`).join(''));
}
