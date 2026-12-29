/** La lecture d'un document : le scan en grand, ce qu'on sait de lui, ses actions. */
import { etat, modifier } from '../donnees.js';
import { adresseFichier, envoyer } from '../serveur.js';
import { televerser } from '../televersement.js';
import { bouton, esc, rond } from '../ui/composants.js';
import { menu } from '../ui/menu.js';
import { dire } from '../ui/message.js';
import { rendre } from '../ui/texte-riche.js';
import * as actions from './actions.js';
import { dateDe, dossierDe, dossiers, rangement } from './elements.js';
import { monterVisionneuse } from './visionneuse.js';

const jour = d => dateDe(d.titre)?.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) ?? d.annee;
const cote = d => /\b\d{1,2} ?[A-Z]{1,2} ?\d[\d/-]*/.exec([d.depot, ...d.pages, d.description].join(' '))?.[0] ?? '';
export const resume = d => [d.annee, d.commune, cote(d)].filter(Boolean).join(' · ');

const lien = u => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\/(www\.)?/, ''))}</a>`;
const texte = (titre, t) => (t ? `<section class="lec-texte"><h3>${titre}</h3><div class="riche texte">${rendre(t)}</div></section>` : '');

/** Une seule fiche SOUR pour recevoir un scan : un fichier seul en reçoit une d'abord. */
async function ajouterScan(d, fichier) {
  const chemin = await televerser(fichier);
  try { await modifier([{ op: 'document.fichiers', id: d.cle, ajouter: [{ chemin }] }]); } catch (e) {
    await envoyer('media.php', { supprimer: chemin }).catch(() => {});
    throw e;
  }
}

async function choisirDossier(d) {
  const range = rangement(etat.gedcom), ici = dossierDe(d, range);
  return menu('Déplacer vers', dossiers(etat.documents, range).filter(x => x.chemin !== ici).map(x => ({ valeur: x.chemin, texte: x.chemin.replace(/\//g, ' / ') })));
}

/** `apres` : redessiner une fois l'arbre modifié. */
export function monterLecteur(zone, d, apres) {
  const fiche = d.cle.startsWith('@'), ecrit = fiche && etat.compte;
  const faits = [['Date', jour(d)], ['Lieu', d.commune], ['Cote', cote(d)], ['Dossier', dossierDe(d, rangement(etat.gedcom)).replace(/\//g, ' / ')]].filter(x => x[1]);
  const gens = d.personnes.map(id => etat.arbre.personnes.get(id)).filter(Boolean);
  zone.innerHTML = `<div class="lecteur-doc">
    <header class="lec-barre"><h2>${esc(d.titre)}</h2>${ecrit ? `<button type="button" data-modifier="${esc(d.cle)}">Modifier</button>${rond('actions', 'Autres actions', 'data-plus')}` : ''}</header>
    <div class="lec-corps">
      ${d.vues.length ? '<div class="lec-vue"></div>' : `<div class="lec-vide"><strong>Scan manquant</strong>${ecrit && d.cle.startsWith('@S') ? `${bouton('Ajouter un scan', { attrs: 'data-scan' })}<input type="file" accept="image/*,application/pdf" hidden>` : ''}</div>`}
      <dl class="lec-faits">${faits.map(([n, v]) => `<div><dt>${n}</dt><dd>${esc(v)}</dd></div>`).join('')}
        ${gens.length ? `<div class="large"><dt>Personnes</dt><dd>${gens.slice(0, 30).map(p => `<a href="#" data-fiche="${esc(p.id)}">${esc(p.nom)}</a>`).join(', ')}${gens.length > 30 ? ` +${gens.length - 30}` : ''}</dd></div>` : ''}
        ${d.liens.length ? `<div class="large"><dt>Liens</dt><dd>${d.liens.map(lien).join('<br>')}</dd></div>` : ''}</dl>
      ${texte('Transcription', d.transcription)}${texte('Commentaire', d.description)}
    </div></div>`;
  if (d.vues.length) monterVisionneuse(zone.querySelector('.lec-vue'), d.vues.map(chemin => ({ chemin, titre: d.titre })));
  const essayer = async (travail, message = 'Enregistré') => {
    try { await travail(); dire(message); apres(); } catch (e) { dire(e.message); }
  };
  const fichier = zone.querySelector('input[type=file]');
  if (fichier) fichier.onchange = () => essayer(() => ajouterScan(d, fichier.files[0]));
  zone.firstElementChild.onclick = async e => {
    if (e.target.closest('[data-scan]')) { fichier.click(); return; }
    if (!e.target.closest('[data-plus]')) return;
    const quoi = await menu(d.titre, [{ valeur: 'renommer', texte: 'Renommer' }, { valeur: 'deplacer', texte: 'Déplacer…' },
      ...(d.vues.length || d.liens.length ? [{ valeur: 'telecharger', texte: 'Télécharger' }] : []), { valeur: 'supprimer', texte: 'Supprimer', genre: 'danger' }],
    { pres: { x: e.clientX, y: e.clientY } });
    if (quoi === 'renommer') {
      const nom = prompt('Titre du document', d.titre)?.trim();
      if (nom && nom !== d.titre) await essayer(() => actions.renommer({ document: d }, nom, etat.documents));
    } else if (quoi === 'deplacer') {
      const vers = await choisirDossier(d);
      if (vers) await essayer(() => actions.deplacer([{ document: d }], `/${vers}`, etat.documents));
    } else if (quoi === 'telecharger') window.open(adresseFichier(d.vues[0] ?? d.liens[0]), '_blank', 'noopener');
    else if (quoi === 'supprimer' && confirm(`Supprimer « ${d.titre} » et ses liens avec les personnes ?`)) {
      await essayer(() => actions.supprimer([{ document: d }], etat.documents), 'Supprimé');
    }
  };
}
