/** Le panneau des filtres et les proches de la personne choisie. */
import { bouton, carte, champ, esc, liste, puces, rond } from '../components/ui/composants.js';

const AUTOUR = [['parents', 'Parents'], ['conjoints', 'Conjoint(s)'], ['enfants', 'Enfants'], ['fratrie', 'Frères et sœurs'], ['ascendants', 'Ascendants'], ['descendants', 'Descendants']];

export const blocPersonne = (p, autour) => carte(`<div class="choisie-tete"><span><strong>${esc(p.nom)}</strong><small>${esc(p.detail)}</small></span>${rond('fermer', 'Ne plus filtrer sur cette personne', 'data-oublier')}</div>
  <p class="aide">Ajouter les documents de</p>${puces('data-autour', AUTOUR, k => Boolean(autour[k]))}`, { classe: 'carte-corps' });

const annee = (nom, titre, valeur, exemple) => champ(nom, titre, valeur, `type="number" inputmode="numeric" placeholder="${exemple ?? ''}"`);
const uniques = l => [...new Set(l.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')).map(v => [v, v]);
const menuDe = (nom, titre, options, actif, tous) => liste(nom, titre, [['', tous], ...options], actif);

export function panneau(filtre, documents, ctx) {
  const noms = uniques(documents.flatMap(d => d.personnes.map(id => ctx.gens.get(id)?.patronyme)));
  const annees = documents.map(d => d.annee).filter(Boolean);
  return carte(menuDe('nom', 'Patronyme', noms, filtre.nom, 'Tous')
    + menuDe('branche', 'Branche', [['-1', 'Paternelle'], ['1', 'Maternelle']], filtre.branche, 'Toutes')
    + menuDe('commune', 'Commune', uniques(documents.map(d => d.commune)), filtre.commune, 'Toutes')
    + menuDe('niveau', 'Certitude', [['3', 'Prouvée'], ['2', 'Probable'], ['1', 'Douteuse'], ['0', 'Non fiable'], ['-1', 'Non évaluée']], filtre.niveau, 'Toutes')
    + annee('de', 'De l’année', filtre.de, annees.length ? Math.min(...annees) : '')
    + annee('a', 'À l’année', filtre.a, annees.length ? Math.max(...annees) : '')
    + bouton('Tout effacer', { genre: 'doux', attrs: 'data-effacer' }), { classe: 'carte-corps filtres' });
}
