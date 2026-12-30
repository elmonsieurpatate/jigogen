/** La vue d'ensemble et les écrans en liste. */
import { bilan } from '../../js/bilan.js';
import { incoherences } from '../../js/controles.js';
import { badge, carte, ligne, recherche } from '../../js/ui/composants.js';
import { APP, adresseFiche, date, entete, esc, etat, icone, personne, portrait, tableau, trouve, versApp } from '../noyau.js';

const aller = (titre, detail, href, avant = '') => ligne({ titre, detail, href, avant });
const chiffre = (nom, valeur, note) => `<div><small>${nom}</small><b>${valeur}</b><small>${note}</small></div>`;

export function accueil(zone) {
  const b = bilan(etat.arbre), haut = Math.max(1, ...b.periodes.map(([, n]) => n));
  zone.innerHTML = `${entete('Vue d’ensemble', 'Votre recherche généalogique')}
    <div class="bloc v-chiffres">${chiffre('Personnes', b.personnes, 'dans l’arbre')}${chiffre('Générations', b.generations, `de ${b.premiere ?? '?'} à ${b.derniere ?? '?'}`)}${
      chiffre('Citations', b.citations, `${etat.documents.length} documents`)}${chiffre('À vérifier', b.aVerifier, 'fiches')}</div>
    <div class="colonnes"><div>${carte(`<div class="histo" role="img" aria-label="Naissances par période de 20 ans">${b.periodes.map(([an, n]) => `<div title="${n} naissances"><i style="height:${(n / haut) * 100}%"></i><small>${an}</small></div>`).join('')}</div>`, { titre: 'Naissances par période' })}
      ${carte(b.recents.map(p => aller(p.nom, p.dates.filter(Boolean).join(' – '), adresseFiche(p.id), portrait(p))).join(''), { titre: 'Ajouts récents' })}</div>
    <div>${carte(b.aFaire.map(x => aller(x.titre, x.detail, adresseFiche(x.id))).join('') || '<p class="vide">Rien à signaler.</p>', { titre: 'À faire ensuite' })}</div></div>`;
}

export function unions(zone) {
  const nom = id => personne(id)?.nom;
  const toutes = [...etat.arbre.familles.values()].map(f => ({ f, noms: f.conjoints.map(nom).filter(Boolean) })).filter(x => x.noms.length > 1);
  zone.innerHTML = `${entete('Familles et unions', `${toutes.length} unions`)}<section class="bloc"><div class="v-filtres">${recherche('Nom, lieu…')}</div><div class="v-resultats"></div></section>`;
  const peindre = q => {
    zone.querySelector('.v-resultats').innerHTML = tableau([['Couple'], ['Mariage'], ['Lieu', 'large'], ['Enfants']], toutes
      .filter(x => !q || trouve(`${x.noms.join(' ')} ${x.f.mariage?.lieu ?? ''}`, q))
      .map(({ f, noms }) => [`data-lien="${adresseFiche(f.conjoints[0], 'famille')}"`,
        [`<b>${esc(noms.join(' et '))}</b>${f.divorce ? ' <small>séparés</small>' : ''}`, esc(date(f.mariage?.date)) || '—', esc(f.mariage?.lieu || '—'), f.enfants.length]]));
  };
  zone.querySelector('input').addEventListener('input', e => peindre(e.target.value));
  peindre('');
}

const controles = () => incoherences(etat.arbre).filter(a => a.ids.length);

export function taches(zone) {
  const l = bilan(etat.arbre).aFaire;
  zone.innerHTML = `${entete('Tâches', 'Proposées d’après l’arbre. Les tâches personnelles n’existent pas encore.')}
    <div class="groupe">${l.map(x => aller(x.titre, x.detail, adresseFiche(x.id))).join('') || '<p class="vide">Rien à faire.</p>'}</div>`;
}

export function qualite(zone) {
  const l = controles(), GENRE = { erreur: 'danger', alerte: 'warn', info: '' };
  zone.innerHTML = `${entete('Qualité des données', `${l.length} points à vérifier`)}<section class="bloc">${tableau([['Personne'], ['Constat'], ['Niveau', 'large']],
    l.map(a => [`data-lien="${adresseFiche(a.ids[0])}"`, [`<b>${esc(personne(a.ids[0]).nom)}</b>`, esc(a.texte), badge(a.niveau, GENRE[a.niveau])]]), 'Aucune incohérence trouvée.')}</section>`;
}

export function recherches(zone) {
  zone.innerHTML = `${entete('Dossiers de recherche', 'Pas encore disponible.')}<div class="vide"><p>En attendant, les pistes se rangent dans les dossiers de notes.</p><a class="bouton doux" href="#/notes">${icone('notes')}Ouvrir les notes</a></div>`;
}

/** Ce qui vit encore dans l'application : une liste de raccourcis, dite comme telle. */
const RACCOURCIS = {
  partage: ['Partage', [['Liens de partage', 'partage']]],
  echanges: ['Import / export', [['Importer un GEDCOM', 'importer'], ['Exporter', 'exporter'], ['Rattacher un proche', 'rattacher']]],
  sauvegardes: ['Sauvegardes', [['Versions enregistrées', 'sauvegardes']]],
  compte: ['Mon compte', [['Compte et mot de passe', 'compte'], ['Paramètres d’affichage', 'reglages']]],
  admin: ['Administration', [['Membres', 'membres'], ['Arbres', 'arbres'], ['Accès', 'acces'], ['Vues de l’arbre', 'vues'], ['Assistant Dot', 'dot']]],
};
export const raccourcis = nom => zone => {
  const [titre, l] = RACCOURCIS[nom];
  zone.innerHTML = `${entete(titre, 'Ces réglages s’ouvrent dans l’application actuelle.')}<div class="groupe">${l.map(([t, route]) => aller(t, '', `${APP}#${route}`)).join('')}</div>${versApp('Ouvrir l’application', '')}`;
};
