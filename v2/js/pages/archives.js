/** Archives : actes, sources, médias. */
import { TYPES, acte, actes, plier, qui, scan, source, sources, vie } from '../donnees.js';
import { etat } from '../etat.js';
import { barre, dansLeDossier, dossierDe, ranger } from './dossiers.js';
import { btn, esc, etiquette, filtre, formulaire, ic, ico, lignes, puce, rangee, section, tableau, titre, avis } from '../ui.js';

const pieces = a => (a.scan ? etiquette('Image', 'ok') : a.lien ? etiquette('Lien', 'alerte') : etiquette('Référence', 'danger'));
const dePersonne = a => !etat.personne || a.qui.includes(etat.personne) || (etat.proches && a.qui.some(id => [qui(etat.personne).pere, qui(etat.personne).mere].includes(id) || [qui(id).pere, qui(id).mere].includes(etat.personne)));
const choisis = () => actes.filter(a => (!etat.type || a.type === etat.type) && (!etat.piece || { image: a.scan, lien: a.lien, texte: a.texte, sans: !a.scan }[etat.piece]) && dePersonne(a)
  && plier(`${a.titre} ${a.lieu} ${a.an} ${source(a.source).cote}`).includes(plier(etat.q))).sort((x, y) => x.an - y.an);

export function liste() {
  const n = [etat.type, etat.piece, etat.personne].filter(Boolean).length;
  const actifs = [etat.type && ['type', TYPES[etat.type]], etat.piece && ['piece', { image: 'Avec image', lien: 'Avec lien', texte: 'Transcrit', sans: 'Sans image' }[etat.piece]], etat.personne && ['personne', qui(etat.personne).complet + (etat.proches ? ' et ses proches' : '')]].filter(Boolean);
  return `<div class="outils">${btn(`${ic('reglages')} Filtres${n ? ` (${n})` : ''}`, 'data-action="filtres"')}${actifs.map(([k, v]) => btn(`${esc(v)} ${ic('x')}`, `data-action="defiltrer" data-cle="${k}" title="Retirer ce filtre"`, 'nu')).join('')}${filtre(etat.q)}</div>
    ${tableau([['Titre', a => `<b>${esc(a.titre)}</b>`, '38%'], ['Année', a => a.an, '70px'], ['Type', a => TYPES[a.type]], ['Lieu', a => esc(a.lieu)], ['Cote', a => esc(source(a.source).cote)], ['Pièce', pieces, '110px']],
    choisis(), a => `#actes/${a.id}`, a => `${a.an} · ${esc(a.lieu)} · ${a.scan ? 'image' : a.lien ? 'lien' : 'référence seule'}`)}`;
}
export function filtrer(rendre) {
  const avec = (l, v) => [...l].sort((a, b) => Number(b[0] === v) - Number(a[0] === v));
  formulaire('Filtres', [['type', 'Type', 'select', avec([['', 'Tous'], ...Object.entries(TYPES)], etat.type ?? '')], ['piece', 'Ce qui est joint', 'select', avec([['', 'Peu importe'], ['image', 'Une image'], ['lien', 'Un lien'], ['texte', 'Une transcription'], ['sans', 'Pas d’image']], etat.piece ?? '')],
    ['personne', 'Personne', 'select', avec([['', 'Toutes'], ...[...new Set(actes.flatMap(a => a.qui))].map(id => [id, `${qui(id).complet} (${vie(qui(id))})`])], etat.personne ?? '')], ['proches', 'Étendre', 'select', avec([['', 'À elle seule'], ['oui', 'Aussi à ses parents et enfants']], etat.proches ? 'oui' : '')]],
  'Afficher', v => { Object.assign(etat, v, { proches: Boolean(v.proches) }); rendre(); });
}

