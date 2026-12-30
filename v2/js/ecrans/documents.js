/** Documents : la liste tout de suite, les filtres dans une feuille, la lecture à côté. */
import { chercher, filtrer } from '../../../js/biblio.js';
import { TYPES } from '../../../js/documents.js';
import { rendre } from '../../../js/ui/texte-riche.js';
import { ctx, etat, personne } from '../donnees.js';
import { bouton, esc, estImage, fichier, groupe, icone, ouvrirFeuille, plier, rang, rangDocument, rond } from '../ui.js';

const PIECES = { '': 'Peu importe', scan: 'Avec scan', lien: 'Avec lien', texte: 'Avec transcription', rien: 'Sans pièce' };
const A = { scan: d => d.vues.length, lien: d => d.liens.length, texte: d => d.transcription, rien: d => !d.vues.length && !d.liens.length && !d.transcription };
const vu = { q: '', type: '', piece: '', personne: '', proches: false, ordre: 'type' };

function selection() {
  const autour = vu.proches ? { parents: true, conjoints: true, enfants: true, fratrie: true } : {};
  let l = vu.personne ? chercher(etat.documents, ctx, { personne: vu.personne }, autour).liste : etat.documents;
  l = filtrer(l, { q: vu.q, type: vu.type }, ctx.gens);
  if (vu.piece) l = l.filter(A[vu.piece]);
  return [...l].sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999) || a.titre.localeCompare(b.titre, 'fr'));
}

function listeHtml(l, choisi) {
  if (!l.length) return '<p class="vide">Aucun document ne correspond.</p>';
  const lignes = x => x.map(d => rangDocument(d, d.cle === choisi)).join('');
  if (vu.ordre === 'annee') {
    const siecles = Map.groupBy(l, d => (d.annee ? `${Math.floor(d.annee / 20) * 20} – ${Math.floor(d.annee / 20) * 20 + 19}` : 'Sans date'));
    return [...siecles].map(([t, x]) => groupe(t, x.length, lignes(x))).join('');
  }
  return Object.entries(TYPES).map(([cle, nom]) => [nom, l.filter(d => d.type === cle)]).filter(([, x]) => x.length)
    .map(([nom, x]) => groupe(nom, x.length, lignes(x))).join('');
}

