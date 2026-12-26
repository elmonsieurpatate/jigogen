/**
 * Le pont entre l'interface (app.html) et le moteur chargé dans son cadre.
 * L'interface n'appelle que `moteur.*` ; les données restent celles de stemma.
 */

import { state } from './state.js';
import { affichage, centre, ensembleVisible, generations } from './portee.js';
import { changerNiveau, citations, niveau } from './fiabilite.js';
import { ancrer, changerReglage, choisirTheme, seulementLignee, toutVoir } from './reglages.js';
import { checkTree } from './check.js';
import { beginUndo, commitUndo } from './history.js';
import { _applyRelation, _findOrCreateFamAsChild, confirmDeleteRecord, getNextFamId, getNextIndiId } from './panels.js';
import { definirParents } from './parents.js';
import { lifeTimelineHtml } from './life.js';
import { fusionner, renommer } from './rattacher.js';
import { highlightMode, resetHighlight } from './relations.js';
import { setPlace } from './places.js';
import { _fullRebuildGraph, _loadDatasetFile, _setDirty, serializeGEDCOM, showDataUI } from './gedcom-io.js';
import { initSVG, svgZoomBy, zoomToFit, zoomToNode } from './render-2d.js';
import { selectDesignView } from './design-d.js';

/** Crée (id nul) ou modifie une fiche ; seuls les champs fournis changent. */
function enregistrer(id, champs, lien) {
  beginUndo('Fiche');
  if (!id) {
    id = getNextIndiId();
    state.individuals.set(id, GEDCOMModule._makeIndi(id));
  }
  const p = state.individuals.get(id);
  if ('givn' in champs) p.givn = champs.givn;
  if ('surn' in champs) p.surn = champs.surn;
  if ('givn' in champs || 'surn' in champs) {
    p.name = `${p.givn} ${p.surn}`.trim() || id.replace(/@/g, '');
    p.displayName = GEDCOMModule.displayNameOf(p.givn, p.surn, p.name);
  }
  if ('sex' in champs) p.sex = champs.sex;
  if ('note' in champs) p.note = champs.note;
  if ('occu' in champs) p.occu = champs.occu;
  if ('maiden' in champs) p.maidenName = champs.maiden;
  if ('dcaus' in champs) p.death.caus = champs.dcaus;
  if ('dead' in champs) p.deceased = champs.dead;
  for (const [famId, m] of Object.entries(champs.mariages || {})) {
    const fam = state.families.get(famId);
    if (!fam) continue;
    const mariage = (fam.marriages[0] ||= { date: '', plac: '', types: [] });
    if ('date' in m) mariage.date = m.date;
    if ('plac' in m) setPlace(mariage, m.plac);
    if ('div' in m) fam.div = m.div;
    if ('divDate' in m) { fam.divDate = m.divDate; if (m.divDate) fam.div = true; }
  }
  if ('bdate' in champs) p.birth.date = champs.bdate;
  if ('bplac' in champs) setPlace(p.birth, champs.bplac);
  if ('ddate' in champs) p.death.date = champs.ddate;
  if ('dplac' in champs) setPlace(p.death, champs.dplac);
  if (p.death.date || p.death.plac) p.deceased = true;
  p.birthYear = GEDCOMModule.birthYearOf(p);
  if (champs.source) (p._unknown ||= []).push(`1 SOUR ${champs.source}`, ...(champs.niveau === '' || champs.niveau === undefined ? [] : [`2 QUAY ${champs.niveau}`]));
  else if (champs.niveau !== undefined && champs.niveau !== '') changerNiveau(p, 0, Number(champs.niveau));
  // père et mère choisis : ils décident seuls de la filiation d'un enfant
  if (lien && !(champs.parents && lien.type === 'child')) rattacher(id, lien);
  if (champs.parents) definirParents(state, id, champs.parents.pere, champs.parents.mere, getNextFamId);
  commitUndo('Fiche');
  showDataUI();
  _fullRebuildGraph({ warm: true });
  return id;
}

