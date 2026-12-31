import { arbreFamilial } from '../modele.js';
/** Vue d'ensemble : la page d'accueil, où en est la recherche. */
import { bilan } from '../bilan.js';
import { etat } from '../donnees.js';
import { badge, bouton, carte, esc, ligne, vide } from '../ui/composants.js';
import { lignePersonne } from '../ui/personne.js';

const NIVEAUX = ['Non fiable', 'Douteuse', 'Probable', 'Prouvée'];
const statut = p => (p.niveau === null ? badge('À documenter') : badge(NIVEAUX[p.niveau], `v${p.niveau}`));

const chiffre = (titre, valeur, detail) => carte(`<span>${titre}</span><strong>${valeur}</strong><small>${detail}</small>`, { classe: 'chiffre' });
const bloc = (titre, sous, corps, action = '') => carte(corps, { titre, sous, action });
const aller = (ecran, nom) => bouton(nom, { genre: 'doux', href: `#${ecran}` });

function graphique(periodes) {
  if (!periodes.length) return vide('Aucune date de naissance.');
  const max = Math.max(1, ...periodes.map(p => p[1]));
  const reperes = [max, Math.round(max / 2), 0].map(v => `<span><i>${v}</i></span>`).join('');
  return `<div class="graphique"><div class="reperes" aria-hidden="true">${reperes}</div><div class="barres">${periodes.map(([an, n]) => `<div><b>${n}</b><i style="height:${n / max * 100}%"></i><small>${an}</small></div>`).join('')}</div></div>`;
}

const recent = p => lignePersonne(p, {
  detail: [p.dates[0] && `Né(e) en ${p.dates[0]}`, p.naissance?.lieu].filter(Boolean).join(' · ') || 'À compléter', apres: statut(p),
});

/** Mon père, ma mère et moi. */
function miniArbre(arbre, moi) {
  if (!moi) return vide('Aucune personne.');
  const [pere, mere] = (arbre.familles.get(moi.chezParents[0])?.conjoints ?? []).map(id => arbre.personnes.get(id));
  const noeud = (p, x, y, classe = '') => (p ? `<a class="${classe}" data-fiche="${esc(p.id)}" href="#" style="left:${x}%;top:${y}%"><b>${esc(p.nom)}</b><small>${
    esc([p.dates[0], p.naissance?.lieu?.split(',')[0]].filter(Boolean).join(' — '))}</small></a>` : '');
  return `<div class="mini-arbre"><svg viewBox="0 0 500 220" preserveAspectRatio="none" aria-hidden="true"><path d="M250 185V115H125V62M250 115H375V62"/></svg>${
    noeud(pere, 25, 28)}${noeud(mere, 75, 28)}${noeud(moi, 50, 81, 'moi')}</div>`;
}

export function ecranAccueil(zone) {
  const arbre = arbreFamilial(etat.arbre);
  const b = bilan(arbre);
  const proprio = Boolean(etat.compte);
  const moi = arbre.personnes.get(etat.moi) ?? [...arbre.personnes.values()].find(p => p.nom === arbre.auteur) ?? [...arbre.personnes.values()][0];
  const taches = b.aFaire.map(t => ligne({ titre: t.titre, detail: t.detail, avant: `<span class="avatar carre">${t.marque}</span>`, apres: badge('À faire'), href: '#', attrs: `data-fiche="${esc(t.id)}"` })).join('');
  zone.innerHTML = `<div class="tete"><div><h1>${proprio ? `Bonjour ${esc(moi?.prenom.split(' ')[0] ?? '')} 👋` : 'Bienvenue'}</h1><p>${proprio ? 'Voici l’état de votre recherche familiale.' : 'L’arbre de la famille, en consultation.'}</p></div></div>
    <div class="chiffres">${chiffre('Personnes recensées', b.personnes, 'dans l’arbre')}${chiffre('Générations', b.generations, b.premiere ? `de ${b.premiere} à ${b.derniere}` : '')}${
      proprio ? chiffre('Sources ajoutées', b.citations, 'citations') + chiffre('À vérifier', b.aVerifier, 'fiches peu ou pas sourcées') : ''}</div>
    <div class="tableau">${bloc('Votre famille dans le temps', 'Naissances par période de 20 ans', graphique(b.periodes))}
      ${proprio ? bloc('À faire ensuite', 'Votre liste de recherche', taches || vide('Rien à signaler.')) : ''}
      ${bloc('Ajouts récents', 'Dernières personnes ajoutées', b.recents.map(recent).join(''), aller('personnes', 'Voir tout'))}
      ${bloc('Votre arbre', 'Un aperçu de votre lignée', miniArbre(arbre, moi), aller('arbre', 'Ouvrir'))}</div>`;
}
