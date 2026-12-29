/** Importer en lot : déposer, nommer, classer, rattacher ; une seule fois par fichier. */
import { etat } from '../../donnees.js';
import { bouton, champ, choix, esc, liste, rond } from '../../ui/composants.js';
import { dire } from '../../ui/message.js';
import { avecFichiers, importer } from '../actions.js';
import { dateDans } from '../lecture.js';
import { TYPES } from '../types.js';
import { selecteur } from './personnes.js';

const sansExtension = nom => nom.replace(/\.\w+$/, '').replace(/[_]+/g, ' ');

export function ouvrirImport({ fichiers = [], personnes = [], surFait = () => {} } = {}) {
  const boite = Object.assign(document.createElement('dialog'), { className: 'lecteur' });
  boite.innerHTML = `<form class="doc doc-form"><h2>Importer des documents</h2>
    <label class="doc-depot"><strong>Déposez des fichiers ici</strong><span>ou touchez pour les choisir — photos ou PDF, 10 Mo chacun</span><input type="file" accept="image/*,application/pdf" multiple hidden></label>
    <ul class="doc-pages"></ul><div class="f-mode"></div><div class="f-titre">${champ('titre', 'Titre du document')}</div>
    <div class="doc-champs">${liste('type', 'Type', [['', 'D’après le titre'], ...Object.entries(TYPES)])}${champ('date', 'Date', '', 'placeholder="1919 ou 12 JAN 1919"')}
      ${champ('lieu', 'Commune')}${champ('dossier', 'Classement')}</div>
    <h3>Rattacher à</h3><div class="f-personnes"></div>
    <div class="doc-actions">${bouton('Importer', { attrs: 'type="submit"' })}${bouton('Annuler', { genre: 'doux', attrs: 'data-annuler' })}</div></form>`;
  document.body.append(boite);
  boite.showModal();
  const form = boite.firstElementChild, q = s => form.querySelector(s);
  const gens = selecteur(q('.f-personnes'), { arbre: etat.arbre, choisis: personnes });
  const lot = [];
  let mode = 'chacun';

  const montrer = () => {
    q('.doc-pages').innerHTML = lot.map((x, i) => `<li data-i="${i}"><span></span>${mode === 'chacun'
      ? `<input value="${esc(x.titre)}" aria-label="Titre">` : `<span>Page ${i + 1} — ${esc(x.fichier.name)}</span>`}${rond('fermer', 'Retirer', 'data-oter')}</li>`).join('');
    q('.f-mode').innerHTML = lot.length > 1 ? choix('data-mode', [['chacun', 'Un document par fichier'], ['un', 'Un seul document à plusieurs pages']], mode) : '';
    q('.f-titre').hidden = !(mode === 'un' && lot.length > 1);
  };
  const prendre = l => {
    lot.push(...[...l].filter(f => /^image\/|pdf$/.test(f.type)).map(f => ({ fichier: f, titre: sansExtension(f.name) })));
    montrer();
  };

  boite.addEventListener('close', () => boite.remove());
  form.addEventListener('dragover', e => { e.preventDefault(); });
  form.addEventListener('drop', e => { e.preventDefault(); prendre(e.dataTransfer.files); });
  form.addEventListener('input', e => { const li = e.target.closest('.doc-pages li'); if (li) lot[li.dataset.i].titre = e.target.value; });
  form.addEventListener('change', e => { if (e.target.type === 'file') { prendre(e.target.files); e.target.value = ''; } });
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-annuler],[data-oter],[data-mode]');
    if (!b) return;
    if (b.hasAttribute('data-annuler')) return boite.close();
    if (b.dataset.mode) mode = b.dataset.mode; else lot.splice(Number(b.closest('li').dataset.i), 1);
    montrer();
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!lot.length) return dire('Choisissez au moins un fichier.');
    const f = form.elements, un = mode === 'un' && lot.length > 1;
    const commun = Object.fromEntries(['type', 'date', 'lieu', 'dossier'].map(k => [k, f[k].value.trim()]).filter(([, v]) => v));
    if (commun.date) commun.date = commun.date.toUpperCase();
    const envoi = q('[type=submit]');
    envoi.disabled = true;
    try {
      await avecFichiers(lot.map(x => x.fichier), dire, chemins => {
        const titre = f.titre.value.trim() || lot[0].titre;
        const lots = un ? [{ titre, fichiers: chemins }] : lot.map((x, i) => ({ titre: x.titre.trim() || sansExtension(x.fichier.name), fichiers: [chemins[i]] }));
        return importer(lots, commun.date || !un || !dateDans(titre) ? commun : { ...commun, date: dateDans(titre) }, gens());
      });
      dire(un ? 'Document importé' : `${lot.length} document(s) importé(s)`);
      boite.close();
      surFait();
    } catch (err) { dire(err.message); envoi.disabled = false; }
  });
  prendre(fichiers);
}
