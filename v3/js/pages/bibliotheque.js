/** La médiathèque et les notes : la bibliothèque à gauche, le dossier ouvert à droite. */
import { actes, plier, scan } from '../donnees.js';
import { avis, btn, confirmer, esc, ic, ico, info, titre } from '../ui.js';
import { adresse, compte, CORBEILLE, cote, deplier } from './bibliotheque-cote.js';
import * as c from './classement.js';
import { element, gestesDossiers, nomDe } from './dossiers.js';
import { editeurNote } from './recherche.js';

const ESPACES = {
  medias: { nom: 'Médiathèque', legende: 'Les fichiers originaux de votre généalogie.', racine: 'Tous les fichiers', un: 'fichier', ajout: ['importer', 'Importer', 'parcourir'], corbeille: true },
  notes: { nom: 'Notes', legende: 'Vos notes de recherche, rangées par dossiers.', racine: 'Toutes les notes', un: 'note', ajout: ['plus', 'Note', 'ajouter'], corbeille: false },
};
const vue = { mode: localStorage.getItem('mode-medias') ?? 'grille', tri: false, q: '', choisi: '' };
let E = 'medias', ouvert = '';

const lieu = () => { const [, a, b] = location.hash.slice(1).split('/'); return a === 'd' && c.dossier(E, b) ? b : a === 'non-classes' || a === CORBEILLE ? a : ''; };
const courant = () => (c.dossier(E, lieu()) ? lieu() : '');
const nomLieu = id => ({ 'non-classes': 'Non classés', [CORBEILLE]: 'Corbeille' })[id] ?? nomDe(E, id);
const gestes = () => gestesDossiers(E, (fid, parent) => {
  if (parent) deplier(parent, true);
  if (fid !== undefined && location.hash !== adresse(E, fid)) location.hash = adresse(E, fid);
  dessiner();
});
export const nouveauDossier = () => gestes().nouveau(courant());
export const actions = (type, id) => gestes().actions(type, id);

const image = x => (x.url ? `<img src="${x.url}" alt="">` : x.scan ? scan(x) : ic('actes'));
/** Les éléments de la vue : « Tous » montre tout, sauf la corbeille. */
function elements() {
  const ici = lieu(), ou = x => c.dossierDe(E, x.id);
  const l = c.ELEMENTS[E]().filter(x => (ici === '' ? ou(x) !== CORBEILLE : ici === 'non-classes' ? !ou(x) : ou(x) === ici) && plier(x.titre).includes(plier(vue.q)));
  if (vue.tri) return l.sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
  return E === 'medias' ? l.sort((a, b) => a.an - b.an) : l;
}

const tuileDossier = d => { const n = compte(E, d.id); return `<div class="med-dossier" draggable="true" data-glisse="dossier:${d.id}" data-depose="${d.id}"><a href="${adresse(E, d.id)}">${ic('dossier')}<span><b>${esc(d.nom)}</b><small>${n} ${ESPACES[E].un}${n > 1 ? 's' : ''}</small></span></a>${ico('points', `Actions du dossier ${d.nom}`, `data-action="actions-dossier" data-id="${d.id}"`)}</div>`; };
function tuile(x) {
  const attrs = `class="med-fichier" draggable="true" data-glisse="element:${x.id}"`;
  if (E === 'notes') return `<a ${attrs} href="#notes/${x.id}"><span class="med-image">${ic('notes')}</span><span class="med-nom"><b>${esc(x.titre)}</b><small>${esc(x.date)} · ${esc(x.texte.slice(0, 70))}</small></span></a>`;
  return `<button type="button" ${attrs} data-action="choisir" data-id="${x.id}" aria-pressed="${x.id === vue.choisi}"><span class="med-image">${image(x)}</span><span class="med-nom"><b>${esc(x.titre)}</b><small>${esc(x.format ?? 'JPG')} · ${x.an}</small></span></button>`;
}

