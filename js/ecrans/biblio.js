/** Bibliothèque : filtres à gauche, documents au centre, le document lu à droite. */
import { exporter } from '../documents/export.js';
import { chercher, contexte, VIERGE } from '../documents/recherche.js';
import { trouver } from '../documents/catalogue.js';
import { monterDocument } from '../documents/vue/detail.js';
import { ouvrirDoublons, proposes } from '../documents/vue/doublons.js';
import { filtresHtml } from '../documents/vue/filtres.js';
import { monterFormulaire } from '../documents/vue/formulaire.js';
import { ouvrirImport } from '../documents/vue/import.js';
import { entetes, rangee, vignette } from '../documents/vue/liste.js';
import { modifierPlusieurs } from '../documents/vue/selection.js';
import { etat } from '../donnees.js';
import { paginer } from '../pages.js';
import { personnesProposees } from '../annuaire.js';
import { barrePages, bouton, choix, esc, puces, recherche, rond, vide } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { propositions } from './propositions.js';

const AUTOUR = [['parents', 'Parents'], ['conjoints', 'Conjoints'], ['enfants', 'Enfants'], ['fratrie', 'Fratrie']];
const filtre = { ...VIERGE }, autour = {}, coches = new Set();
let mode = 'liste', numero = 1, selection = false, lu = '';
try { mode = localStorage.getItem('documents-vue') === 'galerie' ? 'galerie' : 'liste'; } catch { /* sans mémoire */ }
const large = () => matchMedia('(min-width:1100px)').matches;

