import { UI } from '../components/ui/index.js';
import { arbreFamilial } from './modele.js';
/**
 * Le menu : une seule liste. Ajouter une fonctionnalité, c'est ajouter une
 * ligne ici. `interne` : l'écran gère lui-même ce qui suit dans l'adresse
 * (#notes/12) ; `cache` : une adresse sans entrée dans le menu.
 */
import { ecranAccueil } from './ecrans/accueil.js';
import { ecranArbre } from './ecrans/arbre.js';
import { ecranBiblio } from './ecrans/biblio.js';
import { ecranCarte } from './ecrans/carte.js';
import { ecranConnexion } from './ecrans/entree.js';
import { ecranNotes } from './ecrans/notes.js';
import { ecranGedcom } from './ecrans/gedcom.js';
import { ecranPersonnes } from './ecrans/personnes.js';
import { ecranAcces } from './ecrans/admin-acces.js';
import { ecranArbres } from './ecrans/admin-arbres.js';
import { ecranMembres } from './ecrans/admin-membres.js';
import { ecranVues } from './ecrans/admin-vues.js';
import { ecranSauvegarde } from './ecrans/admin-sauvegarde.js';
import { ecranCompte } from './ecrans/compte.js';
import { ecranDot } from './ecrans/dot.js';
import { ecranPartage } from './ecrans/partager.js';
import { ecranQualite } from './ecrans/qualite.js';
import { ecranReglages } from './ecrans/reglages.js';
import { nombreDeGenerations } from './bilan.js';
import { centre, etat } from './donnees.js';
import { envoyer, lienPartage } from './serveur.js';
import { enteteMarque } from './marque.js';
import { bouton, carte, esc, icone } from './ui/composants.js';

const compte = () => Boolean(etat.compte);
const admin = () => Boolean(etat.compte?.admin);

const MENU = [
  ['Espace familial', [
    { id: 'ensemble', nom: 'Vue d’ensemble', ico: 'accueil', ecran: ecranAccueil },
    { id: 'arbre', nom: 'Arbre familial', ico: 'arbre', ecran: ecranArbre },
    { id: 'carte', nom: 'Carte des lieux', ico: 'carte', ecran: ecranCarte },
    { id: 'personnes', nom: 'Personnes', ico: 'personnes', ecran: ecranPersonnes },
    { id: 'biblio', nom: 'Bibliothèque', ico: 'biblio', ecran: ecranBiblio },
    { id: 'notes', nom: 'Notes', ico: 'notes', ecran: ecranNotes, interne: true, si: compte },
  ]],
  ['Gestion', [
    { nom: 'GEDCOM', ico: 'fichier', sous: [
      { id: 'sauvegardes', nom: 'Sauvegardes', ecran: ecranGedcom('sauvegardes'), si: compte },
      { id: 'exporter', nom: 'Exporter', ecran: ecranGedcom('exporter') },
      { id: 'rattacher', nom: 'Rattacher un proche', ecran: ecranGedcom('rattacher'), si: compte },
      { id: 'importer', nom: 'Importer', ecran: ecranGedcom('importer'), si: compte },
    ] },
    { id: 'qualite', nom: 'Qualité des données', ico: 'admin', ecran: ecranQualite, si: compte },
  ]],
  ['Mon espace', [
    { id: 'partage', nom: 'Partage', ico: 'partage', ecran: ecranPartage, si: compte },
    { id: 'compte', nom: 'Mon compte', ico: 'personnes', ecran: ecranCompte, si: compte },
    { id: 'reglages', nom: 'Paramètres', ico: 'reglages', ecran: ecranReglages },
    { id: 'connexion', nom: 'Connexion', ecran: ecranConnexion, cache: true, si: () => !compte() },
  ]],
  ['Administration', [
    { nom: 'Administration', ico: 'admin', si: admin, sous: [
      { id: 'membres', nom: 'Membres', ecran: ecranMembres, si: admin },
      { id: 'arbres', nom: 'Arbres', ecran: ecranArbres, si: admin },
      { id: 'acces', nom: 'Accès', ecran: ecranAcces, si: admin },
      { id: 'vues', nom: 'Vues de l’arbre', ecran: ecranVues, si: admin },
      { id: 'dot', nom: 'Assistant Dot', ecran: ecranDot, si: admin },
      { id: 'sauvegarde', nom: 'Sauvegarde complète', ecran: ecranSauvegarde, si: admin },
    ] },
  ]],
];

