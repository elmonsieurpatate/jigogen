/** Le panneau d'un document : le scan, sa transcription à côté, et tout ce qu'on en sait. */
import { etat } from '../../donnees.js';
import { dateEnClair } from '../../modele.js';
import { adresseFichier } from '../../serveur.js';
import { bouton, esc, vide } from '../../ui/composants.js';
import { dire } from '../../ui/message.js';
import { rendre } from '../../ui/texte-riche.js';
import { retirer } from '../actions.js';
import { trouver } from '../catalogue.js';
import { estPdf } from '../lecture.js';
import { roleDe, unionsDe } from '../roles.js';
import { ETATS, NIVEAUX, TYPES } from '../types.js';
import { monterFormulaire } from './formulaire.js';
import { notesLiees } from './liees.js';
import { monterVisionneuse } from './visionneuse.js';

const lien = u => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a></li>`;
const bloc = (titre, corps) => (corps ? `<section class="doc-bloc"><h3>${titre}</h3>${corps}</section>` : '');
const texte = (titre, t) => bloc(titre, t ? `<div class="riche">${rendre(t)}</div>` : '');

function personnes(d, arbre) {
  const unions = unionsDe(arbre);
  return d.personnes.map(id => [arbre.personnes.get(id), d.roles[id]]).filter(([p]) => p).map(([p, r]) =>
    `<li><a href="#" data-fiche="${esc(p.id)}">${esc(p.nom)}</a><span>${esc(roleDe(d, p.id, arbre, unions))}${r.page ? ` — ${esc(r.page)}` : ''}</span></li>`).join('');
}

function faits(d) {
  const pages = [...new Set(d.pages.filter(p => !/https?:/.test(p)))];
  const l = [['Certitude', NIVEAUX[d.niveau] ?? 'Non évaluée'], ['Cote', d.cote], ['Page', pages.length === 1 ? pages[0] : ''], ['Source', d.auteur], ['Dépôt', d.depot], ['Classement', d.dossier]];
  return `<dl class="doc-faits">${l.filter(([, v]) => v).map(([n, v]) => `<dt>${n}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
}

/** Sans image : dire ce qui manque plutôt que laisser un vide. */
const sansScan = d => `<p class="doc-manque">${d.manquants.length ? `Fichier absent du serveur : ${esc(d.manquants.join(', '))}`
  : d.etats.includes('scan') ? 'Scan manquant.' : 'Pas d’image pour ce document.'}</p>`;

/** `surChange(cle)` : après une écriture ; cle vide si le document n'existe plus. */
export function monterDocument(zone, cle, { surChange = () => {}, retour = '' } = {}) {
  const d = trouver(etat.documents, cle), { arbre } = etat;
  if (!d) { zone.innerHTML = vide('Ce document n’existe plus.'); return; }
  const ecrire = Boolean(etat.compte) && d.ref !== 'texte';
  const pages = d.vues.map(chemin => ({ chemin, titre: d.medias.find(m => m.fichier === chemin)?.titre || d.titre }));
  const releves = d.transcription;
  const legendes = d.medias.filter(m => m.note && !m.fichier.startsWith('memo:')).map(m => `<p><strong>${esc(m.titre || TYPES[d.type])}</strong> — ${esc(m.note)}</p>`).join('');
  zone.innerHTML = `<article class="doc">
    <div class="doc-actions">${retour ? bouton(retour, { genre: 'doux', attrs: 'data-retour-doc' }) : ''}${ecrire ? bouton('Modifier', { attrs: 'data-modifier-doc' }) : ''}${
      bouton('Plein écran', { genre: 'doux', attrs: 'data-plein' })}</div>
    <header><p>${esc([TYPES[d.type], dateEnClair(d.date), d.lieu].filter(Boolean).join(' · '))}</p><h2>${esc(d.titre)}</h2>
      ${d.etats.length ? `<p>${d.etats.map(e => `<em class="doc-etat e-${e}">${ETATS[e]}</em>`).join('')}</p>` : ''}</header>
    <div class="doc-corps${releves ? ' avec-texte' : ''}"><div class="doc-image">${pages.length ? '<div></div>' : sansScan(d)}</div>${texte('Transcription', releves)}</div>
    ${faits(d)}
    ${bloc('Liens originaux', d.liens.length ? `<ul class="doc-liens">${d.liens.map(lien).join('')}</ul>` : '')}
    ${bloc(`Personnes (${d.personnes.length})`, d.personnes.length ? `<ul class="doc-gens">${personnes(d, arbre)}</ul>` : '<p class="doc-manque">Personne n’est rattaché.</p>')}
    ${texte('Commentaire', d.commentaire)}${bloc('Sur les fichiers', legendes)}<div class="doc-notes"></div>
    ${ecrire ? `<div class="doc-actions">${bouton('Retirer le document', { genre: 'doux danger', attrs: 'data-retirer-doc' })}</div>` : ''}</article>`;
  if (pages.length) monterVisionneuse(zone.querySelector('.doc-image > div'), pages);
  // un PDF s'ouvre aussi à part : sur téléphone, l'aperçu n'en montre que la première page
  if (pages.some(p => estPdf(p.chemin))) zone.querySelector('.doc-image').insertAdjacentHTML('beforeend', pages.filter(p => estPdf(p.chemin)).map(p => bouton('Ouvrir le PDF', { genre: 'doux', href: adresseFichier(p.chemin), attrs: 'target="_blank" rel="noopener"' })).join(''));
  if (etat.compte) notesLiees(zone.querySelector('.doc-notes'), d);

  zone.firstElementChild.addEventListener('click', async e => {
    const b = e.target.closest('[data-modifier-doc],[data-retirer-doc],[data-plein]');
    if (!b) return;
    if (b.hasAttribute('data-modifier-doc')) {
      monterFormulaire(zone, d, neuf => { monterDocument(zone, neuf ?? d.cle, { surChange, retour }); if (neuf) surChange(neuf); });
    } else if (b.hasAttribute('data-plein')) plein(d.cle, surChange);
    else if (confirm(`Retirer « ${d.titre} » ? Les personnes restent ; une version de l’arbre est gardée.`)) {
      try { await retirer(d); dire('Document retiré'); zone.innerHTML = vide('Document retiré.'); surChange(''); } catch (err) { dire(err.message); }
    }
  });
}

/** Le même panneau sur tout l'écran : le scan et la transcription côte à côte. */
function plein(cle, surChange) {
  const boite = Object.assign(document.createElement('dialog'), { className: 'lecteur' });
  boite.innerHTML = '<div></div>';
  // dans le tiroir ouvert s'il y en a un : sinon il passerait devant
  (document.querySelector('#tiroir[open]') ?? document.body).append(boite);
  boite.showModal();
  monterDocument(boite.firstElementChild, cle, { surChange, retour: '✕ Fermer' });
  boite.addEventListener('click', e => { if (e.target.closest('[data-retour-doc],[data-fiche]')) boite.close(); });
  boite.addEventListener('close', () => boite.remove());
}
