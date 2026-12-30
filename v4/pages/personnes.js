/** La liste des personnes et la fiche. */
import { chronologie, enVie, proches, rang } from '../../js/modele.js';
import { paginer } from '../../js/pages.js';
import { badge, barrePages, carte, liste, recherche } from '../../js/ui/composants.js';
import { adresseFiche, entete, esc, evenement, date, gens, lienPersonne, personne, portrait, tableau, trouve, versApp, etat } from '../noyau.js';
import { documents } from './documents.js';

const NIVEAUX = [['Non fiable', 'v0'], ['Douteux', 'v1'], ['Probable', 'v2'], ['Preuve directe', 'v3']];
const fiabilite = p => (p.niveau === null ? badge(p.citations ? 'Référencée' : 'À vérifier', p.citations ? '' : 'warn') : badge(...NIVEAUX[p.niveau]));
const vu = { cherche: '', tri: 'nom', page: 1 };

export function liste_(zone) {
  zone.innerHTML = `${entete('Personnes', `${etat.arbre.personnes.size} fiches`, versApp('Nouvelle personne', '#personnes/nouveau', ''))}
    <section class="bloc"><div class="v-filtres">${recherche('Nom, lieu, date…', vu.cherche)}${liste('tri', '', [['nom', 'Par nom'], ['naissance', 'Par naissance']], vu.tri, 'aria-label="Tri"')}</div><div class="v-resultats"></div></section>`;
  const peindre = () => {
    const tous = gens().filter(p => !vu.cherche || trouve([p.nom, p.nomNaissance, p.metier, p.naissance?.date, p.naissance?.lieu, p.deces?.date, p.deces?.lieu].join(' '), vu.cherche))
      .sort((a, b) => (vu.tri === 'naissance' ? (rang(a.naissance?.date) || 1e9) - (rang(b.naissance?.date) || 1e9) : `${a.patronyme} ${a.prenom}`.localeCompare(`${b.patronyme} ${b.prenom}`, 'fr')));
    const page = paginer(tous, vu.page);
    const lieu = e => `${esc(date(e?.date)) || '—'}<small>${esc(e?.lieu ?? '')}</small>`;
    zone.querySelector('.v-resultats').innerHTML = `${tableau([['Personne'], ['Naissance'], ['Décès', 'large'], ['Fiabilité', 'large']],
      page.tranche.map(p => [`data-lien="${adresseFiche(p.id)}"`, [lienPersonne(p, p.metier), lieu(p.naissance), lieu(p.deces), fiabilite(p)]]), 'Aucune personne trouvée.')}${barrePages(page)}`;
  };
  const bloc = zone.querySelector('.bloc');
  bloc.addEventListener('input', e => { vu[e.target.name || 'cherche'] = e.target.value; vu.page = 1; peindre(); });
  bloc.addEventListener('click', e => { const b = e.target.closest('[data-page]'); if (b) { vu.page = Number(b.dataset.page); peindre(); } });
  peindre();
}

const faits = l => `<dl class="faits">${l.filter(([, v]) => v).map(([n, v]) => `<dt>${n}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
const famille = p => proches(etat.arbre, p).filter(([, l]) => l.length)
  .map(([titre, l]) => `<h2>${titre}</h2><div class="v-liste">${l.map(q => lienPersonne(q)).join('')}</div>`).join('') || '<p class="vide">Aucun lien renseigné.</p>';
const frise = p => chronologie(etat.arbre, p).map(e => `<li><time>${esc(date(e.date))}</time><div><b>${esc(e.titre)}</b><small>${esc([e.qui && personne(e.qui)?.nom, e.lieu, e.age ? `${e.age} ans` : ''].filter(Boolean).join(' · '))}</small></div></li>`).join('');

const ONGLETS = [['', 'Vue d’ensemble'], ['famille', 'Famille'], ['chronologie', 'Chronologie'], ['sources', 'Sources'], ['medias', 'Médias']];

export function fiche(zone, id, onglet = '') {
  const p = personne(id);
  if (!p) { zone.innerHTML = '<p class="vide">Cette personne n’est pas dans l’arbre.</p>'; return; }
  const vie = p.deces ? 'Décédé(e)' : enVie(p) ? 'Vivant(e)' : '';
  zone.innerHTML = `<a class="retour" href="#/personnes">‹ Toutes les personnes</a>
    <div class="tete v-identite">${portrait(p, 'grand')}<div><h1>${esc(p.nom)}</h1><p>${esc([p.dates.filter(Boolean).join(' – '), p.metier, vie].filter(Boolean).join(' · '))} ${fiabilite(p)}</p></div>${versApp('Modifier la fiche', `#personnes/${encodeURIComponent(`fiche:${id}`)}`, '')}</div>
    <nav class="onglets">${ONGLETS.map(([o, nom]) => `<a href="${adresseFiche(id, o)}" ${o === onglet ? 'aria-current="page"' : ''}>${nom}</a>`).join('')}</nav><div class="corps"></div>`;
  const corps = zone.querySelector('.corps');
  if (onglet === 'sources' || onglet === 'medias') return documents(corps, onglet, id);
  const lignes = frise(p), chrono = carte(lignes ? `<ol class="v-frise">${lignes}</ol>` : '<p class="vide">Aucune date connue.</p>', { titre: 'Chronologie' });
  const liens = carte(`<div class="carte-corps">${famille(p)}</div>`, { titre: 'Famille' });
  corps.innerHTML = onglet === 'famille' ? liens : onglet === 'chronologie' ? chrono
    : `<div class="colonnes"><div>${carte(faits([['Naissance', evenement(p.naissance)], ['Décès', evenement(p.deces)], ['Cause', p.cause], ['Profession', p.metier], ['Nom de naissance', p.nomNaissance]]), { titre: 'Identité' })}${
      p.notes.length ? carte(`<div class="carte-corps">${p.notes.map(n => `<p class="texte">${esc(n)}</p>`).join('')}</div>`, { titre: 'Notes de la fiche' }) : ''}${chrono}</div><div>${liens}</div></div>`;
}
