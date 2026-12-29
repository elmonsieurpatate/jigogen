/** Les documents et les personnes liés à une note de recherche. */
import { trouver } from '../documents/catalogue.js';
import { nettoyer } from '../documents/lecture.js';
import { selecteur } from '../documents/vue/personnes.js';
import { etat } from '../donnees.js';
import { agir } from '../notes.js';
import { bouton, esc, recherche, rond } from '../ui/composants.js';
import { dire } from '../ui/message.js';

export function monterLiens(zone, note) {
  const liens = { documents: [...note.liens.documents], personnes: [...note.liens.personnes] };
  let ouvert = false;
  const docs = () => liens.documents.map(c => [c, trouver(etat.documents, c)]).filter(([, d]) => d);
  const garder = async () => {
    try { await agir('lier', { id: note.id, liens }); } catch (e) { dire(e.message); }
  };
  const montrer = () => {
    const gens = liens.personnes.map(id => etat.arbre.personnes.get(id)).filter(Boolean);
    zone.innerHTML = `<ul class="doc-gens">${docs().map(([c, d]) => `<li><a href="#" data-document="${esc(d.cle)}">${esc(d.titre)}</a>${
      ouvert ? rond('fermer', 'Délier', `data-delier="${esc(c)}"`) : '<span>Document</span>'}</li>`).join('')}${
      ouvert ? '' : gens.map(p => `<li><a href="#" data-fiche="${esc(p.id)}">${esc(p.nom)}</a><span>Personne</span></li>`).join('')}</ul>
      ${ouvert ? `<h3 class="doc-groupe">Personnes</h3><div class="f-personnes"></div><h3 class="doc-groupe">Documents</h3>${recherche('Ajouter un document…')}<ul class="doc-gens"></ul>` : ''}
      ${bouton(ouvert ? 'Terminé' : 'Lier des documents ou des personnes', { genre: 'doux', attrs: 'data-lier' })}`;
    if (!ouvert) return;
    selecteur(zone.querySelector('.f-personnes'), {
      arbre: etat.arbre, roles: false, choisis: liens.personnes.map(id => ({ id })),
      surChange: async l => { liens.personnes = l.map(p => p.id); await garder(); },
    });
  };
  zone.addEventListener('input', e => {
    e.stopPropagation();
    if (e.target.closest('.f-personnes') || e.target.type !== 'search') return;
    const mots = nettoyer(e.target.value).split(' ').filter(Boolean);
    const trouves = mots.length ? etat.documents.filter(d => !liens.documents.includes(d.cle) && mots.every(m => nettoyer(`${d.titre} ${d.lieu} ${d.annee ?? ''}`).includes(m))).slice(0, 8) : [];
    zone.lastElementChild.previousElementSibling.innerHTML = trouves.map(d => `<li><button type="button" class="arc-pris" data-prendre="${esc(d.cle)}">${esc(d.titre)}</button></li>`).join('');
  });
  zone.addEventListener('click', async e => {
    const b = e.target.closest('[data-lier],[data-prendre],[data-delier]');
    if (!b) return;
    e.stopPropagation();
    if (b.dataset.prendre) liens.documents.push(b.dataset.prendre);
    else if (b.dataset.delier) liens.documents = liens.documents.filter(c => c !== b.dataset.delier);
    else ouvert = !ouvert;
    montrer();
    await garder();
  });
  montrer();
}
