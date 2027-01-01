/** Une personne dans une liste. */
import { esc } from './html.js';
import { ligne } from '../components/ui/composants.js';

export const vie = p => (p.dates.some(Boolean) ? p.dates.map(a => a || '?').join(' – ') : '');
export const avatar = (p, classe = '') => `<span class="avatar ${p.sexe === 'F' ? 'F' : ''} ${classe}" aria-hidden="true">${esc((p.prenom[0] ?? '') + (p.patronyme[0] ?? '') || '?')}</span>`;
/** Ouvre la fiche (app.js écoute data-fiche). */
export const lignePersonne = (p, { detail = vie(p), apres } = {}) =>
  ligne({ titre: p.nom, detail, avant: avatar(p), apres, href: '#', attrs: `data-fiche="${esc(p.id)}"` });

/** Tout le monde pour une liste déroulante : [id, « Nom Prénom »], rangés. */
export const choixPersonnes = arbre => [...arbre.personnes.values()]
  .sort((a, b) => a.patronyme.localeCompare(b.patronyme, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'))
  .map(p => [p.id, `${p.patronyme} ${p.prenom}`.trim() || p.nom]);