function rattacher(id, { type, cible }) {
  // un parent rejoint la famille existante s'il y reste une place
  if (type === 'parent') {
    const sexe = state.individuals.get(id).sex;
    for (const f of state.individuals.get(cible).famc) {
      const fam = state.families.get(f);
      const place = fam && (sexe === 'F' ? ['wife', 'husb'] : ['husb', 'wife']).find(c => !fam[c]);
      if (place) { fam[place] = id; state.individuals.get(id).fams.push(f); return; }
    }
  }
  // un frère ou une sœur est un enfant de plus dans la famille des parents
  if (type === 'sibling') {
    const fam = _findOrCreateFamAsChild(cible);
    if (!fam.chil.includes(id)) fam.chil.push(id);
    const p = state.individuals.get(id);
    if (!p.famc.includes(fam.id)) p.famc.push(fam.id);
    return;
  }
  _applyRelation(id, { type, targetId: cible });
}

function retirerSource(id, index) {
  const p = state.individuals.get(id);
  const c = citations(p)[index];
  if (!c) return;
  beginUndo('Source');
  p._unknown.splice(c.start, c.end - c.start);
  commitUndo('Source');
  _setDirty(true);
}

/** Défait une union sans enfant (avec enfants, on change leur père ou leur mère). */
function delierUnion(id, famId) {
  const fam = state.families.get(famId);
  if (!fam || fam.chil.length) return false;
  beginUndo('Union');
  for (const c of [fam.husb, fam.wife]) {
    const i = c && state.individuals.get(c);
    if (i) i.fams = i.fams.filter(f => f !== famId);
  }
  state.families.delete(famId);
  commitUndo('Union');
  showDataUI();
  _fullRebuildGraph({ warm: true });
  return true;
}

function decrireMedia(obje, { titre, note, type }) {
  const m = state.media.get(obje);
  if (!m) return;
  beginUndo('Photo');
  m.title = titre;
  m.note = note;
  if (type) m.type = type;
  commitUndo('Photo');
  _setDirty(true);
}

/**
 * La photo de profil : un média à part (TYPE portrait), absent de la grille des
 * médias. `chemin` vide la retire. Rend les fichiers devenus inutiles.
 */
function definirPortrait(id, chemin) {
  const p = state.individuals.get(id);
  const inutiles = (p.media || []).filter(x => state.media.get(x)?.type === 'portrait')
    .map(x => retirerMedia(id, x)).filter(Boolean);
  if (chemin) {
    const obje = ajouterMedia(id, { chemin, titre: 'Photo de profil' });
    state.media.get(obje).type = 'portrait';
    p._primMedia = obje;
    _setDirty(true);
    _fullRebuildGraph({ warm: true });
  }
  return inutiles;
}

/** Lie un fichier déjà envoyé au serveur à la fiche (OBJE du GEDCOM). */
function ajouterMedia(id, { chemin, titre }) {
  beginUndo('Photo');
  let n = 1;
  while (state.media.has(`@O${n}@`)) n++;
  const obje = `@O${n}@`;
  state.media.set(obje, { id: obje, file: chemin, form: GEDCOMModule.mediaFormOf(chemin), type: '', title: titre });
  const p = state.individuals.get(id);
  (p.media ||= []).push(obje);
  commitUndo('Photo');
  _setDirty(true);
  _fullRebuildGraph({ warm: true });      // la photo de la carte
  return obje;
}

/** Détache ; rend le chemin du fichier si plus personne ne l'utilise. */
function retirerMedia(id, obje) {
  beginUndo('Photo');
  const p = state.individuals.get(id);
  p.media = (p.media || []).filter(x => x !== obje);
  const utilise = [...state.individuals.values(), ...state.families.values()].some(x => x.media?.includes(obje));
  const chemin = utilise ? null : state.media.get(obje)?.file;
  if (!utilise) state.media.delete(obje);
  commitUndo('Photo');
  _setDirty(true);
  _fullRebuildGraph({ warm: true });      // la photo de la carte
  return chemin;
}

/** Fusionne l'arbre d'un proche ; `essai` ne change rien, rend juste le bilan. */
function fusionnerArbre(texte, moi, lui, essai) {
  const autre = lireAutre(texte);
  if (essai) {
    return fusionner({ individuals: structuredClone(state.individuals), families: structuredClone(state.families) }, autre, moi, lui);
  }
  beginUndo('Rattachement');
  const bilan = fusionner(state, autre, moi, lui);
  state.otherLines = [...(state.otherLines || []), ...sansEntete(autre.otherLines)];
  commitUndo('Rattachement');
  showDataUI();
  _fullRebuildGraph();
  return bilan;
}

