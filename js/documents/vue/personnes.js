/** Choisir des personnes identifiées (par leur fiche), avec leur rôle. */
import { personnesProposees } from '../../annuaire.js';
import { propositions } from '../../ecrans/propositions.js';
import { esc, recherche, rond } from '../../ui/composants.js';
import { ROLES } from '../roles.js';

/** Rend une fonction qui donne le choix courant : [{ id, role }]. */
export function selecteur(zone, { arbre, choisis = [], roles = true, surChange = () => {} }) {
  let liste = choisis.map(p => ({ role: '', ...p })).filter(p => arbre.personnes.has(p.id));
  const gens = personnesProposees(arbre);
  zone.className = 'choix-personnes';
  zone.innerHTML = `<ul></ul>${recherche('Ajouter une personne…')}<div></div>`;
  const champ = zone.querySelector('input'), boite = zone.lastElementChild, ul = zone.firstElementChild;
  const menuRole = actif => `<select aria-label="Rôle">${[['', 'Rôle automatique'], ...[...new Set([...ROLES, actif].filter(Boolean))].map(r => [r, r])]
    .map(([v, n]) => `<option value="${esc(v)}"${v === actif ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
  const montrer = () => {
    ul.innerHTML = liste.map((p, i) => `<li data-i="${i}"><span>${esc(arbre.personnes.get(p.id).nom)}</span>${roles ? menuRole(p.role) : ''}${rond('fermer', 'Retirer', 'data-oter')}</li>`).join('');
  };
  champ.addEventListener('input', e => {
    e.stopPropagation();
    boite.innerHTML = propositions(gens.filter(g => !liste.some(p => p.id === g.id)), champ.value, g => `data-pris="${esc(g.id)}"`);
  });
  zone.addEventListener('change', e => {
    e.stopPropagation();
    const li = e.target.closest('li');
    if (li) { liste[li.dataset.i].role = e.target.value; surChange(liste); }
  });
  zone.addEventListener('click', e => {
    const b = e.target.closest('[data-pris],[data-oter]');
    if (!b) return;
    e.stopPropagation();
    e.preventDefault();
    if (b.dataset.pris) { liste.push({ id: b.dataset.pris, role: '' }); champ.value = ''; boite.innerHTML = ''; } else liste = liste.filter((_, i) => i !== Number(b.closest('li').dataset.i));
    montrer();
    surChange(liste);
  });
  montrer();
  return () => liste;
}
