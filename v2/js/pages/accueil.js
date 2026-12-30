/** Accueil : reprendre la recherche là où on l'a laissée. */
import { actes, notes, personnes, pistes, preuves, qui, taches, vie } from '../donnees.js';
import { etat, nomArbre } from '../etat.js';
import { btn, esc, etiquette, ic, lignes, pastille, rangee, section, titre } from '../ui.js';
import { listeTaches } from './recherche.js';

export function accueil() {
  const faits = personnes.flatMap(preuves), ok = faits.filter(f => f.etat === 'prouve').length;
  const periodes = [1840, 1860, 1880, 1900, 1920, 1940].map(a => [a, personnes.filter(p => p.n >= a - 10 && p.n < a + 10).length]);
  const visiteur = etat.role === 'visiteur';
  return `<div class="page">${titre(visiteur ? nomArbre() : 'Bonjour', `<span class="chiffres"><span><b>${personnes.length}</b> personnes</span><span><b>4</b> générations</span><span><b>${actes.length}</b> pièces</span><span><b>${Math.round(100 * ok / faits.length)} %</b> des faits prouvés</span></span>`)}
    <div class="actions"><a class="btn plein" href="#arbre">${ic('arbre')} Ouvrir l’arbre</a>${visiteur ? '' : btn(`${ic('plus')} Ajouter`, 'data-action="ajouter"')}</div>
    ${visiteur ? '' : section('À faire', listeTaches(taches.filter(t => !t.faite).slice(0, 4)), '<a class="btn nu" href="#taches">Tout voir</a>')
      + section('Pistes en cours', lignes(pistes.filter(p => p.etat === 'En cours').map(p => rangee({ nom: p.titre, detail: p.suite, href: '#pistes', apres: etiquette(p.confiance, 'alerte') }))), '<a class="btn nu" href="#pistes">Tout voir</a>')
      + section('Reprendre', lignes(notes.slice(0, 2).map(n => rangee({ avant: ic('notes'), nom: n.titre, detail: `Note · ${n.date}`, href: `#notes/${n.id}` })).concat(['jean', 'louis'].filter(qui).map(id => rangee({ avant: pastille(qui(id)), nom: qui(id).complet, detail: `Fiche consultée · ${esc(vie(qui(id)))}`, href: `#personnes/${id}` })))))}
    ${section('Naissances par période', `<div class="reperes-vie">${periodes.map(([a, n]) => `<div><span>${n}</span><i style="height:${n * 14}px"></i>${a}</div>`).join('')}</div>`)}</div>`;
}
