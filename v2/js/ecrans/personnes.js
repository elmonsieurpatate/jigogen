/** Personnes : la liste, et la fiche (essentiel, vie, famille, documents). */
import { dateEnClair, proches } from '../../../js/modele.js';
import { documentsDe, etat, personne } from '../donnees.js';
import { annees, esc, fichier, groupe, icone, initiales, plier, rang, rangDocument, rond } from '../ui.js';

const vu = { q: '' };
const vignette = p => `<span class="vignette rond">${p.photo ? `<img src="${esc(fichier(p.photo))}" alt="" loading="lazy">` : esc(initiales(p))}</span>`;
const rangPersonne = (p, detail, actif = false) => rang({ titre: p.nom, detail: detail ?? [annees(p), p.naissance?.lieu?.split(',')[0]].filter(Boolean).join(' · '), avant: vignette(p), attrs: `data-personne="${esc(p.id)}"`, actif });

function listeHtml(choisi) {
  const mot = plier(vu.q.trim());
  const l = [...etat.arbre.personnes.values()].filter(p => !mot || plier(`${p.nom} ${p.variantes} ${p.naissance?.lieu ?? ''} ${p.dates.join(' ')}`).includes(mot))
    .sort((a, b) => a.patronyme.localeCompare(b.patronyme, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'));
  if (!l.length) return '<p class="vide">Personne ne correspond.</p>';
  return [...Map.groupBy(l, p => (p.patronyme[0] ?? '?').toUpperCase())].map(([t, x]) => groupe(t, x.length, x.map(p => rangPersonne(p, undefined, p.id === choisi)).join(''))).join('');
}

/** Ce que l'arbre dit de la vie de quelqu'un, dans l'ordre. */
function vie(p) {
  const an = e => /\d{4}/.exec(e?.date ?? '')?.[0] ?? '';
  const detail = e => [e?.date && dateEnClair(e.date), e?.lieu].filter(Boolean).join(' · ');
  const faits = [p.naissance && [an(p.naissance), 'Naissance', detail(p.naissance)]];
  for (const ref of p.enCouple) {
    const f = etat.arbre.familles.get(ref);
    if (!f) continue;
    const autre = personne(f.conjoints.find(c => c !== p.id));
    if (f.mariage) faits.push([an(f.mariage), `Mariage${autre ? ` avec ${autre.nom}` : ''}`, detail(f.mariage)]);
    for (const e of f.enfants.map(personne).filter(Boolean)) faits.push([an(e.naissance), `Naissance de ${e.prenom || e.nom}`, detail(e.naissance)]);
  }
  for (const x of documentsDe(p.id).filter(y => ['recensement', 'militaire'].includes(y.type))) faits.push([String(x.annee ?? ''), x.type === 'militaire' ? 'Service militaire' : 'Recensé', x.commune]);
  const l = faits.filter(Boolean).sort((a, b) => (a[0] || '9999').localeCompare(b[0] || '9999'));
  if (p.deces) l.push([an(p.deces), 'Décès', detail(p.deces)]);
  return l.length ? `<ol class="frise">${l.map(([a, t, d]) => `<li><time>${a}</time><span class="point"></span><div>${esc(t)}${d ? `<small>${esc(d)}</small>` : ''}</div></li>`).join('')}</ol>` : '<p class="discret">Aucun événement daté.</p>';
}

function fiche(p) {
  if (!p) return '<p class="vide">Choisissez une personne.</p>';
  const famille = proches(etat.arbre, p).filter(([, l]) => l.length);
  const docs = documentsDe(p.id).sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999));
  const bloc = (titre, corps) => `<section class="bloc"><h2>${titre}</h2>${corps}</section>`;
  return `<div class="barre-detail">${rond('chevron-left', 'Retour à la liste', 'data-retour').replace('class="btn"', 'class="btn retour"')}<h2>Fiche</h2>
      <a class="btn" data-variant="ghost" data-size="sm" href="../#arbre" title="Ouvrir l’arbre">${icone('network')}Arbre</a>
      <a class="btn" data-variant="outline" data-size="sm" href="../#personnes/${encodeURIComponent(`fiche:${p.id}`)}">${icone('pencil')}Modifier</a></div>
    <article class="feuillet"><header class="identite">${vignette(p)}<div><h1>${esc(p.nom)}</h1><p class="discret">${esc([annees(p), p.nomNaissance ? `né(e) ${p.nomNaissance}` : ''].filter(Boolean).join(' · '))}</p></div></header>
      <dl class="faits bloc">${[['Naissance', p.naissance], ['Décès', p.deces]].filter(x => x[1]).map(([n, e]) => `<dt>${n}</dt><dd>${esc([e.date && dateEnClair(e.date), e.lieu].filter(Boolean).join(', ') || 'Date inconnue')}</dd>`).join('')}
        <dt>Sources</dt><dd>${p.citations ? `${p.citations} citation(s)` : 'aucune : fiche à vérifier'}</dd></dl>
      ${bloc('Vie', vie(p))}
      ${famille.length ? bloc('Famille', `<div class="proches">${famille.map(([lien, l]) => l.map(q => rangPersonne(q, [lien, annees(q)].filter(Boolean).join(' · '))).join('')).join('')}</div>`) : ''}
      ${bloc(`Documents · ${docs.length}`, docs.map(d => rangDocument(d)).join('') || '<p class="discret">Aucun document rattaché.</p>')}
    </article>`;
}

export function ecranPersonnes(zone, { quoi, aller }) {
  const choisi = quoi || (matchMedia('(min-width:900px)').matches && window.apparence.da() !== 'b' ? (etat.arbre.personnes.has(etat.moi) ? etat.moi : '') : '');
  zone.innerHTML = `<div class="deux${quoi ? ' ouvert' : ''}"><div class="colonne">
      <div class="tete"><h1>Personnes<small>${etat.arbre.personnes.size}</small></h1></div>
      <div class="barre-outils"><input class="input" type="search" placeholder="Nom, lieu, année" aria-label="Rechercher une personne" value="${esc(vu.q)}"></div>
      <div class="defile">${listeHtml(choisi)}</div></div><div class="detail">${fiche(personne(choisi))}</div></div>`;
  zone.oninput = e => { if (e.target.type === 'search') { vu.q = e.target.value; zone.querySelector('.defile').innerHTML = listeHtml(choisi); } };
  zone.onclick = e => {
    const b = e.target.closest('[data-personne],[data-doc],[data-retour]');
    if (!b) return;
    if (b.dataset.personne) aller('personnes', b.dataset.personne);
    else if (b.dataset.doc) aller('documents', b.dataset.doc);
    else aller('personnes');
  };
  zone.querySelector('.rang[aria-current]')?.scrollIntoView({ block: 'center' });
}
