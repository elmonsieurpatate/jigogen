/** Accueil : la vue d'ensemble, puis ce qu'il reste à faire. */
import { actes, personnes, preuves, taches } from '../donnees.js';
import { etat, nomArbre } from '../etat.js';
import { esc, ic, lignes, pastille, rangee, section, titre } from '../ui.js';

const generation = p => { const pere = personnes.find(x => x.id === p.pere); return pere ? 1 + generation(pere) : 1; };
const tuile = (icone, teinte) => `<span class="tuile ${teinte}">${ic(icone)}</span>`;
const metrique = (icone, teinte, nom, valeur, note, href) => `<a class="metrique" href="${href}">${tuile(icone, teinte)}<span><small>${nom}</small><b>${valeur}</b><small>${note}</small></span></a>`;
const tout = (href, nom) => `<a class="btn nu" href="${href}">${nom} ${ic('fleche')}</a>`;
const ligne = (avant, nom, detail, href) => rangee({ avant, nom, detail, href, apres: ic('d') });

export function accueil() {
  const manques = personnes.flatMap(p => preuves(p).filter(f => f.etat !== 'prouve').map(f => ({ p, f })));
  const annees = personnes.map(p => p.n).filter(Boolean), debut = Math.min(...annees), fin = Math.max(...annees);
  const periodes = [];
  for (let a = Math.floor(debut / 20) * 20; a <= fin; a += 20) periodes.push([a, annees.filter(n => n >= a && n < a + 20).length]);
  const haut = Math.max(...periodes.map(p => p[1]));
  const visiteur = etat.role === 'visiteur';
  const aFaire = [...taches.filter(t => !t.faite).slice(0, 2).map(t => ligne(tuile('taches', 'orange'), t.titre, t.echeance ? `Pour le ${t.echeance}` : 'Tâche', '#taches')),
    ...manques.filter(m => m.f.etat === 'manque').slice(0, 2).map(m => ligne(tuile('actes', 'bleu'), `Sourcer ${m.p.complet}`, `${m.f.nom} sans preuve`, `#personnes/${m.p.id}`))];
  return `<div class="page">${titre('Vue d’ensemble', `Votre recherche généalogique · ${esc(nomArbre())}`, `<a class="btn" href="#arbre">${ic('arbre')} Ouvrir l’arbre</a>`)}
    <div class="metriques">${metrique('personnes', 'bleu', 'Personnes', personnes.length, 'dans l’arbre', '#personnes')}${metrique('arbre', 'violet', 'Générations', Math.max(...personnes.map(generation)), `de ${debut} à ${fin}`, '#arbre')}${metrique('sources', 'vert', 'Pièces', actes.length, 'actes et photos', '#actes')}${metrique('qualite', 'orange', 'À vérifier', manques.length, 'faits à prouver', '#qualite')}</div>
    <div class="tableau-de-bord">
      ${section('Votre famille dans le temps', `<div class="histogramme" role="img" aria-label="Naissances par période de vingt ans">${periodes.map(([a, n]) => `<div title="${a} à ${a + 19} : ${n} naissances"><span>${n}</span><i style="height:${(n / haut) * 80}%"></i></div>`).join('')}</div><div class="reperes">${periodes.map(([a]) => `<span>${a}</span>`).join('')}</div>`)}
      ${visiteur ? '' : section('À faire ensuite', lignes(aFaire), tout('#taches', 'Tout voir'))}
      ${section('Ajouts récents', lignes(personnes.slice(-4).reverse().map(p => ligne(pastille(p), p.complet, 'Fiche individuelle', `#personnes/${p.id}`))), tout('#personnes', 'Personnes'))}
      ${section('Continuer à travailler', lignes([ligne(tuile('medias', 'violet'), 'Classer les documents', '', '#medias'), ...(visiteur ? [] : [ligne(tuile('pistes', 'orange'), 'Reprendre les recherches', '', '#pistes'), ligne(tuile('qualite', 'vert'), 'Vérifier les données', '', '#qualite')])]))}
    </div></div>`;
}
