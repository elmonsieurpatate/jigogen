/** Le rangement des notes et des médias : des dossiers dans des dossiers. */
import { actes, notes } from '../donnees.js';

const D = (id, nom, parent = '') => ({ id, nom, parent });
const DEPART = {
  notes: { dossiers: [D('n-ker', 'Lignée Kerlann'), D('n-1860', 'Génération 1860', 'n-ker'), D('n-guerre', 'Guerre 1914-1918', 'n-ker'), D('n-tem', 'Témoignages'), D('n-hen', 'Henriette', 'n-tem')],
    de: { n1: 'n-1860', n2: 'n-hen', n3: 'n-ker', n4: 'n-tem' } },
  medias: { dossiers: [D('m-photos', 'Photos de famille'), D('m-noces', 'Noces', 'm-photos'), D('m-atelier', 'Atelier', 'm-photos'), D('m-actes', 'Actes numérisés'), D('m-etat', 'État civil', 'm-actes'), D('m-rec', 'Recensements', 'm-actes'), D('m-armee', 'Armée', 'm-actes')],
    de: { a14: 'm-noces', a18: 'm-atelier', a1: 'm-etat', a2: 'm-etat', a5: 'm-etat', a6: 'm-etat', a9: 'm-rec', a13: 'm-rec', a15: 'm-rec', a4: 'm-armee', a10: 'm-armee', a11: 'm-armee' } },
};
// gardé dans le navigateur : un rechargement ne l'efface pas
const tous = JSON.parse(localStorage.getItem('classement') ?? 'null') ?? structuredClone(DEPART);
const garder = () => localStorage.setItem('classement', JSON.stringify(tous));

export const ELEMENTS = { notes: () => notes, medias: () => actes.filter(a => a.scan) };
const parNom = (a, b) => a.nom.localeCompare(b.nom, 'fr', { numeric: true });
export const dossier = (espace, id) => tous[espace].dossiers.find(d => d.id === id);
export const sousDossiers = (espace, parent) => tous[espace].dossiers.filter(d => d.parent === parent).sort(parNom);
export const dossierDe = (espace, id) => tous[espace].de[id] ?? '';
export const contenu = (espace, fid) => ELEMENTS[espace]().filter(x => dossierDe(espace, x.id) === fid);
/** Du haut de l'arborescence jusqu'à ce dossier. */
export function chemin(espace, fid) {
  const d = dossier(espace, fid);
  return d ? [...chemin(espace, d.parent), d] : [];
}
/** Le dossier et tout ce qu'il contient : on ne le range pas dans sa propre descendance. */
export const descendance = (espace, fid) => [fid, ...sousDossiers(espace, fid).flatMap(d => descendance(espace, d.id))];

export function creer(espace, nom, parent) {
  const d = D(`${espace[0]}-${Date.now().toString(36)}`, nom, parent);
  tous[espace].dossiers.push(d);
  garder();
  return d.id;
}
export function renommer(espace, fid, nom) {
  dossier(espace, fid).nom = nom;
  garder();
}
export function ranger(espace, id, fid) {
  if (fid) tous[espace].de[id] = fid; else delete tous[espace].de[id];
  garder();
}
export function deplacerDossier(espace, fid, parent) {
  if (descendance(espace, fid).includes(parent)) return false;
  dossier(espace, fid).parent = parent;
  garder();
  return true;
}
/** Le contenu remonte d'un cran : rien n'est perdu. */
export function supprimer(espace, fid) {
  const { parent } = dossier(espace, fid);
  sousDossiers(espace, fid).forEach(d => { d.parent = parent; });
  contenu(espace, fid).forEach(x => ranger(espace, x.id, parent));
  tous[espace].dossiers.splice(tous[espace].dossiers.findIndex(d => d.id === fid), 1);
  garder();
}