const visible = e => !e.si || e.si();
const entrees = () => MENU.flatMap(([, l]) => l).flatMap(e => e.sous ?? [e]);
/** L'écran d'une adresse ; inconnu ou interdit : les personnes. */
export const section = id => entrees().find(e => e.id === id && visible(e)) ?? entrees()[0];

/** En bas, comme en production : la famille, puis le compte. */
function bas() {
  const { compte: c, fichier } = etat, arbre = arbreFamilial(etat.arbre);
  const nom = arbre.personnes.get(centre())?.patronyme;
  const famille = carte(`<strong>${esc(nom ? `Famille ${nom}` : fichier || 'Mon arbre')}</strong><small>${arbre.personnes.size ? `${arbre.personnes.size} personnes · ${nombreDeGenerations(arbre)} générations` : 'Arbre vide'}</small>`);
  if (!c) return `<div class="menu-bas">${famille}${bouton('Connexion', { href: lienPartage ? './#connexion' : '#connexion' })}</div>`;
  return `<div class="menu-bas">${famille}<div class="menu-profil"><span class="avatar">${esc(c.email[0].toUpperCase())}</span><span><strong>${esc(c.email).replace('@', '<wbr>@')}</strong><small>${c.admin ? 'Administrateur' : 'Membre'}</small></span></div>${UI.button("type=\"button\" class=\"lien\" data-sortir", "Se déconnecter")}</div>`;
}

function entree(e, courant) {
  if (e.sous) {
    const ouvert = e.sous.some(s => s.id === courant);
    return `${UI.button(`type="button" class="lien-menu" data-sous aria-expanded="${ouvert}"`, `${icone(e.ico)}<span>${e.nom}</span>${icone('suite')}`)}<div class="sous-menu"${ouvert ? '' : ' hidden'}>${e.sous.filter(visible).map(s => entree(s, courant)).join('')}</div>`;
  }
  return `<a class="lien-menu" href="#${e.id}"${e.id === courant ? ' aria-current="page"' : ''}>${e.ico ? icone(e.ico) : ''}<span>${e.nom}</span></a>`;
}

export function dessinerMenu(zone, courant) {
  zone.innerHTML = enteteMarque(etat.marque)
    + MENU.map(([, l]) => l.filter(e => visible(e) && !e.cache).map(e => entree(e, courant)).join('')).filter(Boolean).map(l => `<hr>${l}`).join('')
    + bas();
}

/** Comme en production : replié au départ ; en tiroir sur petit écran. */
const petit = matchMedia('(max-width: 999px), (max-height: 500px)');
export function brancherMenu(zone, burger, voile) {
  const ouvrir = oui => {
    document.body.classList.toggle('menu-ouvert', oui);
    burger.setAttribute('aria-expanded', String(oui));
  };
  burger.addEventListener('click', () => {
    if (petit.matches) ouvrir(!document.body.classList.contains('menu-ouvert'));
    else burger.setAttribute('aria-expanded', String(document.body.classList.toggle('menu-deplie')));
  });
  petit.addEventListener('change', () => ouvrir(false));
  voile.addEventListener('click', () => ouvrir(false));
  addEventListener('keydown', e => { if (e.key === 'Escape') ouvrir(false); });
  addEventListener('hashchange', () => ouvrir(false));
  zone.addEventListener('click', async e => {
    const b = e.target.closest('a,[data-sous],[data-sortir]');
    if (!b) return;
    if (b.hasAttribute('data-sous')) {
      const ouvert = b.getAttribute('aria-expanded') !== 'true';
      b.setAttribute('aria-expanded', String(ouvert));
      b.nextElementSibling.hidden = !ouvert;
    } else if (b.hasAttribute('data-sortir')) {
      await envoyer('logout.php');
      location.hash = '';
      location.reload();
    } else ouvrir(false);
  });
}