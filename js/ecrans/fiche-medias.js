/** L'onglet « Documents » d'une fiche : un explorateur, puis ce que citent les sources. */
import { etat, modifier } from '../donnees.js';
import { changerDossier, contenu, creerDossier, dossiersDe, genreDe, nomDe, parentDe, piecesSous, ranger, sous, titreDe } from '../medias.js';
import { paginer } from '../pages.js';
import { adresseFichier, envoyer } from '../serveur.js';
import { televerser } from '../televersement.js';
import { barrePages, bouton, champ, choix, esc, groupe, icone, rond, vide, zoneTexte } from '../ui/composants.js';
import { ILLUSTRATIONS } from '../ui/illustrations.js';
import { brancherEditeur, editeur, enTexte } from '../ui/texte-riche.js';
import { menu } from '../ui/menu.js';
import { dire } from '../ui/message.js';
import { ligneDocument } from './documents.js';

const VUE = 'medias-vue';
const AJOUTS = [{ valeur: 'dossier', texte: 'Nouveau dossier' }, { valeur: 'fichier', texte: 'Photo ou PDF' }, { valeur: 'lien', texte: 'Lien vers une page' }, { valeur: 'memo', texte: 'Note' }];
const ici = { personne: '', dossier: '', piece: '', numero: 1 };
const NEUVE = { id: '', fichier: 'memo:', titre: '', note: '' };   // une note pas encore enregistrée
const saisir = (question, defaut = '') => prompt(question, defaut)?.replace(/[/\r\n]+/g, ' ').trim().slice(0, 60);

const tuile = (attrs, visuel, titre, detail) => `<div class="element" draggable="true" ${attrs}><button type="button" class="element-ouvrir"><span class="element-visuel">${visuel}</span>
  <span class="element-texte"><strong>${esc(titre)}</strong><small>${esc(detail)}</small></span></button>${rond('actions', `Actions pour ${titre}`, 'data-actions')}</div>`;

function vignette(piece) {
  if (genreDe(piece) === 'Image') return `<img src="${esc(adresseFichier(piece.fichier))}" alt="" loading="lazy" draggable="false">`;
  return genreDe(piece) === 'PDF' ? ILLUSTRATIONS.pdf : ILLUSTRATIONS.note;
}

/** Un média ouvert : on le regarde, on le décrit, on le retire. */
function lecture(piece) {
  const genre = genreDe(piece), url = esc(adresseFichier(piece.fichier));
  const apercu = genre === 'Image' ? `<a href="${url}" target="_blank" rel="noopener"><img class="scan" src="${url}" alt=""></a>`
    : genre === 'Mémo' ? '' : `<p class="centre">${bouton(genre === 'PDF' ? 'Ouvrir le PDF' : 'Ouvrir le lien', { href: url, attrs: 'target="_blank" rel="noopener noreferrer"' })}</p>`;
  return `${bouton('‹ Retour', { genre: 'doux', attrs: 'data-retour' })}${apercu}
    <form data-media>${champ('titre', 'Titre', piece.titre)}${genre === 'Mémo' ? editeur(piece.note, 'Texte de la note') : zoneTexte('note', 'Commentaire', piece.note)}
    <div class="actions">${piece.id ? bouton('Retirer', { genre: 'doux', attrs: 'data-retirer' }) : '<span></span>'}${bouton('Enregistrer', { attrs: 'type="submit"' })}</div></form>`;
}

function explorateur(p, grille) {
  const { dossiers, pieces } = contenu(p, ici.dossier);
  const page = paginer([...dossiers, ...pieces], ici.numero);
  const element = x => (typeof x === 'string'
    ? tuile(`data-dossier="${esc(x)}" data-depot="${esc(x)}"`, ILLUSTRATIONS.dossier, nomDe(x), `${contenu(p, x).dossiers.length + contenu(p, x).pieces.length} élément(s)`)
    : tuile(`data-piece="${esc(x.id)}"`, vignette(x), titreDe(x), genreDe(x)));
  const etapes = ['', ...ici.dossier.split('/').filter(Boolean).map((_, i, t) => t.slice(0, i + 1).join('/'))];
  return `<nav class="fil">${etapes.map(d => `<button type="button" class="lien" data-aller="${esc(d)}" data-depot="${esc(d)}">${esc(d ? nomDe(d) : 'Médias')}</button>`).join(icone('suite'))}</nav>
    <div class="barre-notes">${choix('data-vue', [['grille', 'Grille'], ['liste', 'Liste']], grille ? 'grille' : 'liste')}${
      etat.compte ? bouton(`${icone('ajouter')}<span>Nouveau</span>`, { attrs: 'data-nouveau' }) : ''}</div>
    <input type="file" accept="image/*,application/pdf" multiple hidden data-pieces>
    <div class="elements">${page.tranche.length ? `<div class="${grille ? 'en-grille' : 'en-liste'}">${page.tranche.map(element).join('')}</div>${barrePages(page)}`
      : vide(`${ILLUSTRATIONS.dossier}<strong>Aucun média</strong>`)}</div>`;
}

