/** Notes : l'explorateur de dossiers. Une note ou un fichier : ecrans/note.js. */
import { archiveDesNotes } from '../archive-notes.js';
import { DOSSIER, agir, chemin, chercher, destinations, enfants, liste } from '../notes.js';
import { etat } from '../donnees.js';
import { paginer } from '../pages.js';
import { telecharger } from '../telecharger.js';
import { televerser } from '../televersement.js';
import { barrePages, bouton, choix, icone, ligne, groupe, plier, recherche, vide } from '../ui/composants.js';
import { ILLUSTRATIONS } from '../ui/illustrations.js';
import { menu } from '../ui/menu.js';
import { dire } from '../ui/message.js';
import { arborescence, element, fil } from './notes-elements.js';
import { monterNote } from './note.js';

const VUE = 'notes-vue';
const NOUVEAU = [{ valeur: 'dossier', texte: 'Nouveau dossier' }, { valeur: 'note', texte: 'Nouvelle note' }, { valeur: 'importer', texte: 'Importer des photos ou PDF' }];

/** Renommer, déplacer ou supprimer ; rend ce qui a été fait, ou null. */
export async function actionsSur(notes, n) {
  const quoi = await menu(n.titre, [{ valeur: 'renommer', texte: 'Renommer' }, { valeur: 'deplacer', texte: 'Déplacer…' }, { valeur: 'supprimer', texte: 'Supprimer', genre: 'danger' }]);
  if (quoi === 'renommer') {
    const titre = prompt('Nouveau nom', n.titre)?.trim();
    if (!titre) return null;
    await agir('enregistrer', { id: n.id, version: n.version, titre });
  } else if (quoi === 'deplacer') {
    const vers = await menu(`Déplacer « ${n.titre} » vers`, [{ valeur: '0', texte: 'Mes notes' },
      ...destinations(notes, n.id).map(d => ({ valeur: d.id, texte: chemin(notes, d.id).map(x => x.titre).join(' / ') }))]);
    if (vers === null) return null;
    await agir('deplacer', { id: n.id, parent: Number(vers) || null });
  } else if (quoi === 'supprimer') {
    if (!confirm(`Supprimer ${n.dossier === DOSSIER ? `le dossier « ${n.titre} » et tout son contenu` : `« ${n.titre} »`} ?`)) return null;
    await agir('supprimer', { id: n.id });
  } else return null;
  return quoi;
}

