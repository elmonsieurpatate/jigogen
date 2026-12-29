/** Le panneau « Affichage », le même sur le graphe et dans Paramètres. */
import { affichage, PREREGLAGES, prereglage, prereglageActif, regler, reinitialiser, TOUTES } from './affichage.js';
import { ACTIONS, lire, retirer, toutAfficher, visible } from './arbre/masques.js';
import { hauteurs, horsPortee } from './arbre/portee.js';
import { centre, etat } from './donnees.js';
import { NIVEAUX } from './filtres.js';
import { aide, bouton, compteur, esc, interrupteur, liste, puces, volet } from './ui/composants.js';

const COULEURS = [['fiabilite', 'Fiabilité'], ['generation', 'Génération'], ['patronyme', 'Nom'], ['aucun', 'Aucune']];
const SURLIGNAGES = [['', 'Rien'], ...NIVEAUX.map((n, i) => [`fiabilite:${i}`, n]), ...[0, 1, 2, 3, 4].map(i => [`generation:${i}`, `Génération ${i}`])];
const ouverts = new Set(['famille']);     // les sections dépliées, d'une fois sur l'autre

const rang = (titre, detail, controle) => `<div class="reglage-rang"><div><strong>${titre}</strong>${detail ? `<small>${detail}</small>` : ''}</div>${controle}</div>`;
const bascule = (cle, titre, detail = '') => rang(titre, detail, interrupteur(cle, affichage[cle], titre));
const profondeur = (cle, titre, detail, max) => {
  const v = affichage[cle], texte = v >= TOUTES ? 'Toutes' : v;
  return rang(titre, detail, compteur(cle, texte, titre, { moins: v > 0 && max > 0, plus: v < TOUTES }));
};

/** Une profondeur en plus ou en moins ; au bout de l'arbre, « Toutes ». */
export function pas(valeur, sens, max) {
  const suivant = (valeur >= TOUTES ? max : valeur) + sens;
  return suivant >= max ? TOUTES : Math.max(0, suivant);
}

function maximum(cle) {
  const h = hauteurs(etat.arbre, centre());
  return cle === 'profondeurDescendante' ? h.desc : h.asc;
}

function famille() {
  const moi = etat.arbre.personnes.get(centre());
  // une branche repliée : on n'est plus sur « Toute la famille », quoi que disent les réglages
  return puces('data-prereglage', PREREGLAGES.map(([v, n]) => [v, n]), lire().length ? '' : prereglageActif())
    + profondeur('profondeurAscendante', 'Ascendants', '', maximum('profondeurAscendante'))
    + profondeur('profondeurDescendante', 'Descendants', '', maximum('profondeurDescendante'))
    + bascule('fratrie', 'Frères et sœurs', moi ? `De ${esc(moi.prenom || moi.nom)}` : '')
    + profondeur('collateraux', 'Oncles et tantes', 'Par degré d’ancêtre', maximum('collateraux'))
    + bascule('enfantsCollateraux', 'Leurs descendants', 'Neveux et cousins')
    + bascule('conjoints', 'Leurs conjoints')
    + bascule('paternel', 'Côté paternel') + bascule('maternel', 'Côté maternel');
}

function branches() {
  const l = lire().filter(f => etat.arbre.personnes.has(f.id));
  if (!l.length) return aide('Sur une fiche, le bouton ≡ puis « Affichage » replie une branche.');
  return l.map(f => rang(esc(etat.arbre.personnes.get(f.id).nom), ACTIONS[f.type],
    bouton('Supprimer', { genre: 'doux danger', attrs: `data-deplier="${f.type}" data-de="${esc(f.id)}"` }))).join('');
}

/** Ce que veulent dire les couleurs choisies. */
function legende() {
  const teintes = affichage.colorerPar === 'fiabilite' ? NIVEAUX.map((n, i) => [`n${i}`, n]) : [];
  return `<p class="legende">${teintes.map(([c, n]) => `<span class="${c}">${n}</span>`).join('')}<span class="homme">Homme</span><span class="femme">Femme</span></p>`;
}

const apparence = () => rang('Couleur des fiches', '', liste('colorerPar', '', COULEURS, affichage.colorerPar, 'data-reglage="colorerPar" aria-label="Couleur des fiches"'))
  + rang('Surligner', 'Fait ressortir une partie', liste('surligner', '', SURLIGNAGES, affichage.surligner, 'data-reglage="surligner" aria-label="Surligner"'))
  + legende();

export function compte() {
  const total = etat.arbre.personnes.size;
  return { total, vus: total - visible(etat.arbre, horsPortee(etat.arbre, centre(), affichage)).masques };
}

function html() {
  const { vus, total } = compte(), repliees = lire().length;
  const section = (cle, titre, corps) => volet(cle, titre, corps, ouverts.has(cle));
  return `<p class="perimetre-compte" aria-live="polite"><strong>${vus}</strong> / ${total} personnes visibles</p>${
    section('famille', 'Famille', famille())}${section('branches', `Branches repliées${repliees ? ` (${repliees})` : ''}`, branches())}${
    section('apparence', 'Apparence', apparence())}`;
}

/** `changer(supprime)` : appelé après chaque réglage ; vrai quand une branche repliée est supprimée. */
export function monterFiltres(boite, changer = () => {}) {
  const dessiner = () => { boite.innerHTML = html(); };
  const appliquer = supprime => { dessiner(); changer(supprime); };
  dessiner();
  boite.classList.add('perimetre');
  boite.addEventListener('click', e => {
    const b = e.target.closest('button'), titre = e.target.closest('summary');
    if (titre) { const d = titre.parentElement; ouverts[d.open ? 'delete' : 'add'](d.dataset.volet); }
    if (!b) return;
    const { prereglage: nom, compteur: cle, sens, deplier, de } = b.dataset;
    if (nom) {
      prereglage(nom);
      if (nom === 'tout') toutAfficher();       // « toute la famille » : les branches repliées aussi
    }
    else if (cle) regler(cle, pas(affichage[cle], Number(sens), maximum(cle)));
    else if (deplier) retirer(de, deplier);
    else return;
    appliquer(Boolean(deplier));
  });
  boite.addEventListener('change', e => {
    const { reglage, interrupteur: cle } = e.target.dataset;
    if (cle) regler(cle, e.target.checked);
    else if (reglage) regler(reglage, e.target.value);
    else return;
    appliquer();
  });
  return { reinitialiser: () => { reinitialiser(); toutAfficher(); appliquer(); } };
}
