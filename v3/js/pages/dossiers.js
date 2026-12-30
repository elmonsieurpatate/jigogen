/** Les gestes sur les dossiers, communs aux notes et à la médiathèque. */
import { avis, confirmer, esc, formulaire, ic, ico, menu, ouvrir } from '../ui.js';
import * as c from './classement.js';

const RACINES = { notes: 'Toutes les notes', medias: 'Tous les fichiers' };
export const nomDe = (espace, fid) => (fid ? c.dossier(espace, fid)?.nom ?? RACINES[espace] : RACINES[espace]);
export const element = (espace, id) => c.ELEMENTS[espace]().find(x => x.id === id);

/** `apres(fid)` redessine ; fid est le dossier à montrer, s'il y en a un. */
export function gestesDossiers(espace, apres) {
  const deplacer = (type, id, fid) => {
    if (type === 'dossier') { if (!c.deplacerDossier(espace, id, fid)) return avis('Un dossier ne se range pas dans lui-même'); }
    else c.ranger(espace, id, fid);
    avis(`Déplacé dans « ${nomDe(espace, fid)} »`);
    return setTimeout(apres);
  };
  const renommerEn = (type, id, nom) => {
    if (type === 'dossier') c.renommer(espace, id, nom); else element(espace, id).titre = nom;
    setTimeout(apres);                 // l'arbre finit son renommage avant d'être rechargé
  };
  /** Choisir la destination : la même arborescence, en retrait. */
  const choisirDossier = (type, id) => {
    const interdits = type === 'dossier' ? c.descendance(espace, id) : [];
    const liste = (parent, n) => c.sousDossiers(espace, parent).filter(d => !interdits.includes(d.id)).flatMap(d => [[d.id, d.nom, n], ...liste(d.id, n + 1)]);
    const d = ouvrir(`<div class="dlg-tete"><h2>Déplacer vers</h2>${ico('x', 'Fermer', 'data-fermer')}</div><div class="menu-liste destinations">${[['', RACINES[espace], 0], ...liste('', 1)].map(([fid, nom, n]) => `<button type="button" class="lien" data-cible="${fid}" style="--niveau:${n}">${ic('dossier')}<span>${esc(nom)}</span></button>`).join('')}</div>`);
    d.querySelector('.destinations').onclick = e => { const b = e.target.closest('[data-cible]'); if (b) { d.close(); deplacer(type, id, b.dataset.cible); } };
  };
  const nouveau = (parent = '') => formulaire('Nouveau dossier', [['nom', `Nom, dans « ${esc(nomDe(espace, parent))} »`]], 'Créer', v => {
    if (!v.nom.trim()) return avis('Donnez un nom au dossier');
    return apres(c.creer(espace, v.nom.trim(), parent), parent);
  });
  const renommer = (type, id) => formulaire('Renommer', [['nom', 'Nom', 'text', type === 'dossier' ? c.dossier(espace, id).nom : element(espace, id).titre]], 'Enregistrer', v => {
    if (!v.nom.trim()) return avis('Donnez un nom');
    return renommerEn(type, id, v.nom.trim());
  });
  const supprimer = id => confirmer('Supprimer ce dossier ?', 'Son contenu remonte d’un niveau : rien n’est effacé.', 'Supprimer le dossier', () => {
    const { parent } = c.dossier(espace, id);
    c.supprimer(espace, id);
    apres(parent);
  });
  /** Le menu d'un dossier ou d'un élément. */
  const actions = (type, id) => {
    if (type === 'element') return menu(element(espace, id).titre, [['Renommer', () => renommer(type, id), 'reglages'], ['Déplacer…', () => choisirDossier(type, id), 'deplacer']]);
    return menu(c.dossier(espace, id).nom, [['Nouveau sous-dossier', () => nouveau(id), 'nouveauDossier'], ['Renommer', () => renommer(type, id), 'reglages'], ['Déplacer…', () => choisirDossier(type, id), 'deplacer'], ['Supprimer', () => supprimer(id), 'corbeille']]);
  };
  return { deplacer, renommerEn, renommer, choisirDossier, nouveau, supprimer, actions };
}
