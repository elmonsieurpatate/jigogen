/**
 * L'explorateur des notes et des médias, à la manière d'un Finder : les dossiers,
 * le contenu du dossier, l'aperçu du document. Sur téléphone, l'un après l'autre.
 */
import { scan } from '../donnees.js';
import { etat } from '../etat.js';
import { avis, btn, confirmer, esc, formulaire, ic, ico, lignes, menu, ouvrir, rangee } from '../ui.js';
import { creerArbre } from './arbre-dossiers.js';
import * as c from './classement.js';
import { editeurNote } from './recherche.js';

const ESPACES = { notes: { racine: 'Toutes les notes', nouveau: 'Note', ico: 'notes' }, medias: { racine: 'Tous les médias', nouveau: 'Média', ico: 'medias' } };
const large = () => matchMedia('(min-width:900px)').matches;
export const adresse = (espace, fid) => (fid ? `#${espace}/d/${fid}` : `#${espace}`);
const ouverts = new Set(JSON.parse(localStorage.getItem('ouverts') ?? '["n-ker","m-photos"]'));
const garder = () => localStorage.setItem('ouverts', JSON.stringify([...ouverts]));
const nomDe = (espace, fid) => (fid ? c.dossier(espace, fid).nom : ESPACES[espace].racine);
const element = (espace, id) => c.ELEMENTS[espace]().find(x => x.id === id);

let arbre = null, espace = '', muet = false;

const gestes = {
  choisir(x) {
    if (muet || !x) return;
    if (x.type === 'element') location.hash = `#${espace}/${x.id}`;
    else if (large()) location.hash = adresse(espace, x.id);
    else etat.dossier = x.id;            // sur téléphone, un dossier se déplie sur place
  },
  deplacer: (x, fid) => x && deplacer(x.type, x.id, fid),
  renommer(x, nom) {
    if (x.type === 'dossier') c.renommer(espace, x.id, nom); else element(espace, x.id).titre = nom;
    setTimeout(rafraichir);              // l'arbre finit son renommage avant d'être rechargé
  },
  actions: x => x && actions(x.type, x.id),
  ouvert(id, oui) { if (!id) return; if (oui) ouverts.add(id); else ouverts.delete(id); garder(); },
};

function deplacer(type, id, fid) {
  if (type === 'dossier') { if (!c.deplacerDossier(espace, id, fid)) return avis('Un dossier ne se range pas dans lui-même'); }
  else c.ranger(espace, id, fid);
  if (fid) { ouverts.add(fid); garder(); }
  avis(`Déplacé dans « ${nomDe(espace, fid)} »`);
  setTimeout(rafraichir);
  return undefined;
}

/** Choisir la destination : la même arborescence, en retrait. */
function choisirDossier(type, id) {
  const interdits = type === 'dossier' ? c.descendance(espace, id) : [];
  const liste = (parent, n) => c.sousDossiers(espace, parent).filter(d => !interdits.includes(d.id)).flatMap(d => [[d.id, d.nom, n], ...liste(d.id, n + 1)]);
  const d = ouvrir(`<div class="dlg-tete"><h2>Déplacer vers</h2>${ico('x', 'Fermer', 'data-fermer')}</div><div class="menu-liste destinations">${[['', ESPACES[espace].racine, 0], ...liste('', 1)].map(([fid, nom, n]) => `<button type="button" class="lien" data-cible="${fid}" style="--niveau:${n}">${ic('dossier')}<span>${esc(nom)}</span></button>`).join('')}</div>`);
  d.querySelector('.destinations').onclick = e => { const b = e.target.closest('[data-cible]'); if (b) { d.close(); deplacer(type, id, b.dataset.cible); } };
}

export function nouveauDossier(parent = etat.dossier) {
  formulaire('Nouveau dossier', [['nom', `Nom, dans « ${esc(nomDe(espace, parent))} »`]], 'Créer', v => {
    if (!v.nom.trim()) return avis('Donnez un nom au dossier');
    const fid = c.creer(espace, v.nom.trim(), parent);
    if (parent) ouverts.add(parent);
    ouverts.add(fid);
    garder();
    etat.dossier = fid;
    if (large()) location.hash = adresse(espace, fid);
    return rafraichir();
  });
}

function renommer(type, id) {
  const actuel = type === 'dossier' ? c.dossier(espace, id).nom : element(espace, id).titre;
  formulaire('Renommer', [['nom', 'Nom', 'text', actuel]], 'Enregistrer', v => {
    if (!v.nom.trim()) return avis('Donnez un nom');
    return gestes.renommer({ type, id }, v.nom.trim());
  });
}

/** Le menu d'un dossier ou d'un élément : clic droit, « ⋯ », ou bouton. */
export function actions(type, id) {
  if (type === 'element') return menu(element(espace, id).titre, [['Ouvrir', () => { location.hash = `${espace}/${id}`; }, 'ouvrir'], ['Renommer', () => renommer(type, id), 'reglages'], ['Déplacer…', () => choisirDossier(type, id), 'dossier']]);
  return menu(c.dossier(espace, id).nom, [['Nouveau sous-dossier', () => nouveauDossier(id), 'nouveauDossier'], ['Renommer', () => renommer(type, id), 'reglages'], ['Déplacer…', () => choisirDossier(type, id), 'dossier'],
    ['Supprimer', () => confirmer('Supprimer ce dossier ?', 'Son contenu remonte d’un niveau : rien n’est effacé.', 'Supprimer le dossier', () => { c.supprimer(espace, id); etat.dossier = ''; if (location.hash.endsWith(`/d/${id}`)) location.hash = espace; else rafraichir(); }), 'x']]);
}

