/** La colonne des filtres. */
import { bouton, champ, liste } from '../../ui/composants.js';
import { CONTENUS, ETATS, NIVEAUX, TYPES } from '../types.js';

const uniques = l => [...new Set(l.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')).map(v => [v, v]);
/** Chaque choix avec son nombre de documents. */
const comptes = (noms, combien) => Object.entries(noms).map(([v, n]) => [v, combien(v), n]).filter(([, c]) => c).map(([v, c, n]) => [v, `${n} (${c})`]);

export function filtresHtml(f, documents) {
  const menu = (nom, titre, options, tous) => liste(nom, titre, [['', tous], ...options], f[nom]);
  return menu('type', 'Type', comptes(TYPES, v => documents.filter(d => d.type === v).length), 'Tous')
    + menu('contenu', 'Contenu', comptes(CONTENUS, v => documents.filter(d => d.contenus.includes(v)).length), 'Tous')
    + menu('etat', 'À traiter', comptes(ETATS, v => documents.filter(d => d.etats.includes(v)).length), 'Tout')
    + menu('niveau', 'Certitude', [...Object.entries(NIVEAUX).reverse(), ['-1', 'Non évaluée']], 'Toutes')
    + menu('commune', 'Commune', uniques(documents.map(d => d.lieu)), 'Toutes')
    + menu('dossier', 'Classement', uniques(documents.map(d => d.dossier)), 'Tous')
    + `<div class="doc-annees">${champ('de', 'De', f.de, 'type="number" inputmode="numeric" placeholder="année"')}${champ('a', 'À', f.a, 'type="number" inputmode="numeric" placeholder="année"')}</div>`
    + bouton('Tout effacer', { genre: 'doux', attrs: 'data-effacer' });
}
