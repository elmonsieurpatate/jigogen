/** Personnes, familles, et la fiche : page entière ou aperçu latéral. */
import { actesDe, couples, enfants, fratrie, notesDe, parents, personnes, plier, preuves, qui, scan, source, unions, vie } from '../donnees.js';
import { etat } from '../etat.js';
import { btn, confirmer, etiquette, filtre, formulaire, ic, ico, lignes, menu, pastille, puce, rangee, section, segments, tableau, titre, avis, esc } from '../ui.js';

const ETATS = { prouve: ['Prouvé', 'ok'], indice: ['À confirmer', 'alerte'], manque: ['Manquant', 'danger'] };
export const sourcage = p => {
  const f = preuves(p), ok = f.filter(x => x.etat === 'prouve').length;
  return etiquette(`${ok}/${f.length} prouvés`, ok === f.length ? 'ok' : ok ? 'alerte' : 'danger');
};
const tri = { nom: (a, b) => `${a.nom} ${a.prenom}`.localeCompare(`${b.nom} ${b.prenom}`), an: (a, b) => a.n - b.n };
const vivant = p => !p.d && p.n > 1930;

export function liste() {
  const l = personnes.filter(p => plier(`${p.complet} ${p.nl} ${p.metier}`).includes(plier(etat.q)))
    .filter(p => ({ '': true, vivants: vivant(p), completer: preuves(p).some(f => f.etat !== 'prouve') })[etat.vue]).sort(tri[etat.tri ?? 'nom']);
  return `<div class="outils">${segments('vue', [['', 'Toutes'], ['completer', 'À compléter'], ['vivants', 'Vivantes']], etat.vue)}${btn(`${ic('reglages')}<span class="long">Trier : </span>${etat.tri === 'an' ? 'naissance' : 'nom'}`, 'data-action="trier"', 'nu')}${filtre(etat.q)}</div>
    ${tableau([['Nom', p => `<b>${esc(p.complet)}</b>`, '30%'], ['Naissance', p => `${p.n} · ${esc(p.nl)}`], ['Décès', p => (p.d ? `${p.d} · ${esc(p.dl)}` : '—')], ['Métier', p => esc(p.metier)], ['Sources', sourcage, '130px']],
    l, p => `#personnes/${p.id}`, p => `${vie(p)} · ${esc(p.nl)}`, etat.apercu)}`;
}

const champsPersonne = p => [['prenom', 'Prénom', 'text', p?.prenom], ['nom', 'Nom', 'text', p?.nom], ['n', 'Année de naissance', 'number', p?.n || ''], ['nl', 'Lieu de naissance', 'text', p?.nl], ['metier', 'Profession', 'text', p?.metier]];
export function ajouter(rendre, lien = 'Nouvelle personne') {
  formulaire(lien, [...champsPersonne(), ['sexe', 'Sexe', 'select', [['F', 'Femme'], ['M', 'Homme']]]], 'Ajouter', v => {
    const id = `x${personnes.length}`;
    personnes.push({ id, ...v, n: Number(v.n) || 0, d: 0, dl: '', pere: '', mere: '', complet: `${v.prenom} ${v.nom}`.trim() });
    location.hash = `personnes/${id}`;
    avis('Ajoutée dans la maquette');
    rendre();
  });
}
export function modifier(p, rendre) {
  formulaire(`Modifier ${p.prenom}`, champsPersonne(p), 'Enregistrer', v => {
    Object.assign(p, v, { n: Number(v.n) || 0, complet: `${v.prenom} ${v.nom}`.trim() });
    avis('Fiche enregistrée');
    rendre();
  });
}

const groupe = (nom, l) => `<dt>${nom}</dt><dd>${l.map(x => puce(x.id)).join('') || '—'}</dd>`;
const proprietes = p => `<dl class="proprietes"><dt>Naissance</dt><dd>${p.n || '?'}, ${esc(p.nl)}</dd><dt>Décès</dt><dd>${p.d ? `${p.d}, ${esc(p.dl)}` : vivant(p) ? 'Personne vivante' : '—'}</dd><dt>Profession</dt><dd>${esc(p.metier)}</dd>
  ${groupe('Parents', parents(p))}${groupe('Conjoint', couples(p).map(c => c.avec))}${groupe('Enfants', enfants(p))}<dt>Sources</dt><dd>${sourcage(p)}</dd></dl>`;

const frise = p => `<ol class="chrono">${preuves(p).map(f => `<li><time>${f.an}</time><span><b>${esc(f.nom)}</b><small>${esc(f.lieu)}${f.actes[0] ? ` · ${esc(source(f.actes[0].source).cote)}, ${esc(f.actes[0].page)}` : ''}</small></span>${
  f.actes[0] ? `<a class="btn nu" href="#actes/${f.actes[0].id}">${etiquette(...ETATS[f.etat])}</a>` : btn(etiquette(...ETATS[f.etat]), `data-action="chercher-preuve" data-id="${p.id}" data-fait="${esc(f.nom)}"`, 'nu')}</li>`).join('')}</ol>`;

