/** Dans le formulaire d'une personne : son père et sa mère, ses unions. */
import { etat } from '../donnees.js';
import { champsUnion, dateGedcom, dateSaisie, INCONNU, NOUVEAU } from '../saisie.js';
import { bouton, champ, coche, liste } from '../ui/composants.js';
import { vie } from '../ui/personne.js';

const PARENTS = [['pere', 'Père', 'F', 'du père'], ['mere', 'Mère', 'M', 'de la mère']];
const nommer = p => `${p.nom} (${vie(p)})`;
const tous = exclus => [...etat.arbre.personnes.values()].filter(p => !p.entourage && !exclus.has(p.id)).sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

/** Soi-même et sa descendance : ils ne peuvent pas être ses parents. */
function descendance(p) {
  const vus = new Set(p ? [p.id] : []);
  for (const id of vus) {
    for (const ref of etat.arbre.personnes.get(id)?.enCouple ?? []) etat.arbre.familles.get(ref)?.enfants.forEach(e => vus.add(e));
  }
  return vus;
}

/** Le père et la mère proposés : ceux de `p`, ou `de` et son conjoint pour un enfant à ajouter. */
export function parentsDe(p, de) {
  if (de) {
    const conjoints = [...new Set(de.enCouple.flatMap(r => etat.arbre.familles.get(r)?.conjoints ?? []).filter(c => c !== de.id))];
    const autre = conjoints.length === 1 ? conjoints[0] : '';   // plusieurs : à choisir
    return de.sexe === 'F' ? { pere: autre, mere: de.id } : { pere: de.id, mere: autre };
  }
  const famille = etat.arbre.familles.get(p?.chezParents[0]);
  const couple = (famille?.conjoints ?? []).map(id => etat.arbre.personnes.get(id)).filter(Boolean);
  const mere = couple.find(c => c.sexe === 'F') ?? couple.find((c, i) => i === 1);
  return { pere: couple.find(c => c !== mere)?.id ?? '', mere: mere?.id ?? '' };
}

export function champsParents(p, choisi) {
  const gens = tous(descendance(p));
  return PARENTS.map(([cle, titre, ecarte, deQui]) => liste(cle, titre,
    [['', '— Aucun —'], [INCONNU, 'Inconnu (carte visible dans l’arbre)'], [NOUVEAU, '＋ Nouveau…'], ...gens.filter(x => x.sexe !== ecarte || x.id === choisi[cle]).map(x => [x.id, nommer(x)])], choisi[cle])
    + `<div data-nouveau="${cle}" hidden>${champ(`${cle}.prenom`, `Prénom ${deQui}`)}${champ(`${cle}.nom`, `Nom ${deQui}`)}</div>`).join('');
}

/** Ce que le formulaire dit des parents : les choix et les noms des nouveaux. */
export function lireParents(f) {
  const v = nom => f.elements[nom].value.trim();
  return {
    choisi: { pere: v('pere'), mere: v('mere') },
    noms: Object.fromEntries(PARENTS.map(([cle]) => [cle, { prenom: v(`${cle}.prenom`), nom: v(`${cle}.nom`) }])),
  };
}

/** À l'ajout d'un conjoint : il est peut-être déjà dans l'arbre. */
export function champExistant(de) {
  const unis = new Set([de.id, ...de.enCouple.flatMap(r => etat.arbre.familles.get(r)?.conjoints ?? [])]);
  return liste('existant', 'Conjoint déjà dans l’arbre ?', [['', 'Non, je remplis sa fiche ci-dessous'], ...tous(unis).map(x => [x.id, nommer(x)])]);
}

const unionsDe = p => p.enCouple.map(ref => [ref, etat.arbre.familles.get(ref)]).filter(([, f]) => f);

export function champsUnions(p) {
  return unionsDe(p).map(([ref, f]) => {
    const autre = etat.arbre.personnes.get(f.conjoints.find(c => c !== p.id));
    const u = champsUnion(f);
    return `<fieldset class="carte carte-corps"><legend>${autre ? `Union avec ${autre.prenom || autre.nom}` : 'Union'}</legend>
      ${champ(`${ref}.date`, 'Mariés le', dateSaisie(u['mariage.date']))}${champ(`${ref}.lieu`, 'à', u['mariage.lieu'])}
      ${coche(`${ref}.divorce`, 'Divorcés / séparés', u.divorce)}${champ(`${ref}.fin`, 'Date du divorce', dateSaisie(u['divorce.date']))}
      ${f.enfants.length ? '' : bouton('Retirer cette union', { genre: 'doux', attrs: `data-delier="${ref}"` })}</fieldset>`;
  }).join('');
}

/** Les unions telles que saisies : [ref, famille, champs]. */
export function lireUnions(f, p) {
  return unionsDe(p).filter(([ref]) => f.elements[`${ref}.date`]).map(([ref, famille]) => {
    const v = nom => f.elements[`${ref}.${nom}`].value.trim();
    // une date inchangée repart telle qu'elle est dans le fichier
    const date = (nom, avant) => (v(nom) === dateSaisie(avant) ? avant : dateGedcom(v(nom)));
    const u = champsUnion(famille);
    return [ref, famille, { 'mariage.date': date('date', u['mariage.date']), 'mariage.lieu': v('lieu'), divorce: f.elements[`${ref}.divorce`].checked, 'divorce.date': date('fin', u['divorce.date']) }];
  });
}
