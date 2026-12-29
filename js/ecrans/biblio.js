/** Bibliothèque : les dossiers et les personnes, la liste, la lecture. */
import { chercher, contexte, filtrer } from '../biblio.js';
import * as actions from '../biblio/actions.js';
import { dedans, dossierDe, dossiers, rangement } from '../biblio/elements.js';
import { monterLecteur, resume } from '../biblio/lecteur.js';
import { etat } from '../donnees.js';
import { bouton, esc, icone, recherche, rond, vide } from '../ui/composants.js';
import { menu } from '../ui/menu.js';
import { dire } from '../ui/message.js';
import { propositions } from './propositions.js';

/** Ce qu'on regardait, retrouvé au retour. */
const vu = { dossier: '', q: '', personne: '', choisi: '' };
const large = () => matchMedia('(min-width:900px)').matches;
const initiales = nom => nom.split(' ').filter(Boolean).filter((_, i, mots) => !i || i === mots.length - 1).map(m => m[0]).join('');
const nomPropre = v => v?.replace(/[/\r\n]+/g, ' ').trim().slice(0, 60);

export function ecranBiblio(zone, { ouvrir }) {
  zone.className = 'ecran-biblio';
  zone.innerHTML = `<aside class="bib-rail"></aside>
    <div class="bib-liste"><div class="bib-barre"><button type="button" class="bib-ou" data-ou></button>${recherche('Rechercher', vu.q)}</div>
      <div class="bib-documents"></div><input type="file" accept="image/*,application/pdf" multiple hidden></div>
    <div class="bib-lecture"></div>`;
  const q = s => zone.querySelector(s);
  const champ = q('.bib-liste input[type=search]'), fichiers = q('input[type=file]');
  let ctx, range, listes = [], visibles = [];

  const rail = () => {
    const personne = vu.personne && etat.arbre.personnes.get(vu.personne);
    const nombre = new Map();
    etat.documents.forEach(d => d.personnes.forEach(id => nombre.set(id, (nombre.get(id) ?? 0) + 1)));
    const frequentes = [...nombre].sort((a, b) => b[1] - a[1]).map(([id, n]) => [etat.arbre.personnes.get(id), n]).filter(x => x[0]).slice(0, 6);
    const rang = (attrs, image, nom, n, actif) => `<button type="button" class="bib-rang" ${attrs}${actif ? ' aria-current="true"' : ''}>${image}<span>${esc(nom)}</span>${n === '' ? '' : `<em>${n}</em>`}</button>`;
    q('.bib-rail').innerHTML = `${etat.compte ? bouton(`${icone('ajouter')}<span>Ajouter</span>`, { attrs: 'data-ajouter' }) : ''}
      <nav>${rang('data-dossier=""', icone('biblio'), 'Tous', etat.documents.length, !vu.dossier)}
      ${listes.map(d => `<div class="bib-ligne" style="--niveau:${d.niveau}">${rang(`data-dossier="${esc(d.chemin)}"`, icone('dossier'), d.nom, d.n, vu.dossier === d.chemin)}${
    etat.compte && vu.dossier === d.chemin ? rond('actions', `Actions pour ${d.nom}`, 'data-gerer') : ''}</div>`).join('')}</nav>
      <h3>Personnes</h3>${personne ? `<div class="bib-ligne">${rang('', icone('personnes'), personne.nom, '', true)}${rond('fermer', 'Toutes les personnes', 'data-oublier')}</div>`
    : `<nav>${frequentes.map(([p, n]) => rang(`data-personne="${esc(p.id)}"`, `<i>${esc(initiales(p.nom))}</i>`, p.nom, n)).join('')}</nav>`}
      ${recherche('Autre personne…', '')}<div class="propositions"></div>`;
  };
  const liste = () => {
    let l = vu.personne ? chercher(etat.documents, ctx, { personne: vu.personne }, {}).liste : etat.documents;
    // une recherche porte sur toute la bibliothèque, pas sur le seul dossier ouvert
    if (vu.q.trim()) l = filtrer(l, { q: vu.q }, ctx.gens);
    else if (vu.dossier) l = l.filter(d => dedans(dossierDe(d, range), vu.dossier));
    visibles = [...l].sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999) || a.titre.localeCompare(b.titre, 'fr'));
    q('[data-ou]').innerHTML = `${icone('dossier')}<span>${esc(vu.q.trim() ? 'Résultats' : vu.dossier.split('/').pop() || 'Tous')}</span><em>${visibles.length}</em>${icone('suite')}`;
    q('.bib-documents').innerHTML = visibles.map(d => `<button type="button" class="bib-doc" data-doc="${esc(d.cle)}" draggable="${Boolean(etat.compte)}"${
      d.cle === vu.choisi ? ' aria-current="true"' : ''}><strong>${esc(d.titre)}</strong><small>${[esc(resume(d)), d.vues.length ? '' : '<b>sans scan</b>'].filter(Boolean).join(' · ')}</small></button>`).join('')
      || vide('Aucun document ici.');
  };
  const lecture = () => {
    if (!large()) return;
    const d = visibles.find(x => x.cle === vu.choisi) ?? visibles[0];
    vu.choisi = d?.cle ?? '';
    q(`[data-doc="${CSS.escape(vu.choisi)}"]`)?.setAttribute('aria-current', 'true');
    if (d) monterLecteur(q('.bib-lecture'), d, tout);
    else q('.bib-lecture').innerHTML = vide('Choisissez un dossier ou importez un document.');
  };
  const tout = () => {
    ctx = contexte(etat.arbre, etat.moi);
    range = rangement(etat.gedcom);
    listes = dossiers(etat.documents, range);
    if (!ctx.gens.has(vu.personne)) vu.personne = '';
    if (vu.dossier && !listes.some(d => d.chemin === vu.dossier)) vu.dossier = '';
    rail();
    liste();
    lecture();
  };
  const essayer = async (travail, message = 'Enregistré') => {
    try { const retour = await travail(); dire(typeof retour === 'string' ? retour : message); } catch (e) { dire(e.message); }
    tout();
  };

  const importer = recus => essayer(async () => {
    const avant = new Set(etat.documents.map(d => d.cle));
    for (const [i, f] of recus.entries()) {
      dire(`Envoi ${i + 1} sur ${recus.length}…`);
      await actions.importer(f, `/${vu.dossier}`);
    }
    Object.assign(vu, { q: '', personne: '', choisi: etat.documents.find(d => !avant.has(d.cle))?.cle ?? vu.choisi });
    champ.value = '';
  }, recus.length > 1 ? `${recus.length} documents importés` : 'Document importé');
  const creerDossier = () => {
    const nom = nomPropre(prompt(vu.dossier ? `Nouveau dossier dans « ${vu.dossier} »` : 'Nom du dossier'));
    if (nom) essayer(async () => { await actions.creerDossier(`/${vu.dossier}`, nom); vu.dossier = [vu.dossier, nom].filter(Boolean).join('/'); });
  };
  const ajouter = async pres => {
    const quoi = await menu('Ajouter', [{ valeur: 'fichiers', texte: 'Importer des photos ou PDF' }, { valeur: 'dossier', texte: 'Nouveau dossier' }], { pres });
    if (quoi === 'fichiers') fichiers.click();
    else if (quoi === 'dossier') creerDossier();
  };
  const gerer = async pres => {
    const chemin = vu.dossier;
    const quoi = await menu(chemin.split('/').pop(), [{ valeur: 'renommer', texte: 'Renommer' }, { valeur: 'supprimer', texte: 'Supprimer', genre: 'danger' }], { pres });
    if (quoi === 'renommer') {
      const nom = nomPropre(prompt('Nouveau nom', chemin.split('/').pop()));
      if (nom) essayer(async () => { await actions.renommer({ dossier: chemin }, nom, etat.documents); vu.dossier = [...chemin.split('/').slice(0, -1), nom].join('/'); });
    } else if (quoi === 'supprimer' && confirm(`Supprimer le dossier « ${chemin} » ? Ses documents sont gardés.`)) {
      essayer(async () => {
        const gardes = await actions.supprimer([{ dossier: chemin }], etat.documents);
        vu.dossier = '';
        return gardes ? `Dossier supprimé, ${gardes} document(s) gardé(s)` : 'Dossier supprimé';
      });
    }
  };
  /** Sur un petit écran, la colonne des dossiers devient un menu. */
  const ou = async pres => {
    const quoi = await menu('Dossiers', [{ valeur: '/', texte: `Tous (${etat.documents.length})` },
      ...listes.map(d => ({ valeur: `/${d.chemin}`, texte: `${'   '.repeat(d.niveau)}${d.nom} (${d.n})` })),
      ...(etat.compte ? [{ valeur: '+', texte: 'Ajouter…' }, ...(vu.dossier ? [{ valeur: '*', texte: `Gérer « ${vu.dossier.split('/').pop()} »…` }] : [])] : [])], { pres });
    if (quoi === '+') ajouter(pres);
    else if (quoi === '*') gerer(pres);
    else if (quoi) { Object.assign(vu, { dossier: quoi.slice(1), q: '' }); champ.value = ''; tout(); }
  };

  zone.oninput = e => {
    if (e.target === champ) { vu.q = champ.value; liste(); }
    else if (e.target.closest('.bib-rail')) q('.bib-rail .propositions').innerHTML = propositions(ctx.proposes, e.target.value, p => `data-personne="${esc(p.id)}"`);
  };
  zone.onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.closest('.bib-lecture')) return;
    const d = b.dataset, pres = { x: e.clientX, y: e.clientY };
    if (d.doc) {
      vu.choisi = d.doc;
      if (!large()) { ouvrir(`doc:${d.doc}`); return; }
      zone.querySelector('.bib-doc[aria-current]')?.removeAttribute('aria-current');
      lecture();
    } else if ('dossier' in d) { Object.assign(vu, { dossier: d.dossier, q: '' }); champ.value = ''; tout(); }
    else if (d.personne) { Object.assign(vu, { personne: d.personne, dossier: '', q: '' }); champ.value = ''; tout(); }
    else if (b.hasAttribute('data-oublier')) { vu.personne = ''; tout(); }
    else if (b.hasAttribute('data-ajouter')) ajouter(pres);
    else if (b.hasAttribute('data-gerer')) gerer(pres);
    else if (b.hasAttribute('data-ou')) ou(pres);
  };
  fichiers.onchange = () => { const recus = [...fichiers.files]; fichiers.value = ''; if (recus.length) importer(recus); };
  glisser(zone, { importer, ranger: (cle, vers) => essayer(() => actions.deplacer([{ document: etat.documents.find(d => d.cle === cle) }], `/${vers}`, etat.documents)) });
  zone.rafraichir = tout;
  tout();
}

/** À la souris : un document se glisse sur un dossier ; des fichiers se déposent n'importe où. */
function glisser(zone, { importer, ranger }) {
  let pris = '';
  const cible = e => e.target.closest('[data-dossier]:not([data-dossier=""])');
  zone.ondragstart = e => { pris = e.target.closest('[data-doc]')?.dataset.doc ?? ''; };
  zone.ondragend = () => { pris = ''; };
  zone.ondragover = e => { if (etat.compte && (pris ? cible(e) : e.dataTransfer.types.includes('Files'))) e.preventDefault(); };
  zone.ondrop = e => {
    if (!etat.compte) return;
    e.preventDefault();
    if (pris && cible(e)) ranger(pris, cible(e).dataset.dossier);
    else if (!pris && e.dataTransfer.files.length) importer([...e.dataTransfer.files]);
  };
}
