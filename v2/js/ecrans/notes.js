/** Notes : les dossiers et les notes en une seule liste, la lecture à côté. */
import { DOSSIER, FICHIER, NOTE, enfants } from '../../../js/notes.js';
import { lesNotes, uneNote } from '../donnees.js';
import { esc, estImage, fichier, icone, plier, rang, rond } from '../ui.js';

const vu = { q: '', fermes: new Set() };

function arbre(notes, parent, niveau) {
  return enfants(notes, parent).sort((a, b) => Number(b.dossier === DOSSIER) - Number(a.dossier === DOSSIER) || a.titre.localeCompare(b.titre, 'fr'))
    .map(n => (n.dossier === DOSSIER
      ? `${rang({ titre: n.titre, classe: 'dossier', avant: icone(vu.fermes.has(n.id) ? 'chevron-right' : 'chevron-down'), attrs: `data-dossier="${n.id}" style="--niveau:${niveau}" aria-expanded="${!vu.fermes.has(n.id)}"` })}${vu.fermes.has(n.id) ? '' : arbre(notes, n.id, niveau + 1)}`
      : rangNote(n, niveau))).join('');
}
const rangNote = (n, niveau = 0, actif = 0) => rang({ titre: n.titre, detail: n.extrait ?? '', classe: 'note-rang', avant: icone(n.dossier === FICHIER ? 'image' : 'file-text'), attrs: `data-note="${n.id}" style="--niveau:${niveau}"`, actif: n.id === actif });

export async function ecranNotes(zone, { quoi, aller }) {
  zone.innerHTML = '<p class="vide">Chargement…</p>';
  let notes;
  try { notes = await lesNotes(); } catch (e) { zone.innerHTML = `<p class="vide">${esc(e.message)}</p>`; return; }
  const id = Number(quoi) || 0;
  const premiere = matchMedia('(min-width:900px)').matches && window.apparence.da() !== 'b' ? notes.find(n => n.dossier === NOTE)?.id ?? 0 : 0;
  const choisi = id || premiere;
  zone.innerHTML = `<div class="deux${id ? ' ouvert' : ''}"><div class="colonne">
      <div class="tete"><h1>Notes<small>${notes.filter(n => n.dossier !== DOSSIER).length}</small></h1></div>
      <div class="barre-outils"><input class="input" type="search" placeholder="Rechercher dans les notes" aria-label="Rechercher une note" value="${esc(vu.q)}"></div>
      <div class="defile"></div></div><div class="detail"></div></div>`;
  const q = s => zone.querySelector(s);
  const liste = () => {
    const mot = plier(vu.q.trim());
    q('.defile').innerHTML = (mot ? notes.filter(n => n.dossier !== DOSSIER && plier(`${n.titre} ${n.extrait ?? ''}`).includes(mot)).map(n => rangNote(n, 0, choisi)).join('')
      : arbre(notes, null, 0)) || '<p class="vide">Aucune note.</p>';
    q(`[data-note="${choisi}"]`)?.setAttribute('aria-current', 'true');
  };
  zone.oninput = e => { if (e.target.type === 'search') { vu.q = e.target.value; liste(); } };
  zone.onclick = e => {
    const b = e.target.closest('[data-note],[data-dossier],[data-retour]');
    if (!b) return;
    if (b.dataset.note) aller('notes', b.dataset.note);
    else if (b.dataset.dossier) { const n = Number(b.dataset.dossier); if (!vu.fermes.delete(n)) vu.fermes.add(n); liste(); }
    else aller('notes');
  };
  liste();
  if (!choisi) { q('.detail').innerHTML = '<p class="vide">Choisissez une note.</p>'; return; }
  try {
    const n = await uneNote(choisi);
    if (!q('.detail')) return;
    const corps = n.dossier === FICHIER
      ? (estImage(n.contenu) ? `<div class="scan"><img src="${esc(fichier(n.contenu))}" alt="${esc(n.titre)}"></div>` : `<a class="btn" data-variant="outline" href="${esc(fichier(n.contenu))}" target="_blank" rel="noopener">Ouvrir le PDF</a>`)
      // le contenu est nettoyé par le serveur ; ses pièces jointes sont adressées depuis la racine
      : `<div class="prose bloc">${(n.contenu || '<p class="discret">Note vide.</p>').replace(/(src|href)="api\//g, '$1="../api/')}</div>`;
    q('.detail').innerHTML = `<div class="barre-detail">${rond('chevron-left', 'Retour à la liste', 'data-retour').replace('class="btn"', 'class="btn retour"')}<h2>Note</h2>
      <a class="btn" data-variant="outline" data-size="sm" href="../#notes/${n.id}">${icone('pencil')}Modifier</a></div><article class="feuillet"><h1>${esc(n.titre)}</h1>${corps}</article>`;
  } catch (e) { q('.detail').innerHTML = `<p class="vide">${esc(e.message)}</p>`; }
}
