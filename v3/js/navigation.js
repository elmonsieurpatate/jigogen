/** La navigation et la barre du haut : un seul emplacement par fonction. */
import { acte, notes, qui, sources } from './donnees.js';
import { etat, nomArbre } from './etat.js';
import * as admin from './pages/admin.js';
import { btn, esc, ic, ico, pastille } from './ui.js';

export const NAV_ADMIN = [['admin/utilisateurs', 'Utilisateurs'], ['admin/inscriptions', 'Inscriptions'], ['admin/permissions', 'Permissions'], ['admin/arbres', 'Arbres'], ['admin/vues', 'Vues'], ['admin/assistant', 'Assistant Dot'], ['admin/configuration', 'Configuration'], ['admin/restauration', 'Restauration']];
/** [adresse, nom, icône, teinte] */
export const NAV = [
  ['', [['accueil', 'Accueil', 'accueil'], ['arbre', 'Arbre familial', 'arbre', 'bleu']]],
  ['Généalogie', [['personnes', 'Personnes', 'personnes', 'bleu'], ['familles', 'Familles & unions', 'familles', 'bleu'], ['arbre/parente', 'Parentés', 'chaine'], ['lieux', 'Lieux et carte', 'lieu']]],
  ['Archives', [['actes', 'Actes', 'actes', 'violet'], ['sources', 'Sources', 'sources', 'violet'], ['medias', 'Médiathèque', 'medias', 'violet']]],
  ['Recherches', [['pistes', 'Dossiers & pistes', 'pistes', 'orange'], ['taches', 'Tâches', 'taches', 'orange'], ['notes', 'Notes', 'notes', 'orange']], 'membre'],
  ['Gestion', [['qualite', 'Qualité des données', 'qualite', 'vert'], ['partage', 'Partage', 'partage'], ['echange', 'Import / export', 'echange'], ['sauvegardes', 'Sauvegardes', 'sauvegarde']], 'membre'],
];
const PIED = ['admin', 'Administration', 'reglages'];

export const permis = role => !role || etat.role === 'admin' || (role === 'membre' && etat.role === 'membre');
export const route = () => (location.hash.slice(1) || 'accueil').split('/');
export function trouver() {
  const [a, b] = route(), entrees = NAV.flatMap(([g, l, role]) => l.map(([h, n, k]) => ({ h, n, k, g, role })));
  if (a === 'admin') return { h: 'admin', n: 'Administration', g: '', role: 'admin' };
  return entrees.find(e => e.h === `${a}/${b}`) ?? entrees.find(e => e.h === a) ?? { h: a, n: { compte: 'Compte et préférences', plan: 'Plan de la maquette', connexion: 'Connexion' }[a] ?? 'Accueil', g: '' };
}

const lien = ([h, n, k, teinte], ici) => `<a class="lien" href="#${h}"${teinte ? ` data-teinte="${teinte}"` : ''}${h === ici ? ' aria-current="page"' : ''} title="${n}">${ic(k)}<span>${n}</span>${h === 'admin' && admin.attente() ? `<em>${admin.attente()}</em>` : ''}</a>`;

export function dessinerNav(nav, onglets) {
  const ici = trouver().h;
  const defile = nav.querySelector('.nav-corps')?.scrollTop ?? 0;
  const visiteur = etat.role === 'visiteur';
  nav.innerHTML = `<div class="nav-tete"><a class="logo" href="#accueil"><i>${ic('arbre')}</i><span>jigo<b>Tree</b></span></a>
      <button type="button" class="lien arbre-choix" data-action="arbres" title="Changer d’arbre"><i class="marque">${esc(nomArbre().split(' ').pop()[0])}</i><span>${esc(nomArbre())}</span>${ic('choix')}</button></div>
    <div class="nav-corps">${NAV.filter(g => permis(g[2])).map(([g, l]) => `${g ? `<span class="nav-groupe">${g}</span>` : ''}${l.map(e => lien(e, ici)).join('')}`).join('')}</div>
    <div class="nav-pied">${permis('admin') ? lien(PIED, ici) : ''}<a class="lien compte-lien" href="#compte"${ici === 'compte' ? ' aria-current="page"' : ''}>${pastille({ prenom: 'Alain', nom: 'Kerlann' })}<span><b>${visiteur ? 'Visiteur' : 'Alain Kerlann'}</b><small>${visiteur ? 'Se connecter' : 'Mon compte'}</small></span></a></div>`;
  nav.querySelector('.nav-corps').scrollTop = defile;
  nav.querySelector('.nav-corps [aria-current]')?.scrollIntoView({ block: 'nearest' });
  const quatre = [['accueil', 'Accueil', 'accueil'], ['arbre', 'Arbre', 'arbre'], ['personnes', 'Personnes', 'personnes'], ['actes', 'Archives', 'actes']];
  const menu = document.body.classList.contains('menu');
  onglets.innerHTML = quatre.map(([h, n, k]) => `<a href="#${h}"${!menu && route()[0] === h && ici !== 'arbre/parente' ? ' aria-current="page"' : ''}>${ic(k)}${n}</a>`).join('')
    + `<button type="button" data-action="menu" aria-expanded="${menu}"${menu || !quatre.some(q => q[0] === route()[0]) ? ' aria-current="page"' : ''}>${ic(menu ? 'x' : 'menu')}Menu</button>`;
}

export function dessinerBarre(barre) {
  const e = trouver(), [a, b] = route();
  const detail = b && (a === 'personnes' ? qui(b)?.complet : a === 'actes' ? acte(b)?.titre : a === 'sources' ? sources.find(s => s.id === b)?.cote : a === 'notes' ? notes.find(n => n.id === b)?.titre : '');
  const chevron = ic('d');
  barre.innerHTML = `${ico('volet', 'Réduire ou agrandir le menu', 'data-action="replier" id="replier"')}<div class="fil">${detail ? `<a class="btn nu icone retour" href="#${a}" aria-label="Retour">${ic('g')}</a><a href="#${a}">${e.n}</a>${chevron}<b>${esc(detail)}</b>` : `${e.g ? `<span>${e.g}</span>${chevron}` : ''}<b>${e.n}</b>`}</div>
    ${a === 'arbre' ? `<div class="segments modes">${etat.modes.map(([id, n]) => `<button type="button" data-mode="${id}" aria-pressed="${id === etat.mode}">${n}</button>`).join('')}</div>${btn(`${etat.modes.find(m => m[0] === etat.mode)[1]} ${ic('bas')}`, 'data-action="modes" id="mode-court"')}` : ''}
    <button type="button" class="recherche" data-action="palette">${ic('loupe')} Rechercher partout <kbd>Ctrl K</kbd></button>${ico('loupe', 'Rechercher', 'data-action="palette" id="loupe"')}${ico('theme', 'Clair ou sombre', 'data-action="clarte"')}${etat.role !== 'visiteur' && !detail ? btn(`${ic('plus')}<span>Nouveau</span>`, 'data-action="creer" aria-label="Nouveau"', 'plein') : ''}`;
}
