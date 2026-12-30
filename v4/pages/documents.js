/**
 * Le gestionnaire de documents : un seul, pour les actes, les sources, la
 * médiathèque, les notes et les onglets d'une fiche. Seul le choix montré change.
 */
import { paginer } from '../../js/pages.js';
import { TYPES, etiquettes } from '../../js/documents.js';
import { badges, barrePages, liste, recherche, rond } from '../../js/ui/composants.js';
import { documentsDe, entete, esc, etat, gens, icone, notes, personne, tableau, trouve, versApp } from '../noyau.js';

const ACTES = ['naissance', 'mariage', 'deces', 'recensement', 'militaire'];
const enNote = n => ({ cle: `note:${n.id}`, titre: n.titre, type: 'note', annee: null, commune: '', personnes: [], dossier: n.parent_id ? `n${n.parent_id}` : 'notes' });
const lesNotes = () => notes.filter(n => Number(n.dossier) !== 1).map(enNote);
const lesFiches = () => etat.documents.map(d => ({ ...d, dossier: `t-${d.type}` }));

const VUES = {
  actes: { titre: 'Actes', sous: 'Naissances, mariages, décès, recensements et pièces militaires.', de: () => lesFiches().filter(d => ACTES.includes(d.type)) },
  sources: { titre: 'Sources et citations', sous: 'Tout ce que l’arbre cite, une ligne par source.', de: lesFiches },
  medias: { titre: 'Médiathèque', sous: 'Fichiers, liens et textes, rangés par dossier.', dossiers: true, de: () => [...lesFiches().filter(d => d.vues.length || d.liens.length), ...lesNotes()] },
  notes: { titre: 'Notes', sous: 'Textes et recherches.', dossiers: true, de: lesNotes },
};
const etats = new Map();            // la recherche et le dossier de chaque vue sont gardés
const neuf = () => ({ cherche: '', genre: '', qui: '', tri: 'titre', page: 1, grille: false, dossier: '' });

const dossiers = liste_ => {
  const presents = new Set(liste_.map(d => d.dossier));
  return [
    ...Object.entries(TYPES).filter(([t]) => presents.has(`t-${t}`)).map(([t, nom]) => [`t-${t}`, nom, 0]),
    ['notes', 'Notes de recherche', 0],
    ...notes.filter(n => Number(n.dossier) === 1).map(n => [`n${n.id}`, n.titre, n.parent_id ? 2 : 1]),
  ];
};

function ligneDe(d) {
  const lies = d.personnes.map(personne).filter(Boolean);
  return [`data-doc="${esc(d.cle)}" tabindex="0"`, [
    `<b>${esc(d.titre)}</b>`, d.type === 'note' ? 'Note' : TYPES[d.type], d.annee ?? '—', esc(d.commune || '—'),
    esc(lies.slice(0, 2).map(p => p.nom).join(', ') + (lies.length > 2 ? ` +${lies.length - 2}` : '') || '—'),
    d.type === 'note' ? '' : badges(etiquettes(d)),
  ]];
}
const vignette = d => `<button type="button" class="v-vignette" data-doc="${esc(d.cle)}">${icone(d.type === 'note' ? 'notes' : d.vues?.length ? 'image' : 'biblio')}<b>${esc(d.titre)}</b><small>${esc(d.type === 'note' ? 'Note' : TYPES[d.type])}</small></button>`;

/** `qui` : la fiche dont on regarde les documents ; `genre` : 'sources', 'medias' ou 'notes'. */
export function documents(zone, nom, qui = '') {
  const vue = VUES[nom], cle = `${nom} ${qui}`;
  const e = etats.get(cle) ?? etats.set(cle, neuf()).get(cle);
  const toutes = qui ? vue.de().filter(d => documentsDe(qui).some(x => x.cle === d.cle)) : vue.de();
  const retenues = () => toutes.filter(d => (!e.genre || d.type === e.genre) && (!e.qui || d.personnes.includes(e.qui))
    && (!e.dossier || d.dossier === e.dossier) && (!e.cherche || trouve([d.titre, d.commune, d.transcription, ...d.personnes.map(id => personne(id)?.nom)].join(' '), e.cherche)))
    .sort((a, b) => (e.tri === 'annee' ? (a.annee ?? 9999) - (b.annee ?? 9999) : a.titre.localeCompare(b.titre, 'fr')));
  const genres = [...new Set(toutes.map(d => d.type))].map(t => [t, TYPES[t] ?? 'Note']);
  const arbre = vue.dossiers && !qui;
  const filtres = `${recherche('Rechercher…', e.cherche)}${genres.length > 1 ? liste('genre', '', [['', 'Tous les types'], ...genres], e.genre, 'aria-label="Type"') : ''}${
    qui ? '' : liste('qui', '', [['', 'Toutes les personnes'], ...gens().filter(p => toutes.some(d => d.personnes.includes(p.id))).map(p => [p.id, p.nom])], e.qui, 'aria-label="Personne"')}${
    liste('tri', '', [['titre', 'Par titre'], ['annee', 'Par année']], e.tri, 'aria-label="Tri"')}${rond(e.grille ? 'menu' : 'accueil', e.grille ? 'Voir en liste' : 'Voir en vignettes', 'data-grille')}`;
  zone.innerHTML = `${qui ? '' : entete(vue.titre, vue.sous, versApp(nom === 'notes' ? 'Écrire une note' : 'Ajouter un document', nom === 'notes' ? '#notes' : '#biblio'))}
    <div class="v-explorateur ${arbre ? 'avec-dossiers' : ''}">${arbre ? '<nav class="dossiers" aria-label="Dossiers"></nav>' : ''}<section class="bloc"><div class="v-filtres">${filtres}</div><div class="v-resultats"></div></section></div>`;

  const peindre = () => {
    const tout = retenues(), page = paginer(tout, e.page);
    zone.querySelector('.v-resultats').innerHTML = `${e.grille && page.tranche.length ? `<div class="v-vignettes">${page.tranche.map(vignette).join('')}</div>`
      : tableau([['Intitulé'], ['Type', 'large'], ['Année'], ['Lieu', 'large'], ['Personnes', 'large'], ['Pièce', 'large']], page.tranche.map(ligneDe), 'Aucun document ici.')}
      ${barrePages(page)}<p class="compte">${tout.length} élément${tout.length > 1 ? 's' : ''}</p>`;
    const nav = zone.querySelector('.dossiers');
    if (nav) nav.innerHTML = [['', 'Tout', 0], ...dossiers(toutes)].filter(([id]) => nom !== 'notes' || !id.startsWith('t-'))
      .map(([id, titre, niveau]) => `<button type="button" data-dossier="${id}" aria-pressed="${e.dossier === id}" style="--niveau:${niveau}">${icone('dossier')}<span>${esc(titre)}</span></button>`).join('');
  };
  zone.querySelector('.v-explorateur').addEventListener('input', ev => {
    const champ = ev.target.name || 'cherche';
    e[champ] = ev.target.value;
    e.page = 1;
    peindre();
  });
  zone.querySelector('.v-explorateur').addEventListener('click', ev => {
    const b = ev.target.closest('[data-dossier],[data-page],[data-grille]');
    if (!b) return;
    if (b.dataset.dossier !== undefined) { e.dossier = b.dataset.dossier; e.page = 1; peindre(); }
    else if (b.dataset.page) { e.page = Number(b.dataset.page); peindre(); }
    else { e.grille = !e.grille; documents(zone, nom, qui); }
  });
  peindre();
}
