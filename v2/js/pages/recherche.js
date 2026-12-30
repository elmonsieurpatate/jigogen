/** Recherche : notes, pistes, tâches. */
import { acte, notes, pistes, plier, qui, taches } from '../donnees.js';
import { etat } from '../etat.js';
import { btn, esc, etiquette, filtre, formulaire, ic, ico, lignes, puce, rangee, segments, section, tableau, avis } from '../ui.js';

export const dossiers = ['Toutes', 'Lignée Kerlann', 'Guerre 1914-1918', 'Témoignages'];
const DOSSIER = { n1: 'Lignée Kerlann', n2: 'Témoignages', n3: 'Lignée Kerlann', n4: 'Témoignages' };
const dossierDe = n => n.dossier ?? DOSSIER[n.id] ?? '';

export function carnet(id) {
  const l = notes.filter(n => (!etat.vue || etat.vue === 'Toutes' || dossierDe(n) === etat.vue) && plier(`${n.titre} ${n.texte}`).includes(plier(etat.q)));
  const n = notes.find(x => x.id === id) ?? l[0];
  return `<div class="deux${id ? ' ouvert' : ''}"><div class="liste-laterale"><select class="saisie" data-action="dossier" aria-label="Dossier">${dossiers.map(d => `<option${d === etat.vue ? ' selected' : ''}>${d}</option>`).join('')}</select>
    <p>${btn(`${ic('plus')} Dossier`, 'data-action="nouveau-dossier"', 'nu')}${btn(`${ic('plus')} Note`, 'data-action="note"', 'nu')}</p>${filtre(etat.q, 'Chercher dans les notes')}
    ${lignes(l.map(x => rangee({ nom: x.titre, detail: `${x.date}${dossierDe(x) ? ` · ${dossierDe(x)}` : ''}`, href: `#notes/${x.id}`, classe: x.id === n?.id ? 'choisi' : '' })))}</div>
    <article class="editeur">${n ? `<h1 contenteditable data-note="${n.id}" data-champ="titre">${esc(n.titre)}</h1><div class="barre-texte">${[['bold', '<b>G</b>', 'Gras'], ['italic', '<i>I</i>', 'Italique'], ['insertUnorderedList', '•', 'Liste']].map(([c, t, nom]) => btn(t, `data-action="format" data-cmd="${c}" title="${nom}"`, 'nu icone')).join('')}${ico('lien', 'Lier une personne', `data-action="lier-note" data-id="${n.id}"`)}${ico('x', 'Supprimer la note', `data-action="supprimer-note" data-id="${n.id}"`)}</div>
      <div class="corps-note" contenteditable data-note="${n.id}" data-champ="html">${n.html ?? esc(n.texte)}</div>
      ${section('Liens', `<p>${n.qui.map(puce).join('')}${n.actes.map(a => `<a class="puce" href="#actes/${a}">&nbsp;${esc(acte(a).titre)}</a>`).join('')}</p>`)}
      ${section('Tâches', listeTaches(taches.filter(t => t.note === n.id)), btn(`${ic('plus')} Tâche`, `data-action="tache" data-note="${n.id}"`, 'nu'))}` : '<p class="vide">Aucune note.</p>'}</article></div>`;
}
export const listeTaches = l => lignes(l.map(t => `<div class="${t.faite ? 'faite' : ''}"><label class="coche"><input type="checkbox" data-action="cocher" data-id="${t.id}"${t.faite ? ' checked' : ''} aria-label="${esc(t.titre)}"></label><span class="texte"><b>${esc(t.titre)}</b><small>${[t.qui && qui(t.qui)?.complet, t.echeance && `pour le ${t.echeance}`].filter(Boolean).map(esc).join(' · ')}</small></span></div>`));
export function ajouterTache(rendre, note = '') {
  formulaire('Nouvelle tâche', [['titre', 'À faire'], ['echeance', 'Échéance']], 'Ajouter', v => { if (v.titre) taches.unshift({ id: `t${Date.now()}`, ...v, faite: false, note, qui: '' }); rendre(); });
}
export function ajouterNote(rendre, idPersonne = '') {
  formulaire('Nouvelle note', [['titre', 'Titre'], ['texte', 'Texte', 'textarea']], 'Créer', v => {
    const id = `n${Date.now()}`;
    notes.unshift({ id, titre: v.titre || 'Sans titre', texte: v.texte, date: 'à l’instant', qui: idPersonne ? [idPersonne] : [], actes: [], dossier: etat.vue === 'Toutes' ? '' : etat.vue });
    location.hash = `notes/${id}`;
    rendre();
  });
}
export const listePistes = () => `<div class="outils">${segments('vue', [['', 'Toutes'], ['En cours', 'En cours'], ['À ouvrir', 'À ouvrir'], ['Confirmée', 'Confirmées']], etat.vue)}${btn(`${ic('plus')} Piste`, 'data-action="piste"')}</div>
  ${tableau([['Hypothèse', p => `<b>${esc(p.titre)}</b>`, '40%'], ['Personne', p => esc(qui(p.qui)?.complet)], ['Prochaine étape', p => esc(p.suite)], ['Confiance', p => p.confiance, '100px'], ['État', p => etiquette(p.etat, p.etat === 'Confirmée' ? 'ok' : p.etat === 'En cours' ? 'alerte' : ''), '120px']],
    pistes.filter(p => !etat.vue || p.etat === etat.vue), p => `#personnes/${p.qui}`, p => `${esc(p.etat)} · ${esc(p.suite)}`)}`;
export function ajouterPiste(rendre) {
  formulaire('Nouvelle piste', [['titre', 'Hypothèse'], ['suite', 'Prochaine étape']], 'Ajouter', v => { pistes.unshift({ id: `p${Date.now()}`, ...v, qui: 'jean', etat: 'À ouvrir', confiance: 'Faible' }); avis('Piste ajoutée'); rendre(); });
}
export const listeDesTaches = () => `<div class="page"><h1>Tâches</h1><p class="sous">${taches.filter(t => !t.faite).length} à faire</p>${section('À faire', listeTaches(taches.filter(t => !t.faite)), btn(`${ic('plus')} Tâche`, 'data-action="tache"', 'nu'))}${section('Terminées', listeTaches(taches.filter(t => t.faite)))}</div>`;
