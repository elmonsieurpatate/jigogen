/** Documents : une ligne par acte, et sa lecture complète. */
import { etiquettes } from '../documents.js';
import { etat } from '../donnees.js';
import { adresseFichier } from '../serveur.js';
import { badges, bouton, esc, groupe, icone, ligne } from '../ui/composants.js';
import { lignePersonne } from '../ui/personne.js';
import { rendre } from '../ui/texte-riche.js';

/** Ce qu'on a écrit soi-même garde sa mise en forme. */
const ecrit = (titre, texte) => groupe(titre, texte ? `<div class="texte riche">${rendre(texte)}</div>` : '');
const lien = u => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>`;
/** Le texte tel quel, adresses cliquables. */
const enTexte = t => esc(t).replace(/https?:\/\/[^\s<]+[^\s<).,;]/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
const bloc = (titre, texte) => groupe(titre, texte ? `<p class="texte">${enTexte(texte)}</p>` : '');

const resume = d => [d.annee, d.commune].filter(Boolean).join(' · ');
const image = d => d.vues.find(f => !/\.pdf(\?|$)/i.test(f));

/** qui : à qui le document est rattaché, et pourquoi il est là. */
const mention = qui => (qui ? `<small class="qui">${esc(qui)}</small>` : '');
export const ligneDocument = (d, qui = '') => ligne({ titre: d.titre, detail: resume(d), plus: mention(qui) + badges(etiquettes(d)), href: '#', attrs: `data-document="${esc(d.cle)}"`, classe: 'entier' });

export const vignetteDocument = (d, qui = '') => `<a class="carte vignette" data-document="${esc(d.cle)}" href="#">${image(d)
  ? `<img src="${esc(adresseFichier(image(d)))}" alt="" loading="lazy">` : icone(d.vues.length ? 'fichier' : 'notes')}<strong>${esc(d.titre)}</strong><small>${esc(resume(d))}</small>${mention(qui)}</a>`;

export function document_(zone, d) {
  zone.onclick = null;
  const fichiers = d.vues.map(f => (/\.pdf(\?|$)/i.test(f)
    ? bouton('Ouvrir le PDF', { href: adresseFichier(f), attrs: 'target="_blank" rel="noopener"' })
    : `<a href="${esc(adresseFichier(f))}" target="_blank" rel="noopener"><img class="scan" src="${esc(adresseFichier(f))}" alt="${esc(d.titre)}"></a>`)).join('');
  const qui = d.personnes.map(id => etat.arbre.personnes.get(id)).filter(Boolean);
  const modifier = etat.compte && !d.cle.startsWith('texte:') ? `<div class="outils">${bouton('Modifier', { attrs: `data-modifier="${esc(d.cle)}"` })}</div>` : '';
  zone.innerHTML = `<h2 class="titre">${esc(d.titre)}</h2>${badges(etiquettes(d))}${modifier}${fichiers}
    ${d.contenus.includes('reference') ? '<p class="aide">Seule la référence est enregistrée : ni scan, ni lien, ni transcription.</p>' : ''}
    ${d.manquants.length ? `<p class="erreur">Absent du serveur : ${esc(d.manquants.join(', '))}</p>` : ''}
    ${groupe('Liens', d.liens.map(u => `<p class="texte">${lien(u)}</p>`).join(''))}
    ${ecrit('Transcription', d.transcription)}${ecrit('Commentaire', d.description)}
    ${bloc('Référence', [d.auteur, d.depot, ...d.pages].filter(Boolean).join('\n'))}
    ${groupe(`Personnes (${qui.length})`, qui.slice(0, 40).map(lignePersonne).join(''))}`;
  // une image qui ne vient pas le dit, au lieu de laisser un trou
  zone.querySelectorAll('img.scan').forEach(i => { i.onerror = () => i.replaceWith(Object.assign(window.document.createElement('p'), { className: 'erreur', textContent: 'Ce fichier n’a pas pu être chargé.' })); });
  zone.scrollTop = 0;
}
