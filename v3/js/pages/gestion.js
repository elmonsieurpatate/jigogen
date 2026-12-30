/** Gestion de l'arbre : partage, import et export, sauvegardes, qualité. */
import { actes, gedcom, personnes, preuves, sauvegardes } from '../donnees.js';
import { etat, nomArbre } from '../etat.js';
import { btn, confirmer, esc, etiquette, formulaire, ic, lignes, rangee, section, titre, avis } from '../ui.js';

const reglage = (nom, detail, action) => rangee({ nom, detail, apres: action });
export const page = (t, sous, corps) => `<div class="page">${titre(t, sous)}${corps}</div>`;

export const partage = () => page('Partage', esc(nomArbre()), section('Lien en lecture seule', lignes([
  etat.lien ? reglage('…/?lien=k3Jf9QpA', 'Protégé par mot de passe', `${btn('Copier', 'data-action="copier"')}${btn('Supprimer', 'data-action="lien-supprimer"', 'nu danger')}`) : reglage('Aucun lien', 'Donnez à un proche un accès sans compte.', btn('Créer un lien', 'data-action="lien-creer"', 'plein')),
])) + section('Protection', lignes([reglage('Masquer les personnes vivantes', 'Initiales seulement, sans dates ni documents.', `<label class="coche"><input type="checkbox" checked data-action="avis" aria-label="Masquer les personnes vivantes"></label>`)])));

export const echange = () => page('Import et export', 'GEDCOM, le format de tous les logiciels de généalogie',
  section('Exporter', lignes([reglage('Archive .zip', 'L’arbre et ses photos', btn('Télécharger', 'data-action="telecharger"')), reglage('Fichier .ged', `${personnes.length} personnes`, btn('Télécharger', 'data-action="ged"'))]))
  + section('Importer', lignes([reglage('Remplacer mon arbre', 'Un .ged ou un .zip. Une sauvegarde est faite avant.', btn('Choisir un fichier', 'data-action="importer"')), reglage('Rattacher l’arbre d’un proche', 'Ajoute sa famille à la mienne, sans rien remplacer.', btn('Rattacher', 'data-action="rattacher"'))])));
export function importer() {
  formulaire('Importer un arbre', [['fichier', 'Fichier .ged ou .zip', 'file']], 'Vérifier', v => confirmer('Remplacer l’arbre ?', `${esc(v.fichier?.name || 'exemple.ged')} : 48 personnes, 17 familles. L’arbre actuel est sauvegardé avant.`, 'Remplacer', () => avis('Import simulé')));
}
export function rattacher() {
  formulaire('Rattacher un proche', [['fichier', 'Son fichier', 'file'], ['moi', 'La personne commune chez vous', 'select', personnes.map(p => [p.id, p.complet])]], 'Comparer', () => confirmer('Fusion proposée', '6 personnes reconnues, 11 nouvelles à ajouter. Rien n’est supprimé.', 'Ajouter les 11', () => avis('Fusion simulée')));
}
export function exporterGed() {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([gedcom()], { type: 'text/plain' })), download: 'famille-inventee.ged' });
  a.click();
  URL.revokeObjectURL(a.href);
}
export const copies = () => page('Sauvegardes', 'Des copies de l’arbre, à restaurer au besoin',
  section('Copies', lignes(sauvegardes.map(s => reglage(s.date, `${s.motif} · ${s.personnes} personnes`, `${btn('Restaurer', `data-action="restaurer" data-id="${s.id}"`)}${btn('Télécharger', 'data-action="telecharger"', 'nu')}${btn(ic('x'), `data-action="oublier" data-id="${s.id}" title="Supprimer"`, 'nu icone')}`))), btn(`${ic('plus')} Sauvegarder maintenant`, 'data-action="sauver"', 'nu')));

export function qualite() {
  const mesures = [['Faits sans preuve', 'À chercher aux archives', personnes.flatMap(preuves).filter(f => f.etat === 'manque').length, '#personnes'],
    ['Références sans image', 'Actes cités, image à trouver', actes.filter(a => !a.scan).length, '#actes'], ['Incohérences de dates', 'Aucune détectée', 0, '#personnes']];
  return page('Qualité des données', 'Ce qui reste à vérifier', section('Contrôles', lignes(mesures.map(([n, d, v, h]) => rangee({ nom: n, detail: d, href: h, apres: etiquette(String(v), v ? 'alerte' : 'ok') })))));
}