export function lecture(id) {
  const a = acte(id), s = source(a.source), l = [...actes].sort((x, y) => x.an - y.an), i = l.indexOf(a);
  const voisin = (d, t, nom) => (l[i + d] ? `<a class="btn nu" aria-label="${nom}" href="#actes/${l[i + d].id}">${t}</a>` : '');
  return `<div class="page">${titre(a.titre, `${TYPES[a.type]} · ${esc(a.date)} · ${esc(a.lieu)}`)}
    <div class="actions">${etat.role === 'visiteur' ? '' : btn('Modifier', `data-action="modifier-acte" data-id="${id}"`)}${btn(`${ic('echange')} Télécharger`, 'data-action="telecharger"')}${voisin(-1, `${ic('g')}<span class="long">Précédent</span>`, 'Précédent')}${voisin(1, `<span class="long">Suivant</span>${ic('d')}`, 'Suivant')}</div>
    ${a.scan ? `<div class="visionneuse"><button type="button" data-action="zoom" title="Agrandir">${scan(a)}</button></div>` : `<div class="visionneuse"><p class="vide">Pas encore d’image.<br>${btn(`${ic('plus')} Déposer un fichier`, 'data-action="deposer"')}</p></div>`}
    <dl class="proprietes"><dt>Source</dt><dd><a class="puce" href="#sources/${s.id}">&nbsp;${esc(s.cote)}, ${esc(a.page)}</a></dd><dt>Personnes</dt><dd>${a.qui.map(puce).join('')}</dd><dt>En ligne</dt><dd>${a.lien ? btn(`${ic('ouvrir')} Consulter`, 'data-action="lien-externe"', 'nu') : '—'}</dd></dl>
    ${section('Transcription', a.texte ? `<p class="texte-acte">${esc(a.texte)}</p>` : '<p class="vide">Pas encore transcrit.</p>', btn('Écrire', `data-action="transcrire" data-id="${id}"`, 'nu'))}</div>`;
}
export const champsActe = a => [['titre', 'Titre', 'text', a?.titre], ['date', 'Date', 'text', a?.date], ['lieu', 'Lieu', 'text', a?.lieu]];
export function transcrire(a, rendre) {
  formulaire('Transcription', [['texte', 'Texte de l’acte', 'textarea', a.texte]], 'Enregistrer', v => { a.texte = v.texte; avis('Transcription enregistrée'); rendre(); });
}
export function deposer(rendre, media = false) {
  formulaire('Ajouter un document', [['fichier', 'Fichier (image, PDF)', 'file'], ['titre', 'Titre'], ['type', 'Type', 'select', Object.entries(TYPES)], ['an', 'Année', 'number'], ['source', 'Source', 'select', sources.map(s => [s.id, `${s.cote} · ${s.titre}`])]], 'Ajouter', v => {
    const id = `a${actes.length + 1}`;
    actes.push({ id, type: v.type, titre: v.titre || 'Sans titre', an: Number(v.an) || 1900, date: v.an, lieu: '', qui: [], source: v.source, page: '', scan: media || Boolean(v.fichier?.name), lien: false, texte: '' });
    if (media) ranger('medias', id, etat.dossier); else location.hash = `actes/${id}`;
    rendre();
  });
}
export function listeSources(id) {
  if (id) {
    const s = source(id);
    return `<div class="page">${titre(s.titre, `${esc(s.depot)} · ${esc(s.cote)}`)}${section('Pièces tirées de cette source', lignes(actes.filter(a => a.source === id).map(a => rangee({ nom: a.titre, detail: `${a.an} · ${a.page}`, href: `#actes/${a.id}`, apres: pieces(a) }))))}</div>`;
  }
  return `<div class="page">${titre('Sources', 'Les fonds et dépôts consultés')}${section('Toutes les sources', lignes(sources.map(s => rangee({ nom: s.titre, detail: `${s.depot} · ${s.cote}`, href: `#sources/${s.id}`, apres: etiquette(`${actes.filter(a => a.source === s.id).length} pièces`) }))), etat.role === 'visiteur' ? '' : btn(`${ic('plus')} Source`, 'data-action="source"', 'nu'))}</div>`;
}
export function medias() {
  const l = actes.filter(a => a.scan && dansLeDossier('medias', a.id) && plier(a.titre).includes(plier(etat.q)) && (!etat.vue || (etat.vue === 'photo') === (a.type === 'photo')));
  return `<div class="outils"><div class="segments">${[['', 'Tout'], ['photo', 'Photos'], ['actes', 'Images d’actes']].map(([k, n]) => `<button type="button" data-vue="${k}" aria-pressed="${etat.vue === k}">${n}</button>`).join('')}</div>${filtre(etat.q)}</div>${barre('medias')}
    <div class="vignettes">${l.map(a => `<figure><a href="#actes/${a.id}">${scan(a)}<b>${esc(a.titre)}</b></a><figcaption><small>${a.an}${dossierDe('medias', a.id) ? ` · ${esc(dossierDe('medias', a.id))}` : ''}</small>${ico('dossier', `Ranger « ${a.titre} » dans un dossier`, `data-action="deplacer" data-espace="medias" data-id="${a.id}"`)}</figcaption></figure>`).join('')}</div>${l.length ? '' : '<p class="vide">Ce dossier est vide. Le bouton « ⋯ » permet d’y ranger des éléments.</p>'}`;
}