export async function ecranNotes(zone, { quoi, ouvrir }) {
  const id = Number(quoi) || null;
  let notes;
  try { notes = await liste(); } catch (e) { zone.innerHTML = vide(e.message); return; }
  const ici = notes.find(n => n.id === id);
  if (ici && ici.dossier !== DOSSIER) return monterNote(zone, ici, notes, ouvrir);

  const dossier = ici?.id ?? null;
  let cherche = '', trouvees = [], numero = 1, grille = localStorage.getItem(VUE) !== 'liste';
  zone.innerHTML = `<nav class="fil">${fil(notes, dossier)}</nav>
    <div class="explorateur"><aside class="arborescence">${arborescence(notes, dossier)}</aside><div>
      <div class="barre-notes">${recherche('Rechercher')}<div></div>${bouton(`${icone('ajouter')}<span>Nouveau</span>`, { attrs: 'data-nouveau' })}</div>
      <input type="file" accept="image/*,application/pdf" multiple hidden>
      <div class="elements"></div>${groupe('', ligne({ titre: 'Tout télécharger (.zip)', attrs: 'data-zip' }))}</div></div>`;
  const q = s => zone.querySelector(s);
  const montrer = () => {
    const mot = plier(cherche.trim());
    // le texte entier (serveur), le titre et les noms des personnes liées
    const l = mot ? notes.filter(n => trouvees.includes(n.id) || plier(`${n.titre} ${n.liens.personnes.map(p => etat.arbre.personnes.get(p)?.nom ?? '').join(' ')}`).includes(mot)) : enfants(notes, dossier);
    const page = paginer(l, numero);
    q('.barre-notes > div').innerHTML = choix('data-vue', [['grille', 'Grille'], ['liste', 'Liste']], grille ? 'grille' : 'liste');
    q('.elements').innerHTML = l.length
      ? `<div class="${grille ? 'en-grille' : 'en-liste'}">${page.tranche.map(n => element(notes, n, { grille, cherche: mot })).join('')}</div>${barrePages(page)}`
      : vide(mot ? 'Aucun résultat.' : `${ILLUSTRATIONS.dossier}<strong>Ce dossier est vide</strong><br>Créez un dossier ou une note, ou déposez des fichiers ici.`);
  };
  montrer();

  const relire = () => ecranNotes(zone, { quoi, ouvrir });
  const essayer = async travail => { try { await travail(); } catch (e) { dire(e.message); } };
  const importer = async (fichiers, parent) => {
    for (const f of fichiers) {
      dire('Envoi…');
      await agir('creer', { parent, titre: f.name.replace(/\.\w+$/, ''), fichier: await televerser(f, 'note-') });
    }
    await relire();
  };
  const nouveau = async pres => {
    const quoiFaire = await menu('Nouveau', NOUVEAU, { pres });
    if (quoiFaire === 'importer') q('input[type=file]').click();
    else if (quoiFaire === 'note') ouvrir(String((await agir('creer', { parent: dossier, titre: 'Nouvelle note' })).note.id));
    else if (quoiFaire === 'dossier') {
      const titre = prompt('Nom du dossier')?.trim();
      if (titre) { await agir('creer', { dossier: true, parent: dossier, titre }); await relire(); }
    }
  };

  let attente = 0;
  zone.oninput = e => {
    if (e.target.type !== 'search') return;
    cherche = e.target.value;
    numero = 1;
    clearTimeout(attente);
    montrer();
    attente = setTimeout(() => essayer(async () => { trouvees = cherche.trim() ? await chercher(cherche) : []; montrer(); }), 250);
  };
  zone.onchange = e => essayer(async () => { if (e.target.type === 'file') await importer(e.target.files, dossier); });
  zone.onclick = e => essayer(async () => {
    const b = e.target.closest('[data-voir],[data-actions],[data-nouveau],[data-zip],[data-page],[data-vue]');
    if (!b) return;
    if (b.dataset.page) { numero = Number(b.dataset.page); montrer(); q('.elements').scrollIntoView(); }
    else if (b.dataset.vue) { grille = b.dataset.vue === 'grille'; localStorage.setItem(VUE, b.dataset.vue); montrer(); }
    else if (b.dataset.voir) ouvrir(b.dataset.voir);
    else if (b.dataset.actions) { if (await actionsSur(notes, notes.find(n => n.id === Number(b.dataset.actions)))) await relire(); }
    else if (b.hasAttribute('data-nouveau')) await nouveau({ x: e.clientX, y: e.clientY });
    else {
      dire('Préparation…');
      const zip = await archiveDesNotes();
      if (zip) telecharger(zip, 'notes.zip'); else dire('Aucune note.');
    }
  });
  glisser(zone, notes, { ranger: relire, importer, essayer });
}

/** À la souris : glisser un élément dans un dossier, ou déposer des fichiers. */
function glisser(zone, notes, { ranger, importer, essayer }) {
  let pris = null;
  const cible = e => e.target.closest('[data-depot]');
  zone.ondragstart = e => { pris = Number(e.target.closest('[data-item]')?.dataset.item) || null; };
  zone.ondragend = () => { pris = null; };
  zone.ondragover = e => { if (cible(e) || e.dataTransfer.types.includes('Files')) e.preventDefault(); };
  zone.ondrop = e => essayer(async () => {
    e.preventDefault();
    const vers = cible(e) ? Number(cible(e).dataset.depot) || null : undefined;
    const fichiers = [...e.dataTransfer.files];
    if (fichiers.length && !pris) return importer(fichiers, vers === undefined ? Number(location.hash.split('/')[1]) || null : vers);
    // jamais un dossier dans lui-même ni dans son contenu
    if (!pris || vers === undefined || chemin(notes, vers).some(n => n.id === pris)) return;
    await agir('deplacer', { id: pris, parent: vers });
    await ranger();
  });
}
