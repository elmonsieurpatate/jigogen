import { UI } from '../components/ui/index.js';
import { arbreFamilial } from './modele.js';
/** Périmètre et présentation de l’arbre. Partagé par le graphe et les paramètres. */
import { affichage, PREREGLAGES, prereglage, prereglageActif, regler, reinitialiser, TOUTES } from './affichage.js';
import { ACTIONS, lire, retirer, toutAfficher, visible } from './arbre/masques.js';
import { hauteurs, horsPortee } from './arbre/portee.js';
import { centre, etat } from './donnees.js';
import { NIVEAUX } from './filtres.js';
import { aide, bouton, compteur, esc, icone, interrupteur, liste } from './ui/composants.js';

const COULEURS = [['fiabilite', 'Fiabilité des informations'], ['generation', 'Génération'], ['patronyme', 'Nom de famille'], ['aucun', 'Aucune']];
const SURLIGNAGES = [['', 'Aucun'], ...NIVEAUX.map((n, i) => [`fiabilite:${i}`, n]), ...[0, 1, 2, 3, 4].map(i => [`generation:${i}`, `Génération ${i}`])];
const ONGLETS = [['famille', 'Famille', 'arbre'], ['proches', 'Famille élargie', 'personnes'], ['apparence', 'Apparence', 'curseurs']];
const VUES = {
  tout: ['Toute la famille', 'Toutes les personnes'],
  proche: ['Famille proche', '2 générations autour de la référence'],
  lignee: ['Lignée directe', 'Ancêtres et descendants'],
  ascendance: ['Ancêtres', 'Parents, grands-parents…'],
  descendance: ['Descendants', 'Enfants, petits-enfants…'],
};

const rang = (titre, detail, controle) => `<div class="reglage-rang"><div class="affichage-libelle"><strong>${titre}</strong>${detail ? `<small>${detail}</small>` : ''}</div>${controle}</div>`;
const bascule = (cle, titre, detail = '') => rang(titre, detail, interrupteur(cle, affichage[cle], titre));
const groupe = (titre, corps, detail = '') => `<section class="affichage-groupe"><h3>${titre}</h3>${detail ? `<p>${detail}</p>` : ''}${corps}</section>`;
const profondeur = (cle, titre, detail, max) => {
  const v = affichage[cle], texte = v >= TOUTES ? 'Toutes' : v === 0 ? '0' : v;
  return rang(titre, detail, compteur(cle, texte, titre, { moins: v > 0 && max > 0, plus: v < TOUTES && v < max }));
};

/** Une profondeur en plus ou en moins ; au bout de l'arbre, « Toutes ». */
export function pas(valeur, sens, max) {
  const suivant = (valeur >= TOUTES ? max : valeur) + sens;
  return suivant >= max ? TOUTES : Math.max(0, suivant);
}

function maximum(cle) {
  const h = hauteurs(arbreFamilial(etat.arbre), centre());
  return cle === 'profondeurDescendante' ? h.desc : h.asc;
}

function famille() {
  const actif = lire().length ? '' : prereglageActif();
  const modes = `<div class="affichage-vues" role="group" aria-label="Vue de la famille">${PREREGLAGES.map(([v]) => {
    const [nom, detail] = VUES[v];
    return UI.button(`type="button" class="affichage-vue" data-prereglage="${v}" aria-pressed="${v === actif}"`, `<strong>${nom}</strong><small>${detail}</small>`);
  }).join('')}</div>${actif ? '' : '<p class="affichage-personnalisee">Réglages personnalisés</p>'}`;
  return groupe('Qui afficher ?', modes)
    + groupe('Nombre de générations', profondeur('profondeurAscendante', 'Ancêtres', 'Vers les parents', maximum('profondeurAscendante'))
      + profondeur('profondeurDescendante', 'Descendants', 'Vers les enfants', maximum('profondeurDescendante')))
    + groupe('Branches familiales', bascule('paternel', 'Côté paternel', 'Famille du père') + bascule('maternel', 'Côté maternel', 'Famille de la mère'));
}

function branches() {
  const l = lire().filter(f => arbreFamilial(etat.arbre).personnes.has(f.id));
  if (!l.length) return aide('Aucune branche masquée manuellement. Vous pouvez replier une branche depuis le menu d’une fiche.');
  return l.map(f => rang(esc(arbreFamilial(etat.arbre).personnes.get(f.id).nom), ACTIONS[f.type],
    bouton('Afficher', { genre: 'doux', attrs: `data-deplier="${f.type}" data-de="${esc(f.id)}"` }))).join('');
}

