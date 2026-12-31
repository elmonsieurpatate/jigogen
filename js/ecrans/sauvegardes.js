/** La carte « Sauvegardes » : en faire, en restaurer, en télécharger, en supprimer. */
import { etat } from '../donnees.js';
import { adresseSauvegarde, envoyer, lire } from '../serveur.js';
import { bouton, coche, esc, vide } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { remplacer } from './fichiers.js';

/** « 2026-01-31_14-05-09_avant-import.ged » → « 31/01/2026 à 14:05 · avant import » */
export function titreSauvegarde(nom) {
  const m = /^(\d{4})-(\d\d)-(\d\d)_(\d\d)-(\d\d)-\d\d(?:_([a-z-]+))?\.ged$/.exec(nom);
  return m ? `${m[3]}/${m[2]}/${m[1]} à ${m[4]}:${m[5]}${m[6] ? ` · ${m[6].replace(/-/g, ' ')}` : ''}` : nom;
}

const sauvegarde = s => `<div class="rangee entier">${coche('choisie', `<span><strong>${esc(titreSauvegarde(s.nom))}</strong><small>${s.personnes} personnes</small></span>`, false)
  .replace('type="checkbox"', `type="checkbox" value="${esc(s.nom)}"`)}
  <button type="button" class="lien" data-restaurer="${esc(s.nom)}">Restaurer</button><a class="lien" href="${esc(adresseSauvegarde(s.nom))}" download>Télécharger</a></div>`;

export function monterSauvegardes(zone, { recharger }) {
  zone.innerHTML = `${bouton('Sauvegarder maintenant', { attrs: 'data-sauver' })}<div class="liste-sauvegardes"></div>`;
  const liste = zone.lastElementChild;
  const choisies = () => [...liste.querySelectorAll('[name=choisie]:checked')].map(c => c.value);
  const dessiner = async () => {
    const { sauvegardes } = await lire('backups.php');
    liste.innerHTML = sauvegardes.length ? `<div class="outils">${coche('tout', 'Tout sélectionner', false)}${bouton('Supprimer', { genre: 'doux', attrs: 'data-oublier disabled' })}</div>${
      sauvegardes.map(sauvegarde).join('')}` : vide('Aucune sauvegarde pour l’instant.');
  };
  zone.onchange = e => {
    if (e.target.name === 'tout') liste.querySelectorAll('[name=choisie]').forEach(c => { c.checked = e.target.checked; });
    const n = choisies().length, supprimer = liste.querySelector('[data-oublier]');
    supprimer.disabled = !n;
    supprimer.textContent = n ? `Supprimer (${n})` : 'Supprimer';
  };
  zone.onclick = async e => {
    const b = e.target.closest('[data-sauver],[data-restaurer],[data-oublier]');
    if (!b) return;
    try {
      if (b.dataset.restaurer) {
        const gedcom = await (await fetch(adresseSauvegarde(b.dataset.restaurer), { cache: 'no-store' })).text();
        if (!await remplacer(gedcom, etat.fichier, 'Revenir à cette sauvegarde ? L’arbre actuel est sauvegardé avant.', 'restaurer')) return;
        dire('Restauré');
        await recharger();
      } else if (b.hasAttribute('data-oublier')) {
        const noms = choisies();
        if (!confirm(`Supprimer ${noms.length} sauvegarde(s) ?`)) return;
        await envoyer('backups.php', { supprimer: noms });
        await dessiner();
      } else {
        await envoyer('backups.php', { motif: '' });
        dire('Sauvegardé');
        await dessiner();
      }
    } catch (err) { dire(err.message); }
  };
  dessiner().catch(err => dire(err.message));
}