const lien = u => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60))}</a>`;
export function detailDocument(d) {
  if (!d) return '<p class="vide">Choisissez un document.</p>';
  const gens = d.personnes.map(personne).filter(Boolean);
  const scan = d.vues.filter(estImage);
  const autres = d.vues.filter(v => !estImage(v));
  return `<div class="barre-detail">${rond('chevron-left', 'Retour à la liste', 'data-retour class="retour"').replace('class="btn"', 'class="btn retour"')}<h2>${esc(TYPES[d.type])}</h2>
      ${scan.length ? rond('zoom-in', 'Agrandir le scan', 'data-zoom') : ''}
      <a class="btn" data-variant="outline" data-size="sm" href="../#biblio/${encodeURIComponent(`doc:${d.cle}`)}">${icone('pencil')}Modifier</a></div>
    <article class="feuillet"><h1>${esc(d.titre)}</h1>
      ${scan.length ? scan.map(v => `<div class="scan" tabindex="0"><img src="${esc(fichier(v))}" alt="${esc(d.titre)}"></div>`).join('')
    : autres.length ? '' : `<div class="scan sans">${icone('scan')}<span>Aucun scan pour ce document.</span></div>`}
      ${autres.map(v => `<a class="btn" data-variant="outline" href="${esc(fichier(v))}" target="_blank" rel="noopener">${icone('file-text')}Ouvrir le PDF</a>`).join('')}
      <dl class="faits bloc">${[['Année', d.annee], ['Commune', d.commune], ['Dépôt', d.depot], ['Page', d.pages.join(', ')]].filter(x => x[1]).map(([n, v]) => `<dt>${n}</dt><dd>${esc(v)}</dd>`).join('')}
        ${d.liens.length ? `<dt>En ligne</dt><dd>${d.liens.map(lien).join('<br>')}</dd>` : ''}</dl>
      ${d.transcription ? `<section class="bloc"><h2>Transcription</h2><div class="prose">${rendre(d.transcription)}</div></section>` : ''}
      ${d.description ? `<section class="bloc"><h2>Commentaire</h2><div class="prose">${rendre(d.description)}</div></section>` : ''}
      ${gens.length ? `<section class="bloc"><h2>Personnes mentionnées · ${gens.length}</h2>${gens.map(p => rang({ titre: p.nom, avant: `<span class="vignette rond">${esc((p.prenom[0] ?? '') + (p.patronyme[0] ?? ''))}</span>`, attrs: `data-personne="${esc(p.id)}"` })).join('')}</section>` : ''}
    </article>`;
}

function filtres(redessiner) {
  const choix = (cle, valeurs) => Object.entries(valeurs).map(([v, t]) => bouton(esc(t), { variante: vu[cle] === v ? 'default' : 'outline', taille: 'sm', attrs: `data-f="${cle}" data-v="${v}" aria-pressed="${vu[cle] === v}"` })).join('');
  const contenu = () => `<header><h2>Filtres</h2>${bouton('Effacer', { variante: 'ghost', taille: 'sm', attrs: 'data-zero' })}${rond('x', 'Fermer', 'data-fermer')}</header><section>
    <fieldset><legend>Type</legend>${choix('type', { '': 'Tous', ...TYPES })}</fieldset>
    <fieldset><legend>Pièce</legend>${choix('piece', PIECES)}</fieldset>
    <fieldset><legend>Grouper par</legend>${choix('ordre', { type: 'Type', annee: 'Période' })}</fieldset>
    <fieldset><legend>Personne</legend><input class="input" type="search" placeholder="Nom…" value="${esc(personne(vu.personne)?.nom ?? '')}" aria-label="Personne" data-nom><div data-proposes style="flex-basis:100%"></div>
      ${vu.personne ? `<label class="label"><input type="checkbox" class="input" data-proches${vu.proches ? ' checked' : ''}> Ajouter parents, conjoints, enfants, fratrie</label>` : ''}</fieldset></section>`;
  delete document.getElementById('feuille').dataset.haut;
  ouvrirFeuille(contenu(), f => {
    const refaire = () => { f.innerHTML = contenu(); redessiner(); };
    f.onchange = e => { if (e.target.matches('[data-proches]')) { vu.proches = e.target.checked; redessiner(); } };
    f.oninput = e => {
      if (!e.target.matches('[data-nom]')) return;
      const mot = plier(e.target.value.trim());
      f.querySelector('[data-proposes]').innerHTML = mot.length < 2 ? '' : ctx.proposes.filter(p => plier(`${p.nom} ${p.autres}`).includes(mot)).slice(0, 6)
        .map(p => rang({ titre: p.nom, detail: p.detail, attrs: `data-qui="${esc(p.id)}"` })).join('');
    };
    f.addEventListener('click', e => {
      const b = e.target.closest('[data-f],[data-qui],[data-zero]');
      if (!b) return;
      if (b.dataset.f) vu[b.dataset.f] = b.dataset.v;
      else if (b.dataset.qui) vu.personne = b.dataset.qui;
      else Object.assign(vu, { type: '', piece: '', personne: '', proches: false });
      refaire();
    });
  });
}

export function ecranDocuments(zone, { quoi, aller }) {
  let choisi = quoi;
  zone.innerHTML = `<div class="deux${choisi ? ' ouvert' : ''}"><div class="colonne">
      <div class="tete"><h1>Documents<small data-n></small></h1></div>
      <div class="barre-outils"><input class="input" type="search" placeholder="Titre, nom, commune, année" aria-label="Rechercher un document" value="${esc(vu.q)}">
        ${bouton(`${icone('sliders-horizontal')}Filtres`, { attrs: 'data-filtres' })}</div>
      <div class="actifs"></div><div class="defile"></div></div><div class="detail"></div></div>`;
  const q = s => zone.querySelector(s);
  const actifs = () => [vu.personne && ['personne', `${personne(vu.personne).nom}${vu.proches ? ' et ses proches' : ''}`], vu.type && ['type', TYPES[vu.type]], vu.piece && ['piece', PIECES[vu.piece]]].filter(Boolean);
  const dessiner = () => {
    const l = selection();
    if (!choisi && matchMedia('(min-width:900px)').matches && window.apparence.da() !== 'b') choisi = l[0]?.cle ?? '';
    q('[data-n]').textContent = l.length === etat.documents.length ? l.length : `${l.length} sur ${etat.documents.length}`;
    q('.actifs').innerHTML = actifs().map(([cle, t]) => `<button type="button" class="badge" data-variant="secondary" data-oter="${cle}">${esc(t)} ${icone('x')}</button>`).join('');
    q('.actifs').hidden = !actifs().length;
    q('.defile').innerHTML = listeHtml(l, choisi);
  };
  const lire = () => { q('.detail').innerHTML = detailDocument(etat.documents.find(d => d.cle === choisi)); };
  zone.oninput = e => { if (e.target.type === 'search') { vu.q = e.target.value; dessiner(); } };
  zone.onclick = e => {
    const b = e.target.closest('[data-doc],[data-filtres],[data-oter],[data-retour],[data-zoom]');
    if (!b) return;
    if (b.dataset.doc) aller('documents', b.dataset.doc);
    else if (b.hasAttribute('data-filtres')) filtres(() => { dessiner(); });
    else if (b.dataset.oter) { vu[b.dataset.oter] = ''; if (b.dataset.oter === 'personne') vu.proches = false; dessiner(); }
    else if (b.hasAttribute('data-retour')) aller('documents');
    else zone.querySelectorAll('.scan').forEach(s => s.classList.toggle('grand'));
  };
  dessiner();
  lire();
  q('.rang[aria-current]')?.scrollIntoView({ block: 'nearest' });
}