export function ecranBiblio(zone) {
  const compte = Boolean(etat.compte);
  zone.innerHTML = `<div class="archives">
    <details class="arc-filtres"${matchMedia('(min-width:760px)').matches ? ' open' : ''}><summary>Filtres <small></small></summary><div></div></details>
    <div class="arc-centre">
      <div class="arc-barre">${recherche('Personne, mot, date, commune…', filtre.q)}<div class="arc-vue"></div>${compte ? bouton('Importer', { attrs: 'data-importer' }) : ''}</div>
      <div class="arc-propositions"></div><div class="arc-personne"></div>
      <div class="arc-outils"></div><div class="arc-resultats"></div></div>
    <aside class="arc-lecture" aria-label="Document"></aside></div>`;
  const q = s => zone.querySelector(s);
  const champ = q('input[type=search]');
  let ctx, gens, resultats = [], nombreDoublons = 0;

  const personne = () => {
    const p = gens.find(x => x.id === filtre.personne);
    q('.arc-personne').innerHTML = p ? `<div class="arc-choisie"><strong>${esc(p.nom)}</strong><small>${esc(p.detail)}</small>${rond('fermer', 'Ne plus filtrer sur cette personne', 'data-oublier')}</div>
      <div class="arc-autour"><span>Élargir à</span>${puces('data-autour', AUTOUR, k => Boolean(autour[k]))}</div>` : '';
  };
  const montrer = () => {
    resultats = chercher(etat.documents, ctx, filtre, autour);
    // la galerie ne montre que ce qui se voit
    const vus = mode === 'galerie' ? resultats.filter(r => r.doc.vues.length) : resultats;
    const page = paginer(vus, numero, mode === 'galerie' ? 36 : 60);
    numero = page.page;
    const actifs = Object.keys(VIERGE).filter(k => filtre[k] && !['q', 'personne'].includes(k)).length;
    q('.arc-filtres small').textContent = actifs ? `(${actifs})` : '';
    q('.arc-vue').innerHTML = choix('data-mode', [['liste', 'Liste'], ['galerie', 'Galerie']], mode);
    q('.arc-outils').innerHTML = `<span>${resultats.length} document${resultats.length > 1 ? 's' : ''}</span>${compte ? `<button type="button" data-selection aria-pressed="${selection}">Sélectionner</button>
      ${nombreDoublons ? `<button type="button" data-doublons>Doublons (${nombreDoublons})</button>` : ''}<button type="button" data-nouveau>Nouveau</button>` : ''}
      ${selection ? `<div class="arc-lot"><strong>${coches.size} choisi(s)</strong><button type="button" data-tous>Tous les résultats</button><button type="button" data-lot>Classer et rattacher</button><button type="button" data-exporter>Exporter</button></div>` : ''}`;
    const etatDe = d => ({ arbre: etat.arbre, cochee: selection ? coches.has(d.cle) : null, actif: d.cle === lu });
    q('.arc-resultats').innerHTML = !vus.length ? vide(mode === 'galerie' ? 'Aucun document avec image.' : 'Aucun document.') : mode === 'galerie'
      ? `<div class="doc-galerie">${page.tranche.map(r => vignette(r.doc, etatDe(r.doc))).join('')}</div>${barrePages(page)}`
      : `<ul class="doc-liste">${entetes}${page.tranche.map(r => rangee(r.doc, { ...etatDe(r.doc), raison: r.raison })).join('')}</ul>${barrePages(page)}`;
  };
  const lire = cle => {
    lu = cle;
    const lecture = q('.arc-lecture');
    if (cle) monterDocument(lecture, cle, { surChange });
    else lecture.innerHTML = vide('Choisissez un document pour le lire ici.');
    lecture.scrollTop = 0;
    for (const a of zone.querySelectorAll('[data-ouvrir]')) a.closest('li,figure').classList.toggle('actif', a.dataset.ouvrir === cle);
  };
  const tout = () => {
    ctx = contexte(etat.arbre);
    gens = personnesProposees(etat.arbre);
    if (!etat.arbre.personnes.has(filtre.personne)) filtre.personne = '';
    for (const c of coches) if (!etat.documents.some(d => d.cle === c)) coches.delete(c);
    nombreDoublons = compte ? proposes().length : 0;
    q('.arc-filtres > div').innerHTML = filtresHtml(filtre, etat.documents);
    personne();
    montrer();
  };
  /** Après une écriture : la liste suit, le document reste ouvert. */
  const surChange = cle => { lu = cle; tout(); lire(cle); };
  const choisis = () => [...coches].map(c => trouver(etat.documents, c)).filter(Boolean);

  zone.oninput = e => {
    numero = 1;
    if (e.target === champ) {
      filtre.q = champ.value;
      q('.arc-propositions').innerHTML = propositions(gens, champ.value, p => `data-personne="${esc(p.id)}"`);
      montrer();
    } else if (e.target.closest('.arc-filtres')) { filtre[e.target.name] = e.target.value; montrer(); }
  };
  zone.onchange = e => {
    const c = e.target.dataset.cocher;
    if (!c) return;
    if (e.target.checked) coches.add(c); else coches.delete(c);
    montrer();
  };
  zone.ondragover = e => { if (compte && e.dataTransfer.types.includes('Files')) e.preventDefault(); };
  zone.ondrop = e => {
    if (!compte || !e.dataTransfer.files.length) return;
    e.preventDefault();
    ouvrirImport({ fichiers: [...e.dataTransfer.files], personnes: filtre.personne ? [{ id: filtre.personne }] : [], surFait: tout });
  };
  zone.onclick = async e => {
    const ouvre = e.target.closest('[data-ouvrir]');
    if (ouvre) {
      e.preventDefault();
      if (large()) lire(ouvre.dataset.ouvrir); else location.hash = `biblio/${encodeURIComponent(`doc:${ouvre.dataset.ouvrir}`)}`;
      return;
    }
    const b = e.target.closest('button');
    if (!b || b.closest('.arc-lecture')) return;
    const d = b.dataset;
    if (d.page) { numero = Number(d.page); montrer(); q('.arc-resultats').scrollIntoView(); return; }
    if ('importer' in d) return ouvrirImport({ personnes: filtre.personne ? [{ id: filtre.personne }] : [], surFait: tout });
    if ('doublons' in d) return ouvrirDoublons(() => { tout(); if (large()) lire(trouver(etat.documents, lu)?.cle ?? ''); });
    if ('nouveau' in d) {
      const lieu = large() ? q('.arc-lecture') : null;
      if (!lieu) return ouvrirImport({ surFait: tout });
      return monterFormulaire(lieu, null, cle => surChange(cle ?? ''), { personnes: filtre.personne ? [{ id: filtre.personne }] : [] });
    }
    if ('lot' in d) return coches.size ? modifierPlusieurs(choisis(), tout) : dire('Cochez des documents.');
    if ('exporter' in d) {
      if (!coches.size) return dire('Cochez des documents.');
      dire('Préparation…');
      const absents = await exporter(choisis(), etat.arbre).catch(err => { dire(err.message); });
      if (absents) dire(`${absents} fichier(s) introuvable(s), non exporté(s).`);
      return;
    }
    numero = 1;
    if (d.personne) {
      Object.assign(filtre, { personne: d.personne, q: '' });
      champ.value = '';
      champ.blur();
      q('.arc-propositions').innerHTML = '';
      personne();
    } else if ('oublier' in d) { filtre.personne = ''; personne(); }
    else if (d.autour) { autour[d.autour] = !autour[d.autour]; personne(); }
    else if (d.mode) { mode = d.mode; try { localStorage.setItem('documents-vue', mode); } catch { /* sans mémoire */ } }
    else if ('selection' in d) { selection = !selection; coches.clear(); }
    else if ('tous' in d) resultats.forEach(r => coches.add(r.doc.cle));
    else if ('effacer' in d) { Object.assign(filtre, VIERGE); champ.value = ''; return tout(); }
    else return;
    montrer();
  };
  zone.rafraichir = () => { tout(); if (large()) lire(trouver(etat.documents, lu)?.cle ?? ''); };
  tout();
  if (large()) lire(trouver(etat.documents, lu)?.cle ?? '');
}
