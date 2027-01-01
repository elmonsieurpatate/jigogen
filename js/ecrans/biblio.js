/** Bibliothèque : chercher une personne ou un texte, filtrer, lire. */
import { CONTENUS, TYPES } from '../documents.js';
import { chercher, contexte, rattachement } from '../biblio.js';
import { etat } from '../donnees.js';
import { paginer } from '../pages.js';
import { barrePages, bouton, choix, esc, groupe, puces, recherche, vide } from '../components/ui/composants.js';
import { blocPersonne, panneau } from './biblio-filtres.js';
import { ligneDocument, vignetteDocument } from './documents.js';
import { propositions } from './propositions.js';

const VIERGE = { q: '', type: '', contenu: '', personne: '', nom: '', branche: '', commune: '', de: '', a: '', niveau: '' };
const PANNEAU = ['nom', 'branche', 'commune', 'de', 'a', 'niveau'];
const filtre = { ...VIERGE }, autour = {};
let ouvert = false, mode = 'liste', numero = 1;
try { mode = localStorage.getItem('documents-vue') === 'galerie' ? 'galerie' : 'liste'; } catch { /* sans mémoire */ }

export function ecranBiblio(zone) {
  zone.innerHTML = `${recherche('Personne, titre, commune…', filtre.q)}
    <div class="propositions"></div><div class="barre-biblio"></div><div class="reglage"></div><div class="resultats"></div>`;
  const q = s => zone.querySelector(s);
  const champ = q('input');
  let ctx = contexte(etat.arbre, etat.moi);
  if (!ctx.gens.has(filtre.personne)) filtre.personne = '';

  const proposer = () => { q('.propositions').innerHTML = propositions(ctx.proposes, champ.value, p => `data-personne="${esc(p.id)}"`); };
  const entete = () => {
    const actifs = PANNEAU.filter(k => filtre[k]).length;
    q('.barre-biblio').innerHTML = choix('data-mode', [['galerie', 'Galerie'], ['liste', 'Liste']], mode)
      + bouton(`Filtres${actifs ? ` (${actifs})` : ''}`, { genre: 'doux', attrs: `data-filtres aria-expanded="${ouvert}"` });
  };
  const reglage = () => {
    entete();
    q('.reglage').innerHTML = (filtre.personne ? blocPersonne(ctx.proposes.find(p => p.id === filtre.personne), autour) : '')
      + (ouvert ? panneau(filtre, etat.documents, ctx) : '');
  };
  const resultats = () => {
    const avec = sauf => chercher(etat.documents, ctx, { ...filtre, [sauf]: '' }, autour).liste;
    const rangee = (cle, noms, tout) => {
      const liste = avec(cle);
      const nombre = v => liste.filter(d => (cle === 'type' ? d.type === v : d.contenus.includes(v))).length;
      return puces(`data-${cle}`, [['', tout, liste.length], ...Object.entries(noms).map(([v, n]) => [v, n, nombre(v)]).filter(([v, , n]) => n || filtre[cle] === v)], filtre[cle]);
    };
    const { liste, proches } = chercher(etat.documents, ctx, filtre, autour);
    liste.sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999) || a.titre.localeCompare(b.titre, 'fr'));
    const dessin = mode === 'galerie' ? vignetteDocument : ligneDocument;
    const page = paginer(liste, numero);
    numero = page.page;
    q('.resultats').innerHTML = rangee('type', TYPES, 'Tout') + rangee('contenu', CONTENUS, 'Tout contenu')
      + `<p class="aide">${liste.length} document${liste.length > 1 ? 's' : ''} sur ${etat.documents.length}</p>`
      + (liste.length ? (corps => (mode === 'galerie' ? `<div class="galerie">${corps}</div>` : groupe('', corps)))(
        page.tranche.map(d => dessin(d, rattachement(d, ctx, filtre.personne, proches))).join('')) : vide('Aucun document.'))
      + barrePages(page);
  };
  const tout = () => { reglage(); resultats(); };

  zone.oninput = e => {
    numero = 1;
    if (e.target === champ) { filtre.q = champ.value; proposer(); resultats(); }
    else if (e.target.name) { filtre[e.target.name] = e.target.value; entete(); resultats(); }
  };
  zone.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if (d.page) { numero = Number(d.page); resultats(); q('.resultats').scrollIntoView(); return; }
    numero = 1;
    if (d.personne) {
      Object.assign(filtre, { personne: d.personne, q: '' });
      champ.value = '';
      champ.blur();
      proposer();
    } else if ('oublier' in d) filtre.personne = '';
    else if (d.autour) autour[d.autour] = d.autour === 'ascendants' ? (autour.ascendants ? 0 : 99) : !autour[d.autour];
    else if (d.mode) {
      mode = d.mode;
      try { localStorage.setItem('documents-vue', mode); } catch { /* sans mémoire */ }
    } else if ('filtres' in d) ouvert = !ouvert;
    else if ('effacer' in d) { Object.assign(filtre, VIERGE); champ.value = ''; proposer(); }
    else if ('type' in d) filtre.type = d.type;
    else if ('contenu' in d) filtre.contenu = d.contenu;
    else return;
    tout();
  };
  zone.rafraichir = () => { ctx = contexte(etat.arbre, etat.moi); tout(); };
  tout();
}
