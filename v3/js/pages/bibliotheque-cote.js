/** La colonne des dossiers : des lignes en retrait, dépliables à la demande. */
import { esc, ic, ico } from '../ui.js';
import * as c from './classement.js';

export const CORBEILLE = 'corbeille';
export const adresse = (espace, id) => (!id ? `#${espace}` : id === 'non-classes' || id === CORBEILLE ? `#${espace}/${id}` : `#${espace}/d/${id}`);
const ouverts = new Set(JSON.parse(localStorage.getItem('ouverts') ?? '["m-photos","n-ker"]'));
export function deplier(fid, oui = !ouverts.has(fid)) {
  if (oui) ouverts.add(fid); else ouverts.delete(fid);
  localStorage.setItem('ouverts', JSON.stringify([...ouverts]));
}
export const compte = (espace, fid) => c.descendance(espace, fid).reduce((n, x) => n + c.contenu(espace, x).length, 0);

const branche = (espace, parent, niveau, ici) => c.sousDossiers(espace, parent).map(d => {
  const enfants = c.sousDossiers(espace, d.id).length, ouvert = enfants && ouverts.has(d.id);
  return `<div class="dos" style="--niveau:${niveau}" draggable="true" data-glisse="dossier:${d.id}" data-depose="${d.id}">
    ${enfants ? `<button type="button" class="dos-pli" data-action="plier" data-id="${d.id}" aria-expanded="${Boolean(ouvert)}" aria-label="Sous-dossiers de ${esc(d.nom)}">${ic(ouvert ? 'bas' : 'd')}</button>` : '<span class="dos-pli"></span>'}
    <a class="dos-nom" href="${adresse(espace, d.id)}"${d.id === ici ? ' aria-current="page"' : ''}>${ic('dossier')}<span>${esc(d.nom)}</span><em>${compte(espace, d.id)}</em></a>
    ${ico('points', `Actions du dossier ${d.nom}`, `data-action="actions-dossier" data-id="${d.id}"`)}</div>${ouvert ? branche(espace, d.id, niveau + 1, ici) : ''}`;
}).join('');

export function cote(espace, racine, ici, avecCorbeille) {
  const fixe = (id, icone, nom) => `<a class="lien" href="${adresse(espace, id)}"${id === ici ? ' aria-current="page"' : ''} data-depose="${id === 'non-classes' ? '' : id}">${ic(icone)}<span>${nom}</span></a>`;
  return `<h3>Bibliothèque</h3><div class="med-fixes">${fixe('', 'dossierOuvert', racine)}${fixe('non-classes', 'boite', 'Non classés')}${avecCorbeille ? fixe(CORBEILLE, 'corbeille', 'Corbeille') : ''}</div>
    <div class="med-arbre"><h3>Vos dossiers ${ico('nouveauDossier', 'Nouveau dossier', 'data-action="nouveau-dossier"')}</h3>${branche(espace, '', 0, ici)}</div>`;
}