const fil = (fid, fin) => {
  const pas = [['', ESPACES[espace].racine], ...c.chemin(espace, fid).map(d => [d.id, d.nom])];
  if (!fin) pas[pas.length - 1].push(true);
  return pas.map(([id, nom, dernier]) => (dernier ? `<b>${esc(nom)}</b>` : `<a href="${adresse(espace, id)}">${esc(nom)}</a>${ic('d')}`)).join('') + (fin ? `<b>${esc(fin)}</b>` : '');
};

/** Le contenu d'un dossier : sous-dossiers d'abord, puis les documents. */
function contenuDossier(fid, choisi) {
  const sous = c.sousDossiers(espace, fid), l = c.contenu(espace, fid);
  const compte = d => c.descendance(espace, d.id).reduce((n, x) => n + c.contenu(espace, x).length, 0);
  const rangs = [...sous.map(d => rangee({ avant: `<span class="ex-vig">${ic('dossier')}</span>`, nom: d.nom, detail: `${compte(d)} élément${compte(d) > 1 ? 's' : ''}`, href: adresse(espace, d.id), apres: ic('d') })),
    ...l.map(x => rangee({ avant: `<span class="ex-vig">${espace === 'medias' ? scan(x) : ic('notes')}</span>`, nom: x.titre, detail: x.date ?? '', href: `#${espace}/${x.id}`, classe: x.id === choisi ? 'choisi' : '' }))];
  return `<header class="ex-tete"><nav class="ariane" aria-label="Chemin">${fil(fid)}</nav>${ico('nouveauDossier', 'Nouveau dossier', 'data-action="nouveau-dossier"')}${ico('plus', `Ajouter : ${ESPACES[espace].nouveau}`, 'data-action="ajouter"')}${fid ? ico('points', 'Actions du dossier', `data-action="actions-dossier" data-id="${fid}"`) : ''}</header>
    ${rangs.length ? lignes(rangs) : '<p class="vide">Ce dossier est vide.</p>'}`;
}

function apercu(x) {
  const tete = `<header class="ex-tete"><nav class="ariane" aria-label="Chemin">${fil(c.dossierDe(espace, x.id), x.titre)}</nav>${ico('dossier', 'Déplacer', `data-action="deplacer" data-id="${x.id}"`)}</header>`;
  if (espace === 'notes') return `${tete}${editeurNote(x)}`;
  return `${tete}<div class="apercu-media"><div class="visionneuse"><button type="button" data-action="zoom" title="Agrandir">${scan(x)}</button></div>
    <h2>${esc(x.titre)}</h2><dl><dt>Date</dt><dd>${esc(x.date)}</dd><dt>Lieu</dt><dd>${esc(x.lieu)}</dd><dt>Dossier</dt><dd>${esc(nomDe(espace, c.dossierDe(espace, x.id)))}</dd></dl>
    <div class="actions"><a class="btn" href="#actes/${x.id}">${ic('actes')} Fiche de la pièce</a>${btn('Déplacer', `data-action="deplacer" data-id="${x.id}"`, 'nu')}</div></div>`;
}

function vue() {
  const [, a, b] = location.hash.slice(1).split('/');
  const boite = document.querySelector('.explorateur');
  const x = a && a !== 'd' ? element(espace, a) : null;
  etat.dossier = a === 'd' ? b : x ? c.dossierDe(espace, x.id) : large() ? '' : etat.dossier;
  boite.classList.toggle('ouvert', Boolean(x || a === 'd'));
  boite.classList.toggle('apercu', Boolean(x));
  const fid = large() || a === 'd' ? etat.dossier : '';
  boite.querySelector('.ex-liste').innerHTML = contenuDossier(fid, x?.id);
  boite.querySelector('.ex-apercu').innerHTML = x ? apercu(x) : '';
  boite.querySelectorAll('.ariane').forEach(n => { n.scrollLeft = n.scrollWidth; });
  muet = true;                           // montrer la sélection n'est pas un choix de l'utilisateur
  arbre.montrer(x?.id ?? (a === 'd' ? b : ''));
  muet = false;
}

/** Recharge les dossiers, puis redessine le contenu. */
export function rafraichir() { muet = true; arbre.recharger(); muet = false; vue(); }

/** Appelée par la coque à chaque changement d'adresse sur #notes ou #medias. */
export function monter(page, nom) {
  if (page.querySelector(`.explorateur[data-espace="${nom}"]`)) return vue();
  espace = nom;
  page.innerHTML = `<div class="explorateur" data-espace="${nom}"><div class="ex-arbre"><div class="ex-outils"><input type="search" class="saisie ex-cherche" placeholder="Chercher…" aria-label="Chercher dans les dossiers">${ico('nouveauDossier', 'Nouveau dossier', 'data-action="nouveau-dossier"')}</div><div class="ex-tree"></div></div><div class="ex-liste"></div><div class="ex-apercu"></div></div>`;
  muet = true;
  arbre = creerArbre(page.querySelector('.ex-tree'), nom, ouverts, gestes);
  muet = false;
  page.querySelector('.ex-cherche').oninput = e => arbre.chercher(e.target.value);
  return vue();
}
/** Le titre d'une note a changé : les dossiers suivent. */
export const titrer = () => { muet = true; arbre?.recharger(); muet = false; };