/** L'autre fichier, avec des identifiants qui ne heurtent pas les miens. */
function lireAutre(texte) {
  const miens = [...state.individuals.keys(), ...state.families.keys(), ...state.media.keys(), ...(state.otherLines || [])];
  let n = 1;
  while (miens.some(x => x.includes(`@X${n}_`))) n++;
  return GEDCOMModule.parseGEDCOM(renommer(texte, `X${n}_`));
}
// l'en-tête « émetteur » de l'autre fichier ne doit pas doubler le mien
const sansEntete = lignes => {
  let garder = true;
  return (lignes || []).filter(l => {
    if (l.startsWith('0 ')) garder = !/ (SUBM|SUBN)\b/.test(l);
    return garder;
  });
};

function supprimer(id) {
  state._pendingDeleteId = id;
  state._pendingDeleteType = 'INDI';
  confirmDeleteRecord();
}

let _cadrage = 0;
let _cible = null;              // la personne qu'on vient d'enregistrer

/** La vue Arbre s'ouvre lisible, sur la personne centrale ; Force, en entier. */
function cadrer() {
  if (!state.treeLayout && !_cible) { setTimeout(zoomToFit, 2500); return; }   // le temps de se poser
  if (innerWidth >= 1000 && !_cible) { setTimeout(zoomToFit, 900); return; }    // assez large : tout
  // téléphone : des cartes assez grandes pour le doigt, centrées sur la personne
  // centrale ; après les recadrages du moteur, pour avoir le dernier mot
  clearTimeout(_cadrage);
  const vers = _cible;
  _cadrage = setTimeout(() => zoomToNode(vers || centre()), 2000);
}

export function demarrerMoteur() {
  // compte neuf, sans arbre : le dessin n'a pas encore été préparé
  if (!state.gMain) initSVG();
  selectDesignView('chart');          // jamais la 3D
  window.moteur = {
    state, affichage, centre, generations, ensembleVisible, citations, niveau, checkTree,
    enregistrer, supprimer, cadrer, ajouterMedia, retirerMedia, decrireMedia, definirPortrait, retirerSource, delierUnion,
    rattacher: fusionnerArbre, lireAutre,
    vie: lifeTimelineHtml,
    lignee(id, mode) {
      resetHighlight();
      state.selectedIndiId = id;
      highlightMode(mode);
      state.selectedIndiId = null;
      clearTimeout(_cadrage);
      _cadrage = setTimeout(zoomToFit, 400);          // pour voir toute la lignée
    },
    effacerLignee: resetHighlight,
    zoom: svgZoomBy,
    toutCadrer: zoomToFit,
    montrer(id) {
      if (!state.nodes.some(n => n.id === id)) toutVoir(true);
      // tous les recadrages des quelques secondes qui suivent visent cette personne
      _cible = id;
      setTimeout(() => { _cible = null; }, 5000);
      cadrer();
    },
    vue(nom) {
      state.temps = nom === 'temps';    // l'arbre, rangé par année de naissance
      selectDesignView(nom === 'force' ? 'force' : 'chart');
      cadrer();
    },
    regler(cle, valeur) { changerReglage(cle, valeur); cadrer(); },
    toutVoir(oui) { toutVoir(oui); cadrer(); },
    ancrer(id) { resetHighlight(); ancrer(id); cadrer(); },
    seulementLignee() { resetHighlight(); seulementLignee(); cadrer(); },
    theme: choisirTheme,
    texte: serializeGEDCOM,
    lire: texte => GEDCOMModule.parseGEDCOM(texte),
    decoder: octets => GEDCOMModule.decodeGedcom(octets),
    redessiner: () => _fullRebuildGraph({ warm: true }),
    importer: (texte, nom) => Promise.resolve(_loadDatasetFile(new File([texte], nom), null, { keepMedia: true })).then(cadrer),
  };
  window.surFiche = id => parent.ouvrirFiche?.(id);
  cadrer();
  parent.moteurPret?.(window.moteur);
}