function selection() {
  const x = E === 'medias' && vue.choisi && element(E, vue.choisi);
  if (!x) return '';
  const b = (action, texte, genre = '') => btn(texte, `data-action="${action}" data-id="${x.id}"`, genre);
  const boutons = c.dossierDe(E, x.id) === CORBEILLE ? b('restaurer-fichier', `${ic('restaurer')} Restaurer`) + b('effacer-fichier', 'Supprimer', 'nu danger')
    : `${b('voir-fichier', `${ic('vues')} Aperçu`)}<a class="btn" href="#actes/${x.id}">${ic('actes')} Fiche</a>${b('renommer-fichier', 'Renommer', 'nu')}${b('deplacer', `${ic('deplacer')} Déplacer`, 'nu')}${b('jeter', `${ic('corbeille')} Corbeille`, 'nu')}`;
  return `<div class="med-selection"><span><b>${esc(x.titre)}</b><small>${esc(nomLieu(c.dossierDe(E, x.id) || 'non-classes'))}</small></span>${boutons}</div>`;
}

const fil = (pas, fin = '') => pas.map(([id, n], i) => (i === pas.length - 1 && !fin ? `<b>${esc(n)}</b>` : `<a href="${adresse(E, id)}">${esc(n)}</a>${ic('d')}`)).join('') + (fin ? `<b>${esc(fin)}</b>` : '');
const chemin = fid => [['', ESPACES[E].racine], ...c.chemin(E, fid).map(x => [x.id, x.nom])];

export function dessiner() {
  const boite = document.querySelector('.med-contenu');
  if (!boite) {                          // une note est ouverte : son fil a pu changer
    const note = E === 'notes' && element('notes', location.hash.split('/')[1]);
    if (note) noteOuverte(document.getElementById('page'), note);
    return;
  }
  const ici = lieu(), special = ici && !c.dossier(E, ici);
  const sous = special ? [] : c.sousDossiers(E, courant()).filter(d => plier(d.nom).includes(plier(vue.q)));
  const l = elements(), nom = ESPACES[E].un, mode = E === 'notes' ? 'liste' : vue.mode;
  if (!l.some(x => x.id === vue.choisi)) vue.choisi = '';
  document.querySelector('.med-cote').innerHTML = cote(E, ESPACES[E].racine, ici, ESPACES[E].corbeille);
  boite.querySelector('.ariane').innerHTML = fil(special ? [['', ESPACES[E].racine], [ici, nomLieu(ici)]] : chemin(courant()))
    + (courant() ? ico('points', 'Actions de ce dossier', `data-action="actions-dossier" data-id="${courant()}"`) : '');
  boite.querySelectorAll('[data-mode-medias]').forEach(b => b.setAttribute('aria-pressed', b.dataset.modeMedias === vue.mode));
  boite.querySelector('.med-resultats').innerHTML = `${sous.length ? `<h3>Dossiers</h3><div class="med-grille">${sous.map(tuileDossier).join('')}</div>` : ''}
    <h3>${nom}s · ${l.length}</h3>${l.length ? `<div class="med-grille ${mode}">${l.map(tuile).join('')}</div>` : `<p class="vide">Aucune ${nom === 'note' ? 'note' : 'pièce'} ici.</p>`}${selection()}`;
}

/** Glisser une tuile ou un dossier sur un dossier. */
function glisser(boite) {
  const cible = e => e.target.closest?.('[data-depose]');
  boite.ondragstart = e => { const s = e.target.closest('[data-glisse]'); if (s) e.dataTransfer.setData('text/jigo', s.dataset.glisse); };
  boite.ondragover = e => { e.preventDefault(); boite.querySelectorAll('.survole').forEach(x => x.classList.remove('survole')); (cible(e) ?? boite.querySelector('.med-depot'))?.classList.add('survole'); };
  boite.ondragleave = e => { if (!boite.contains(e.relatedTarget)) boite.querySelectorAll('.survole').forEach(x => x.classList.remove('survole')); };
  boite.ondrop = e => {
    e.preventDefault();
    boite.querySelectorAll('.survole').forEach(x => x.classList.remove('survole'));
    const glisse = e.dataTransfer.getData('text/jigo'), vers = cible(e)?.dataset.depose;
    if (!glisse) { if (E === 'medias') importer([...e.dataTransfer.files]); return; }
    const [type, id] = glisse.split(':');
    if (vers !== undefined && vers !== id) gestes().deplacer(type, id, vers);
  };
}

