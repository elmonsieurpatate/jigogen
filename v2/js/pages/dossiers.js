/** Les dossiers, les mêmes pour les notes et les médias : créer, ranger, renommer, supprimer. */
import { actes, notes } from '../donnees.js';
import { etat } from '../etat.js';
import { avis, confirmer, esc, formulaire, ic, ico, menu } from '../ui.js';

const DEPART = {
  notes: { noms: ['Lignée Kerlann', 'Témoignages'], de: { n1: 'Lignée Kerlann', n2: 'Témoignages', n3: 'Lignée Kerlann', n4: 'Témoignages' } },
  medias: { noms: ['Photos de famille', 'Armée'], de: { a14: 'Photos de famille', a18: 'Photos de famille', a4: 'Armée', a10: 'Armée', a11: 'Armée' } },
};
// gardés dans le navigateur : un rechargement ne les efface pas
const tous = JSON.parse(localStorage.getItem('dossiers') ?? 'null') ?? structuredClone(DEPART);
const garder = () => localStorage.setItem('dossiers', JSON.stringify(tous));
const ELEMENTS = { notes: () => notes, medias: () => actes.filter(a => a.scan) };

export const dossierDe = (espace, id) => tous[espace].de[id] ?? '';
/** Vrai si l'élément est à montrer dans le dossier ouvert (aucun : tout). */
export const dansLeDossier = (espace, id) => !etat.dossier || dossierDe(espace, id) === etat.dossier;
export function ranger(espace, id, nom) {
  if (nom) tous[espace].de[id] = nom; else delete tous[espace].de[id];
  garder();
}

export function barre(espace) {
  const l = ELEMENTS[espace](), nombre = nom => l.filter(x => dossierDe(espace, x.id) === nom).length;
  const puce = (nom, texte, n) => `<button type="button" data-action="ouvrir-dossier" data-nom="${esc(nom)}" aria-pressed="${nom === etat.dossier}">${texte} <em>${n}</em></button>`;
  // « nouveau » et les actions restent à droite, toujours visibles ; seuls les dossiers défilent
  return `<div class="dossiers-barre"><div class="dossiers">${puce('', 'Tout', l.length)}${tous[espace].noms.map(n => puce(n, `${ic('dossier')}${esc(n)}`, nombre(n))).join('')}</div>
    ${etat.dossier ? ico('points', `Actions du dossier « ${etat.dossier} »`, `data-action="actions-dossier" data-espace="${espace}"`) : ''}${ico('nouveauDossier', 'Nouveau dossier', `data-action="nouveau-dossier" data-espace="${espace}"`)}</div>`;
}
export function actions(espace, rendre) {
  menu(etat.dossier, [['Ranger des éléments ici', () => remplir(espace, rendre), 'plus'], ['Renommer', () => renommer(espace, rendre), 'reglages'], ['Supprimer le dossier', () => supprimer(espace, rendre), 'x']]);
}

/** `puis(nom)` : après la création, par exemple y ranger un élément. */
export function creer(espace, rendre, puis) {
  formulaire('Nouveau dossier', [['nom', 'Nom du dossier']], 'Créer', v => {
    const nom = v.nom.trim();
    if (!nom) return avis('Donnez un nom au dossier');
    if (!tous[espace].noms.includes(nom)) tous[espace].noms.push(nom);
    if (puis) puis(nom); else etat.dossier = nom;
    garder();
    avis(`Dossier « ${nom} » créé`);
    rendre();
  });
}
/** Choisir le dossier d'un élément. */
export function deplacer(espace, id, rendre) {
  const vers = nom => () => { ranger(espace, id, nom); avis(nom ? `Rangé dans « ${nom} »` : 'Sorti du dossier'); rendre(); };
  menu('Ranger dans', [...tous[espace].noms.map(n => [n, vers(n), n === dossierDe(espace, id) ? 'coche' : 'dossier']), ['Aucun dossier', vers(''), 'x'],
    ['Nouveau dossier…', () => creer(espace, rendre, nom => ranger(espace, id, nom)), 'plus']]);
}
/** Cocher d'un coup ce qui va dans le dossier ouvert. */
function remplir(espace, rendre) {
  const l = ELEMENTS[espace]();
  formulaire(`Ranger dans « ${etat.dossier} »`, l.map(x => [x.id, x.titre, 'checkbox', dossierDe(espace, x.id) === etat.dossier]), 'Enregistrer', v => {
    for (const x of l) {
      if (v[x.id]) ranger(espace, x.id, etat.dossier);
      else if (dossierDe(espace, x.id) === etat.dossier) ranger(espace, x.id, '');
    }
    rendre();
  });
}
function renommer(espace, rendre) {
  const ancien = etat.dossier;
  formulaire('Renommer le dossier', [['nom', 'Nom', 'text', ancien]], 'Enregistrer', v => {
    const nom = v.nom.trim();
    if (!nom || tous[espace].noms.includes(nom)) return avis('Ce nom est vide ou déjà pris');
    tous[espace].noms[tous[espace].noms.indexOf(ancien)] = nom;
    for (const [id, d] of Object.entries(tous[espace].de)) if (d === ancien) tous[espace].de[id] = nom;
    etat.dossier = nom;
    garder();
    rendre();
  });
}
function supprimer(espace, rendre) {
  const nom = etat.dossier;
  confirmer(`Supprimer « ${esc(nom)} » ?`, 'Son contenu n’est pas effacé : il n’est plus rangé.', 'Supprimer le dossier', () => {
    tous[espace].noms.splice(tous[espace].noms.indexOf(nom), 1);
    for (const [id, d] of Object.entries(tous[espace].de)) if (d === nom) delete tous[espace].de[id];
    etat.dossier = '';
    garder();
    rendre();
  });
}
