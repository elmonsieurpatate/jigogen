/** Consulter un document ou une note : le même tiroir depuis tous les écrans. */
import { TYPES } from '../js/documents.js';
import { paragraphes, rond, badge } from '../js/ui/composants.js';
import { APP, adresseFichier, esc, etat, lienPersonne, notes, personne, versApp } from './noyau.js';

const NIVEAUX = ['Non fiable', 'Douteux', 'Probable', 'Preuve directe'];
const PERMIS = new Set(['P', 'DIV', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H2', 'H3', 'A', 'CODE', 'PRE']);

/** Le HTML d'une note, réduit à la mise en forme : aucun attribut hors les liens web. */
function propre(html) {
  const copier = (de, vers) => {
    for (const n of de.childNodes) {
      if (n.nodeType === 3) vers.append(n.textContent);
      if (n.nodeType !== 1 || ['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'SVG', 'MATH'].includes(n.tagName)) continue;
      if (!PERMIS.has(n.tagName)) { copier(n, vers); continue; }
      const e = document.createElement(n.tagName);
      if (n.tagName === 'A' && /^(https?|mailto):/i.test(n.getAttribute('href') ?? '')) Object.assign(e, { href: n.getAttribute('href'), target: '_blank', rel: 'noopener noreferrer' });
      copier(n, e);
      vers.append(e);
    }
  };
  const boite = document.createElement('div');
  copier(new DOMParser().parseFromString(html, 'text/html').body, boite);
  return boite.innerHTML;
}

const fichier = chemin => {
  const src = esc(adresseFichier(chemin));
  return `<a class="apercu" href="${src}" target="_blank" rel="noopener">${/\.pdf$/i.test(chemin) ? `<span class="bouton doux">Ouvrir le PDF</span>` : `<img src="${src}" alt="" loading="lazy">`}</a>`;
};

function document_(d) {
  const faits = [['Type', TYPES[d.type]], ['Année', d.annee], ['Lieu', d.commune], ['Auteur', d.auteur], ['Dépôt', d.depot], ['Page', d.pages.join(', ')], ['Fiabilité', NIVEAUX[d.niveau]]]
    .filter(([, v]) => v).map(([n, v]) => `<dt>${n}</dt><dd>${esc(v)}</dd>`).join('');
  const lies = d.personnes.map(personne).filter(Boolean);
  return [d.titre, `<dl class="faits">${faits}</dl>${d.vues.map(fichier).join('')}${d.manquants.length ? badge('Fichier absent', 'warn') : ''}
    ${d.liens.map(u => `<p><a class="lien" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a></p>`).join('')}
    ${paragraphes([d.description, d.transcription].filter(Boolean))}
    ${lies.length ? `<h2>Personnes citées</h2><div class="v-liste">${lies.map(p => lienPersonne(p)).join('')}</div>` : ''}`, `#biblio/${encodeURIComponent(`doc:${d.cle}`)}`];
}

function note(n) {
  return [n.titre, Number(n.dossier) === 2 ? fichier(n.contenu) : `<div class="note">${propre(n.contenu ?? '')}</div>`, `#notes/${n.id}`];
}

/** `cle` : celle d'un document, ou « note:12 ». */
export function consulter(cle) {
  const n = cle.startsWith('note:') && notes.find(x => `note:${x.id}` === cle), d = !n && etat.documents.find(x => x.cle === cle);
  if (!n && !d) return;
  const [titre, corps, route] = n ? note(n) : document_(d);
  const t = Object.assign(document.createElement('dialog'), { className: 'tiroir' });
  t.innerHTML = `<div class="tiroir-tete"><strong>${esc(titre)}</strong>${rond('fermer', 'Fermer', 'data-fermer')}</div><div class="tiroir-corps">${corps}
    <p>${versApp('Ouvrir dans l’application', route.startsWith('#') ? route : APP + route)}</p></div>`;
  t.addEventListener('click', e => { if (e.target === t || e.target.closest('[data-fermer],a[href^="#/"]')) t.close(); });
  t.addEventListener('close', () => t.remove());
  document.body.append(t);
  t.showModal();
}