const ONGLETS = {
  vie: p => section('Chronologie', frise(p)),
  famille: p => [['Parents', parents(p)], ['Conjoint', couples(p).map(c => c.avec)], ['Enfants', enfants(p)], ['Frères et sœurs', fratrie(p)]].map(([n, l]) => section(n, lignes(l.map(x => rangee({ avant: pastille(x), nom: x.complet, detail: vie(x), href: `#personnes/${x.id}` }))))).join('')
    + `<div class="actions">${['Parent', 'Conjoint', 'Enfant', 'Frère ou sœur'].map(n => btn(`${ic('plus')} ${n}`, `data-action="proche" data-lien="${n}"`)).join('')}${btn(`${ic('chaine')} Gérer les unions`, 'data-action="unions"')}</div>`,
  actes: p => section('Actes et sources', lignes(actesDe(p.id).map(a => rangee({ nom: a.titre, detail: `${source(a.source).cote}, ${a.page}`, href: `#actes/${a.id}`, apres: etiquette(a.scan ? 'Image' : 'Référence', a.scan ? 'ok' : 'alerte') }))), btn(`${ic('plus')} Joindre`, 'data-action="deposer"', 'nu')),
  medias: p => { const l = actesDe(p.id).filter(a => a.scan); return section('Médias', l.length ? `<div class="vignettes">${l.map(a => `<a href="#actes/${a.id}">${scan(a)}<b>${esc(a.titre)}</b></a>`).join('')}</div>` : '<p class="vide">Aucun média.</p>', btn(`${ic('plus')} Ajouter`, 'data-action="deposer"', 'nu')); },
  notes: p => section('Notes de recherche', lignes(notesDe(p.id).map(n => rangee({ nom: n.titre, detail: n.date, href: `#notes/${n.id}` }))), btn(`${ic('plus')} Note`, 'data-action="note"', 'nu')),
};
const NOMS = [['vie', 'Vie'], ['famille', 'Famille'], ['actes', 'Sources'], ['medias', 'Médias'], ['notes', 'Notes']];

export function fiche(id) {
  const p = qui(id);
  const o = ONGLETS[etat.vue] ? etat.vue : 'vie';
  return `<div class="page">${titre(p.complet, `${vie(p)} · ${esc(p.metier)}`)}
    <div class="actions">${etat.role === 'visiteur' ? '' : btn('Modifier', `data-action="modifier" data-id="${id}"`)}${btn(`${ic('arbre')} Voir dans l’arbre`, `data-action="situer" data-id="${id}"`)}${ico('points', 'Autres actions', `data-action="plus" data-id="${id}"`)}</div>
    ${proprietes(p)}<div class="onglets-page">${NOMS.map(([k, n]) => `<button type="button" data-vue="${k}" aria-pressed="${k === o}">${n}</button>`).join('')}</div>${ONGLETS[o](p)}</div>`;
}
/** L'aperçu à droite du tableau, sur grand écran. */
export function apercu(id) {
  const p = qui(id);
  return `<div class="volet"><div class="volet-tete">${btn(`${ic('ouvrir')} Ouvrir la fiche`, `data-va="#personnes/${id}"`, 'nu')}${ico('x', 'Fermer l’aperçu', 'data-action="refermer"')}</div>
    <h1>${esc(p.complet)}</h1><p class="sous">${vie(p)}</p>${proprietes(p)}${section('Chronologie', frise(p))}</div>`;
}
export function actionsFiche(p, rendre, situer) {
  menu(p.complet, [
    ['Partir de cette personne dans l’arbre', () => situer(p.id), 'arbre'],
    ['Marquer vivante ou décédée', () => formulaire('Protection', [['etat', 'Statut', 'select', [['auto', 'Automatique (selon les dates)'], ['vivant', 'Vivante : masquée aux visiteurs'], ['mort', 'Décédée : visible']]]], 'Enregistrer', () => avis('Statut enregistré')), 'droits'],
    ['Gérer les unions et les liens', () => unionsDe(p), 'chaine'],
    ['Supprimer la personne', () => confirmer('Supprimer cette personne ?', `${esc(p.complet)} sera retirée de l’arbre. Une sauvegarde est faite avant.`, 'Supprimer', () => { personnes.splice(personnes.indexOf(p), 1); location.hash = 'personnes'; avis('Supprimée de la maquette'); rendre(); }), 'x'],
  ]);
}
export function unionsDe(p) {
  formulaire(`Unions de ${p.prenom}`, [['avec', 'Conjoint', 'select', [...couples(p).map(c => [c.avec.id, `${c.avec.complet} (${c.an})`]), ['', 'Nouvelle union…']]], ['an', 'Année du mariage', 'number', couples(p)[0]?.an ?? ''], ['lieu', 'Lieu', 'text', couples(p)[0]?.lieu ?? ''], ['etat', 'Situation', 'select', [['', 'Mariés'], ['union', 'Union libre'], ['divorce', 'Divorcés ou séparés']]]], 'Enregistrer', () => avis('Union enregistrée'));
}

export function familles() {
  const l = unions.map(([a, b, an, lieu], i) => ({ id: `f${i}`, a: qui(a), b: qui(b), an, lieu })).filter(f => f.a && f.b);
  return `<div class="page">${titre('Familles', `${l.length} unions, avec leurs enfants`)}${l.map(f => section(`${esc(f.a.complet)} et ${esc(f.b.complet)} <em>${f.an}, ${esc(f.lieu)}</em>`,
    lignes(enfants(f.a).filter(x => x.mere === f.b.id).map(x => rangee({ avant: pastille(x), nom: x.complet, detail: vie(x), href: `#personnes/${x.id}` }))))).join('')}</div>`;
}
