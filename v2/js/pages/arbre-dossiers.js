/** Les dossiers, affichés par Pierre Trees, qui range par chemins : ici on traduit. */
import { FileTree } from '../../vendor/pierre-trees/trees.js';
import * as c from './classement.js';

const propre = s => s.trim().replaceAll('/', '∕') || 'Sans titre';
const large = () => matchMedia('(min-width:900px)').matches;

/** Les chemins de tout l'espace, et ce que chacun désigne. */
export function chemins(espace) {
  const de = new Map(), vers = new Map();
  const ajouter = (dans, nom, suffixe, cible) => {
    let p = `${dans}${propre(nom)}${suffixe}`;
    for (let i = 2; de.has(p); i += 1) p = `${dans}${propre(nom)} (${i})${suffixe}`;
    de.set(p, cible); vers.set(cible.id, p);
    return p;
  };
  const parcourir = (fid, dans) => {
    for (const d of c.sousDossiers(espace, fid)) parcourir(d.id, ajouter(dans, d.nom, '/', { type: 'dossier', id: d.id }));
    for (const x of c.contenu(espace, fid)) ajouter(dans, x.titre, '', { type: 'element', id: x.id });
  };
  parcourir('', '');
  return { de, vers };
}

/** `gestes` : choisir(cible), deplacer(cible, dossier), renommer(cible, nom), actions(cible), ouvert(id, oui). */
export function creerArbre(element, espace, ouverts, gestes) {
  let t = chemins(espace);
  const cible = chemin => t.de.get(chemin) ?? t.de.get(`${chemin}/`);
  const deplies = () => [...ouverts].map(id => t.vers.get(id)).filter(Boolean);
  const arbre = new FileTree({
    paths: [...t.de.keys()], initialExpandedPaths: deplies(), initialExpansion: 'closed',
    itemHeight: large() ? 30 : 46, stickyFolders: true, fileTreeSearchMode: 'hide-non-matches', nameTruncationPriority: 'start', flattenEmptyDirectories: false,
    icons: { set: 'standard', colored: false },
    dragAndDrop: {
      openOnDropDelay: 600,
      onDropComplete: e => e.draggedPaths.forEach(p => gestes.deplacer(cible(p), cible(e.target.directoryPath)?.id ?? '')),
    },
    renaming: { onRename: e => gestes.renommer(cible(e.sourcePath), e.destinationPath.replace(/\/$/, '').split('/').pop()) },
    composition: { contextMenu: { enabled: true, triggerMode: 'both', buttonVisibility: large() ? 'when-needed' : 'always',
      onOpen: (item, contexte) => { contexte.close({ restoreFocus: false }); gestes.actions(cible(item.path)); } } },
    onExpandedChange: (chemin, oui) => gestes.ouvert(cible(chemin)?.id, oui),
    onSelectionChange: l => { if (l.length === 1) gestes.choisir(cible(l[0])); },
  });
  arbre.render({ containerWrapper: element });
  // au doigt, le « ⋯ » de la bibliothèque n'est que dessiné : l'appui sur le bord droit ouvre le menu.
  // La ligne se lit à la pose du doigt : au relâcher, un calque de survol l'a déjà recouverte.
  let pose = null;
  element.addEventListener('pointerdown', e => { pose = e.composedPath().find(n => n.dataset?.type === 'item') ?? null; }, true);
  element.addEventListener('click', e => {
    if (large() || !pose || e.clientX < pose.getBoundingClientRect().right - 48) return;
    e.stopPropagation();
    gestes.actions(cible(pose.dataset.itemPath));
  }, true);
  return {
    chercher: q => arbre.setSearch(q || null),
    renommer: id => arbre.startRenaming(t.vers.get(id)),
    montrer(id) {
      const p = t.vers.get(id);
      arbre.getSelectedPaths().filter(x => x !== p).forEach(x => arbre.getItem(x)?.deselect());
      if (!p) return;
      // les dossiers au-dessus se déplient : le document choisi se voit
      const morceaux = p.replace(/\/$/, '').split('/').slice(0, -1);
      morceaux.forEach((_, i) => arbre.getItem(`${morceaux.slice(0, i + 1).join('/')}/`)?.expand());
      const item = arbre.getItem(p);
      if (item && !item.isSelected()) item.select();
    },
    /** Après un changement : mêmes dossiers dépliés, nouveaux chemins. */
    recharger() {
      t = chemins(espace);
      arbre.resetPaths([...t.de.keys()], { initialExpandedPaths: deplies() });
    },
  };
}