function proches() {
  const repliees = lire().length;
  return groupe('Famille autour de la personne de référence',
    bascule('fratrie', 'Frères et sœurs', 'De la personne de référence')
    + profondeur('collateraux', 'Oncles et tantes', '1 : oncles et tantes ; 2 : grands-oncles et grandes-tantes…', maximum('collateraux'))
    + bascule('enfantsCollateraux', 'Neveux et cousins', 'Descendance des frères, sœurs, oncles et tantes')
    + bascule('conjoints', 'Conjoints de la famille élargie', 'Les couples de la lignée directe restent affichés'))
    + groupe(`Branches masquées${repliees ? ` (${repliees})` : ''}`, branches());
}

function legende() {
  const teintes = affichage.colorerPar === 'fiabilite' ? NIVEAUX.map((n, i) => [`n${i}`, n]) : [];
  return `<p class="legende">${teintes.map(([c, n]) => `<span class="${c}">${n}</span>`).join('')}<span class="homme">Homme</span><span class="femme">Femme</span></p>`;
}

const apparence = () => groupe('Couleurs et mise en valeur',
  rang('Couleur des fiches', 'Choisir ce que la couleur représente', liste('colorerPar', '', COULEURS, affichage.colorerPar, 'data-reglage="colorerPar" aria-label="Couleur des fiches"'))
  + rang('Surligner', 'Mettre en évidence un groupe', liste('surligner', '', SURLIGNAGES, affichage.surligner, 'data-reglage="surligner" aria-label="Surligner"'))
  + legende());

export function compte() {
  const total = arbreFamilial(etat.arbre).personnes.size;
  return { total, vus: total - visible(arbreFamilial(etat.arbre), horsPortee(arbreFamilial(etat.arbre), centre(), affichage)).masques };
}

function html(onglet) {
  const { vus, total } = compte(), moi = arbreFamilial(etat.arbre).personnes.get(centre());
  return `<div class="affichage-resume"><div class="affichage-reference">${icone('cible')}<div><small>Personne de référence</small><strong>${esc(moi?.nom || 'Non définie')}</strong></div></div>
    <div class="affichage-mesure" aria-live="polite"><span><strong>${vus}</strong> / ${total} personnes visibles</span><span class="affichage-jauge" aria-hidden="true"><svg viewBox="0 0 100 5" preserveAspectRatio="none"><rect width="${total ? 100 * vus / total : 0}" height="5"/></svg></span></div></div>
    <nav class="affichage-onglets" aria-label="Réglages de l’affichage">${ONGLETS.map(([id, titre, picto]) => UI.button(`type="button" data-affichage-onglet="${id}" aria-pressed="${onglet === id}"`, `${icone(picto)}<span>${titre}</span>`)).join('')}</nav>
    <div class="affichage-contenu">${{ famille, proches, apparence }[onglet]()}</div>`;
}

/** Identité du contrôle pour retrouver le focus après actualisation. */
function identite(el) {
  if (!el) return '';
  return ['affichageOnglet', 'prereglage', 'compteur', 'interrupteur', 'reglage', 'deplier'].map(c => el.dataset[c] ?? '').join('|') + '|' + (el.dataset.sens ?? '') + '|' + (el.dataset.de ?? '');
}

export function monterFiltres(boite, changer = () => {}) {
  let onglet = 'famille';
  const dessiner = () => {
    const actif = boite.contains(document.activeElement) ? identite(document.activeElement) : '';
    const scroll = boite.scrollTop;
    boite.innerHTML = html(onglet);
    if (actif) [...boite.querySelectorAll('button,input,select')].find(el => identite(el) === actif && !el.disabled)?.focus({ preventScroll: true });
    boite.scrollTop = scroll;
  };
  const appliquer = () => { dessiner(); changer(); };
  boite.classList.add('perimetre');
  dessiner();
  boite.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const { affichageOnglet, prereglage: nom, compteur: cle, sens, deplier, de } = b.dataset;
    if (affichageOnglet) { onglet = affichageOnglet; dessiner(); boite.scrollTop = 0; return; }
    if (nom) {
      prereglage(nom);
      if (nom === 'tout') toutAfficher();
    } else if (cle) regler(cle, pas(affichage[cle], Number(sens), maximum(cle)));
    else if (deplier) retirer(de, deplier);
    else return;
    appliquer();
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