/** Ce qui vient des sources citées (les fichiers déposés sont déjà au-dessus). */
function references(p) {
  const miens = new Set(p.pieces.map(x => x.id));
  const l = etat.documents.filter(d => d.personnes.includes(p.id) && !miens.has(d.cle));
  return groupe('Sources et transcriptions', l.map(d => ligneDocument(d)).join(''));
}

/** `relire` redessine la fiche avec les données fraîches. */
export function monterMedias(zone, p, relire) {
  if (ici.personne !== p.id) Object.assign(ici, { personne: p.id, dossier: '', piece: '', numero: 1 });
  if (ici.dossier && !dossiersDe(p).includes(ici.dossier)) ici.dossier = '';
  const piece = ici.piece === 'neuve' ? NEUVE : p.pieces.find(x => x.id === ici.piece);
  const grille = localStorage.getItem(VUE) !== 'liste';
  zone.innerHTML = piece ? lecture(piece) : explorateur(p, grille) + references(p);
  const texte = zone.querySelector('.editeur') && brancherEditeur(zone);

  const essayer = async (travail, message = 'Enregistré') => {
    try { await travail(); dire(message); relire(); } catch (e) { dire(e.message); }
  };
  const personne = () => etat.arbre.personnes.get(p.id);
  /** Ajoute par une opération, puis range le nouveau média dans le dossier ouvert. */
  const ajouter = async op => {
    const avant = new Set(personne().pieces.map(x => x.id));
    await modifier([{ ...op, cible: p.id }]);
    const neuf = personne().pieces.find(x => !avant.has(x.id));
    if (neuf && ici.dossier) await modifier([ranger(personne(), neuf.id, ici.dossier)]);
  };
  const envoyerFichiers = fichiers => essayer(async () => {
    for (const f of fichiers) {
      dire('Envoi…');
      const chemin = await televerser(f);
      try { await ajouter({ op: 'media.ajouter', chemin, titre: f.name.replace(/\.\w+$/, '').slice(0, 200) }); } catch (e) {
        await envoyer('media.php', { supprimer: chemin });        // pas de fichier orphelin
        throw e;
      }
    }
  });
  /** Détache de la fiche, puis efface le fichier que plus rien ne cite. */
  const retirer = async pieces => {
    await modifier(pieces.map(x => ({ op: 'media.retirer', cible: p.id, media: x.id })));
    for (const { fichier } of pieces) {
      if (!/^[a-z]{2,}:/i.test(fichier) && !etat.gedcom.includes(`FILE ${fichier}`)) await envoyer('media.php', { supprimer: fichier }).catch(() => {});
    }
  };

  const nouveau = async pres => {
    const quoi = await menu('Nouveau', AJOUTS, { pres });
    if (quoi === 'fichier') zone.querySelector('[data-pieces]').click();
    else if (quoi === 'dossier') {
      const nom = saisir('Nom du dossier');
      if (nom) await essayer(() => modifier([creerDossier(personne(), sous(ici.dossier, nom))]));
    } else if (quoi === 'lien') {
      const url = prompt('Adresse de la page (https://…)')?.trim();
      if (url) await essayer(() => ajouter({ op: 'lien.ajouter', url }));
    } else if (quoi === 'memo') { ici.piece = 'neuve'; relire(); }
  };
  const destination = async (titre, exclu) => menu(titre, [{ valeur: '/', texte: 'Médias' },
    ...dossiersDe(personne()).filter(d => d !== exclu && !d.startsWith(`${exclu}/`)).map(d => ({ valeur: d, texte: d.replace(/\//g, ' / ') }))]);
  const deplacerDossier = (de, parent) => {
    const vers = sous(parent, nomDe(de));
    if (vers === de || parent === de || parent.startsWith(`${de}/`)) return;
    if (dossiersDe(personne()).includes(vers)) { dire('Un dossier de ce nom est déjà là'); return; }
    essayer(() => modifier([changerDossier(personne(), de, vers)]));
  };

  const actionsDossier = async d => {
    const quoi = await menu(nomDe(d), [{ valeur: 'renommer', texte: 'Renommer' }, { valeur: 'deplacer', texte: 'Déplacer…' }, { valeur: 'supprimer', texte: 'Supprimer', genre: 'danger' }]);
    if (quoi === 'renommer') {
      const nom = saisir('Nouveau nom', nomDe(d));
      if (!nom || nom === nomDe(d)) return;
      const vers = sous(parentDe(d), nom);
      if (dossiersDe(personne()).includes(vers)) dire('Un dossier de ce nom existe déjà');
      else await essayer(() => modifier([changerDossier(personne(), d, vers)]));
    } else if (quoi === 'deplacer') {
      const vers = await destination(`Déplacer « ${nomDe(d)} » vers`, d);
      if (vers) deplacerDossier(d, vers === '/' ? '' : vers);
    } else if (quoi === 'supprimer' && confirm(`Supprimer le dossier « ${nomDe(d)} » et tout son contenu ?`)) {
      await essayer(async () => {
        const perdus = piecesSous(personne(), d);
        if (perdus.length) await retirer(perdus);
        await modifier([changerDossier(personne(), d, '')]);
      }, 'Supprimé');
    }
  };
  const actionsPiece = async x => {
    const quoi = await menu(titreDe(x), [{ valeur: 'ouvrir', texte: 'Ouvrir et décrire' }, { valeur: 'deplacer', texte: 'Déplacer…' }, { valeur: 'supprimer', texte: 'Supprimer', genre: 'danger' }]);
    if (quoi === 'ouvrir') { ici.piece = x.id; relire(); }
    else if (quoi === 'deplacer') {
      const vers = await destination(`Déplacer « ${titreDe(x)} » vers`);
      if (vers) await essayer(() => modifier([ranger(personne(), x.id, vers === '/' ? '' : vers)]));
    } else if (quoi === 'supprimer' && confirm(`Supprimer « ${titreDe(x)} » ?`)) await essayer(() => retirer([x]), 'Supprimé');
  };

  zone.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const element = b.closest('.element');
    if (element) {
      const { dossier, piece: id } = element.dataset;
      if (b.hasAttribute('data-actions')) {
        if (!etat.compte) return;
        if (dossier) actionsDossier(dossier); else actionsPiece(p.pieces.find(x => x.id === id));
        return;
      }
      if (dossier) Object.assign(ici, { dossier, numero: 1 }); else ici.piece = id;
    } else if (b.dataset.aller !== undefined) Object.assign(ici, { dossier: b.dataset.aller, numero: 1 });
    else if (b.dataset.vue) localStorage.setItem(VUE, b.dataset.vue);
    else if (b.dataset.page) ici.numero = Number(b.dataset.page);
    else if (b.hasAttribute('data-retour')) ici.piece = '';
    else if (b.hasAttribute('data-nouveau')) { nouveau({ x: e.clientX, y: e.clientY }); return; }
    else if (b.hasAttribute('data-retirer')) {
      if (confirm('Retirer ce média ?')) essayer(async () => { ici.piece = ''; await retirer([piece]); }, 'Supprimé');
      return;
    } else return;
    relire();
  };
  zone.onsubmit = e => {
    if (!e.target.matches('[data-media]')) return;
    e.preventDefault();
    const titre = e.target.elements.titre.value.trim();
    const note = texte ? enTexte(texte) : e.target.elements.note.value.trim();
    if (piece.id) essayer(() => modifier([{ op: 'media.definir', id: piece.id, titre, note }]));
    else if (!note) dire('La note est vide');
    else essayer(async () => { await ajouter({ op: 'memo.ajouter', titre, texte: note }); ici.piece = ''; });
  };
  zone.onchange = e => { if (e.target.hasAttribute('data-pieces')) envoyerFichiers([...e.target.files]); };

  // à la souris : glisser un élément sur un dossier, ou déposer des fichiers
  let pris = null;
  zone.ondragstart = e => { pris = e.target.closest('.element'); };
  zone.ondragend = () => { pris = null; };
  zone.ondragover = e => { if (etat.compte && (e.target.closest('[data-depot]') || e.dataTransfer.types.includes('Files'))) e.preventDefault(); };
  zone.ondrop = e => {
    if (!etat.compte) return;
    e.preventDefault();
    const vers = e.target.closest('[data-depot]')?.dataset.depot;
    if (!pris) { if (e.dataTransfer.files.length) envoyerFichiers([...e.dataTransfer.files]); return; }
    if (vers === undefined) return;
    if (pris.dataset.dossier) deplacerDossier(pris.dataset.dossier, vers);
    else if (p.pieces.find(x => x.id === pris.dataset.piece)?.dossier !== vers) essayer(() => modifier([ranger(personne(), pris.dataset.piece, vers)]));
  };
}