export function choisir(id) { vue.choisi = vue.choisi === id ? '' : id; dessiner(); }
export function plierDossier(fid) { deplier(fid); dessiner(); }
export function jeter(id) { c.ranger(E, id, CORBEILLE); avis('Placé dans la corbeille'); dessiner(); }
export function restaurer(id) { c.ranger(E, id, ''); avis('Restauré dans les non classés'); dessiner(); }
export function effacer(id) {
  confirmer('Supprimer définitivement ?', 'Le fichier disparaît de la maquette.', 'Supprimer', () => { actes.splice(actes.findIndex(a => a.id === id), 1); c.ranger(E, id, ''); dessiner(); });
}
export const voir = id => info(element(E, id).titre, `<div class="med-apercu">${image(element(E, id))}</div>`);
export const renommer = id => gestes().renommer('element', id);
/** Les fichiers choisis ou déposés, gardés le temps de la visite. */
export function importer(liste) {
  for (const f of liste) {
    const id = `f${Date.now()}${actes.length}`;
    actes.push({ id, type: 'photo', titre: f.name.replace(/\.[^.]+$/, ''), format: (f.name.split('.').pop() || '?').toUpperCase(), an: new Date().getFullYear(), date: 'à l’instant', lieu: '', qui: [], source: 's5', page: '', scan: true, lien: false, texte: '',
      url: f.type.startsWith('image/') ? URL.createObjectURL(f) : '' });
    c.ranger('medias', id, courant());
  }
  if (liste.length) avis(`${liste.length} fichier${liste.length > 1 ? 's' : ''} importé${liste.length > 1 ? 's' : ''}`);
  if (lieu() === CORBEILLE) location.hash = 'medias';
  dessiner();
}

/** Une note ouverte prend toute la page. */
function noteOuverte(page, x) {
  page.innerHTML = `<div class="page etroite"><nav class="ariane" aria-label="Chemin">${fil(chemin(c.dossierDe('notes', x.id)), x.titre)}${ico('deplacer', 'Déplacer', `data-action="deplacer" data-id="${x.id}"`)}</nav><div class="panneau">${editeurNote(x)}</div></div>`;
}

/** Appelée par la coque sur #medias et #notes. */
export function monter(page, espace) {
  const [, a] = location.hash.slice(1).split('/');
  if (espace !== E) vue.q = '';
  if (location.hash !== ouvert) vue.choisi = '';
  ouvert = location.hash;
  E = espace;
  const note = E === 'notes' && a && element('notes', a);
  if (note) return noteOuverte(page, note);
  if (page.querySelector(`.mediatheque[data-espace="${E}"]`)) return dessiner();
  const e = ESPACES[E], [icone, texte, action] = e.ajout;
  page.innerHTML = `<div class="page">${titre(e.nom, e.legende, btn(`${ic('nouveauDossier')} Dossier`, 'data-action="nouveau-dossier"') + btn(`${ic(icone)} ${texte}`, `data-action="${action}"`, 'plein'))}
    <div class="mediatheque" data-espace="${E}"><aside class="med-cote"></aside><section class="med-contenu"><nav class="ariane" aria-label="Chemin"></nav><div class="med-outils"><input type="search" class="saisie med-cherche" placeholder="Rechercher…" aria-label="Rechercher">
      ${E === 'medias' ? `<span class="segments">${[['grille', 'Galerie'], ['liste', 'Liste']].map(([m, n]) => `<button type="button" data-mode-medias="${m}" aria-label="${n}" title="${n}">${ic(m)}</button>`).join('')}</span>` : ''}${ico('echange', 'Trier par nom ou par date', 'data-action="trier-medias"')}</div>
      <div class="med-resultats"></div>${E === 'medias' ? `<div class="med-depot">${ic('nuage')} Déposez des fichiers ici ou ${btn('parcourir', 'data-action="parcourir"', 'nu')}</div><input type="file" multiple hidden>` : ''}</section></div></div>`;
  const boite = page.querySelector('.mediatheque'), fichier = boite.querySelector('input[type=file]');
  boite.querySelector('.med-cherche').oninput = ev => { vue.q = ev.target.value; dessiner(); };
  if (fichier) fichier.onchange = ev => { importer([...ev.target.files]); ev.target.value = ''; };
  const modes = boite.querySelector('.med-outils .segments');
  if (modes) modes.onclick = ev => { const b = ev.target.closest('[data-mode-medias]'); if (b) { vue.mode = b.dataset.modeMedias; localStorage.setItem('mode-medias', vue.mode); dessiner(); } };
  glisser(boite);
  return dessiner();
}
export const parcourir = () => document.querySelector('.med-contenu input[type=file]')?.click();
export const trier = () => { vue.tri = !vue.tri; avis(vue.tri ? 'Trié par nom' : 'Trié par date'); dessiner(); };
