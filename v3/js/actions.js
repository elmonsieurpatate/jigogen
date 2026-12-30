/** Toutes les actions des pages : data-action="nom". `coque` fournit ce qui redessine. */
import { acte, journal, membres, notes, personnes, qui, sauvegardes, taches } from './donnees.js';
import { ARBRES, etat } from './etat.js';
import * as admin from './pages/admin.js';
import * as archives from './pages/archives.js';
import * as gestion from './pages/gestion.js';
import * as lieux from './pages/lieux.js';
import * as bibliotheque from './pages/bibliotheque.js';
import * as gens from './pages/personnes.js';
import * as recherche from './pages/recherche.js';
import { avis, confirmer, formulaire, info, menu, nuancier } from './ui.js';

export function creerActions(coque) {
const { rendre, route, situer, palette, dessinerNav, choisirMode } = coque;
const dialogueAvis = (t, champs, texte, message) => formulaire(t, champs, texte, () => avis(message));

/** Toutes les actions des pages : data-action="nom". */
return {
  menu: () => { document.body.classList.toggle('menu'); dessinerNav(); },
  replier: () => { etat.replie = !etat.replie; localStorage.setItem('replie', etat.replie ? '1' : ''); rendre(); },
  palette,
  themes: () => info('Thème', nuancier()),
  arbres: () => menu('Choisir un arbre', ARBRES.map(([id, n, d]) => [`${n} — ${d}`, () => { etat.arbre = id; rendre(); avis(`${n} (mêmes données dans la maquette)`); }, 'arbre'])),
  modes: () => menu('Mode d’affichage', etat.modes.map(([id, n]) => [n, () => { if (id === 'parente') location.hash = 'arbre/parente'; else { if (route()[1]) location.hash = 'arbre'; etat.mode = 'arbre'; choisirMode(id); } }, id === etat.mode ? 'qualite' : 'arbre'])),
  ajouter: () => (coque.AJOUT[route()[0]] ?? (() => menu('Ajouter', [['Une personne', () => gens.ajouter(rendre), 'personnes'], ['Un document', () => archives.deposer(rendre), 'actes'], ['Une note', () => recherche.ajouterNote(rendre), 'notes'], ['Une tâche', () => recherche.ajouterTache(rendre), 'taches']])))(),
  trier: () => { etat.tri = etat.tri === 'an' ? 'nom' : 'an'; rendre(); },
  refermer: () => { etat.apercu = ''; rendre(); },
  modifier: b => gens.modifier(qui(b.dataset.id), rendre),
  situer: b => situer(b.dataset.id),
  plus: b => gens.actionsFiche(qui(b.dataset.id), rendre, situer),
  proche: b => gens.ajouter(rendre, `Ajouter : ${b.dataset.lien.toLowerCase()}`),
  unions: () => gens.unionsDe(qui(route()[1])),
  note: () => recherche.ajouterNote(rendre, route()[0] === 'personnes' ? route()[1] : ''),
  'chercher-preuve': b => formulaire('Chercher une preuve', [['titre', 'Tâche', 'text', `Trouver : ${b.dataset.fait.toLowerCase()} de ${qui(b.dataset.id).prenom}`]], 'Créer la tâche', v => { taches.unshift({ id: `t${Date.now()}`, titre: v.titre, faite: false, note: '', qui: b.dataset.id, echeance: '' }); avis('Tâche créée'); }),
  deposer: () => archives.deposer(rendre),
  filtres: () => archives.filtrer(rendre),
  defiltrer: b => { etat[b.dataset.cle] = ''; if (b.dataset.cle === 'personne') etat.proches = false; rendre(); },
  zoom: b => b.parentElement.classList.toggle('grand'),
  'modifier-acte': b => formulaire('Modifier la pièce', archives.champsActe(acte(b.dataset.id)), 'Enregistrer', v => { Object.assign(acte(b.dataset.id), v); rendre(); }),
  transcrire: b => archives.transcrire(acte(b.dataset.id), rendre),
  'lien-externe': () => avis('Lien fictif : il ouvrirait le site des archives'),
  source: () => dialogueAvis('Nouvelle source', [['titre', 'Titre'], ['depot', 'Dépôt'], ['cote', 'Cote']], 'Ajouter', 'Source ajoutée (simulation)'),
  'nouveau-dossier': () => bibliotheque.nouveauDossier(),
  'actions-dossier': b => bibliotheque.actions('dossier', b.dataset.id),
  deplacer: b => bibliotheque.actions('element', b.dataset.id),
  plier: b => bibliotheque.plierDossier(b.dataset.id),
  choisir: b => bibliotheque.choisir(b.dataset.id),
  jeter: b => bibliotheque.jeter(b.dataset.id),
  'restaurer-fichier': b => bibliotheque.restaurer(b.dataset.id),
  'effacer-fichier': b => bibliotheque.effacer(b.dataset.id),
  'voir-fichier': b => bibliotheque.voir(b.dataset.id),
  'renommer-fichier': b => bibliotheque.renommer(b.dataset.id),
  parcourir: () => bibliotheque.parcourir(),
  'trier-medias': () => bibliotheque.trier(),
  creer: () => menu('Créer ou importer', [['Personne', () => gens.ajouter(rendre), 'personnes'], ['Document', () => archives.deposer(rendre), 'actes'], ['Note', () => recherche.ajouterNote(rendre), 'notes'], ['Tâche', () => recherche.ajouterTache(rendre), 'taches'], ['Importer des fichiers', () => { location.hash = 'medias'; setTimeout(bibliotheque.parcourir); }, 'importer']]),
  clarte: () => { window.theme.choisir(document.documentElement.dataset.theme === 'dark' ? 'clair' : 'sombre'); coque.theme(); },
  format: b => { document.execCommand(b.dataset.cmd); },
  'lier-note': b => formulaire('Lier une personne', [['qui', 'Personne', 'select', personnes.map(p => [p.id, p.complet])]], 'Lier', v => { const n = notes.find(x => x.id === b.dataset.id); if (!n.qui.includes(v.qui)) n.qui.push(v.qui); rendre(); }),
  'supprimer-note': b => confirmer('Supprimer la note ?', 'Elle disparaît de la maquette.', 'Supprimer', () => { notes.splice(notes.findIndex(n => n.id === b.dataset.id), 1); location.hash = 'notes'; rendre(); }),
  tache: b => recherche.ajouterTache(rendre, b.dataset.note),
  cocher: b => { const t = taches.find(x => x.id === b.dataset.id); t.faite = !t.faite; rendre(); },
  piste: () => recherche.ajouterPiste(rendre),
  lieu: b => lieux.viser(b.dataset.lieu),
  avis: () => avis('Enregistré'),
  copier: () => avis('Lien copié'),
  'lien-creer': () => formulaire('Créer un lien', [['mot', 'Mot de passe à donner avec le lien', 'password']], 'Créer', () => { etat.lien = true; rendre(); }),
  'lien-supprimer': () => confirmer('Supprimer le lien ?', 'Les proches n’y auront plus accès.', 'Supprimer', () => { etat.lien = false; rendre(); }),
  telecharger: () => avis('Téléchargement simulé'),
  ged: () => gestion.exporterGed(),
  importer: gestion.importer,
  rattacher: gestion.rattacher,
  sauver: () => { sauvegardes.unshift({ id: `b${Date.now()}`, date: 'À l’instant', motif: 'Manuelle', personnes: personnes.length }); rendre(); },
  restaurer: () => confirmer('Restaurer cette copie ?', 'L’arbre actuel est sauvegardé avant.', 'Restaurer', () => avis('Restauration simulée')),
  oublier: b => confirmer('Supprimer la sauvegarde ?', 'Définitif.', 'Supprimer', () => { sauvegardes.splice(sauvegardes.findIndex(s => s.id === b.dataset.id), 1); rendre(); }),
  compte: b => { membres.find(m => m.id === Number(b.dataset.id)).etat = b.dataset.etat; rendre(); avis(`Compte : ${b.dataset.etat.toLowerCase()}`); },
  'mdp-membre': () => confirmer('Nouveau mot de passe ?', 'Il sera affiché une seule fois.', 'Créer', () => avis('Mot de passe créé (simulation)')),
  effacer: b => admin.effacer(b.dataset.id, rendre),
  mot: () => dialogueAvis('Mot d’accès', [['mot', 'Nouveau mot']], 'Enregistrer', 'Mot d’accès changé'),
  visibilite: () => { etat.prive = !etat.prive; rendre(); },
  renommer: b => formulaire('Renommer la vue', [['nom', 'Nom', 'text', etat.modes[b.dataset.i][1]]], 'Enregistrer', v => { if (v.nom) etat.modes[b.dataset.i][1] = v.nom; rendre(); }),
  dot: () => { etat.dotCoupe = !etat.dotCoupe; rendre(); },
  cle: admin.nouveauSecret,
  'annuler-dot': b => confirmer('Annuler cette modification ?', 'L’arbre revient à son état d’avant.', 'Annuler la modification', () => { journal.find(j => j.id === b.dataset.id).annulee = true; rendre(); }),
  'titre-site': () => formulaire('Titre du site', [['titre', 'Titre', 'text', etat.titreSite ?? 'Jigo Tree']], 'Enregistrer', v => { etat.titreSite = v.titre; rendre(); }),
  logo: () => dialogueAvis('Logo', [['fichier', 'Image', 'file']], 'Envoyer', 'Logo changé (simulation)'),
  'restaurer-site': admin.restaurerSite,
  mdp: () => dialogueAvis('Mot de passe', [['ancien', 'Actuel', 'password'], ['nouveau', 'Nouveau', 'password']], 'Changer', 'Mot de passe changé (simulation)'),
  connexion: () => { etat.role = 'visiteur'; location.hash = 'connexion'; rendre(); },
  'supprimer-compte': () => dialogueAvis('Supprimer mon compte', [['mot', 'Mot de passe', 'password']], 'Supprimer définitivement', 'Suppression simulée'),
  inscription: () => dialogueAvis('Demander un compte', [['email', 'E-mail', 'email'], ['mot', 'Mot de passe (10 caractères)', 'password']], 'Envoyer', 'Demande envoyée : connexion après validation'),
};
}
