/** Le formulaire d'une personne : modification, ou ajout d'un proche. */
import { etat, modifier } from '../donnees.js';
import { ajout, dateGedcom, dateSaisie, filiation, modification, modifierUnion, NOUVEAU, sources, union } from '../saisie.js';
import { bouton, champ, choix, coche, esc, formulaireUI, liste, zoneTexte } from '../components/ui/composants.js';
import { dire } from '../ui/message.js';
import { champExistant, champsParents, champsUnions, lireParents, lireUnions, parentsDe } from './edition-liens.js';

const SEXES = [['F', 'Femme'], ['M', 'Homme'], ['U', 'Non précisé']];

const TITRES = { parent: 'un parent', conjoint: 'un conjoint', enfant: 'un enfant', frere: 'un frère ou une sœur' };
const SURETE = [['', 'Non évaluée'], ['3', 'Prouvée'], ['2', 'Probable'], ['1', 'Douteuse'], ['0', 'Non fiable']];

/** `p` à modifier, ou `p` + `lien` (parent, conjoint, enfant, frere) pour ajouter. */
export function formulaire(zone, p, lien, fini) {
  const q = lien ? null : p;
  let sexe = q?.sexe || 'U';
  zone.onclick = null;
  // le père et la mère se choisissent sur une fiche existante, ou à l'ajout d'un enfant
  const de = lien === 'enfant' ? p : null;
  const parents = q || de ? parentsDe(q, de) : null;
  const niveau = q?.niveau ?? '';
  zone.innerHTML = `<h2 class="titre">${q ? 'Modifier' : lien ? `Ajouter ${TITRES[lien]}${p ? ` de ${esc(p.prenom || p.nom)}` : ''}` : 'Ajouter une personne'}</h2>
    ${formulaireUI(`
      ${lien === 'conjoint' ? champExistant(p) : ''}
      ${champ('prenom', 'Prénom(s)', q?.prenom, 'autocomplete="off"')}
      ${champ('nom', 'Nom', q?.patronyme ?? (lien === 'enfant' && p?.sexe === 'M' ? p.patronyme : ''), 'autocomplete="off"')}
      ${champ('nom_naissance', 'Nom de naissance (s’il diffère)', q?.nomNaissance, 'autocomplete="off"')}
      <div data-sexes></div>
      ${champ('naissance.date', 'Né(e) le', dateSaisie(q?.naissance?.date), 'placeholder="31/07/1980, 1980, vers 1900"')}
      ${champ('naissance.lieu', 'à', q?.naissance?.lieu)}
      ${coche('decede', 'Décédé(e)', q?.deces)}
      <div data-deces${q?.deces ? '' : ' hidden'}>
        ${champ('deces.date', 'Décédé(e) le', dateSaisie(q?.deces?.date))}
        ${champ('deces.lieu', 'à', q?.deces?.lieu)}
        ${champ('deces.cause', 'Cause', q?.cause)}
      </div>
      ${champ('profession', 'Métier', q?.metier)}
      ${parents ? champsParents(q, parents) : ''}
      ${q ? champsUnions(q) : ''}
      ${liste('niveau', 'Sûreté de la fiche', SURETE, niveau)}
      ${champ('source', 'Ajouter une source', '', 'placeholder="Acte, registre, témoignage…" autocomplete="off"')}
      ${zoneTexte('note', 'Notes', q?.notes[0])}
      ${liste('vivant', 'Pour les visiteurs', [['', 'Automatique'], ['oui', 'Vivant : masqué'], ['non', 'Décédé : visible']], q?.vivant)}
      <p class="erreur" role="alert"></p>
      <div class="actions">${bouton('Annuler', { genre: 'doux', attrs: 'data-annuler' })}${bouton('Enregistrer', { attrs: 'type="submit"' })}</div>
    `, `novalidate`)}`;
  const f = zone.querySelector('form');
  const sexes = () => { f.querySelector('[data-sexes]').innerHTML = choix('data-sexe', SEXES, sexe); };
  sexes();
  f.onclick = e => {
    const b = e.target.closest('[data-sexe]');
    if (b) { sexe = b.dataset.sexe; sexes(); }
    if (e.target.closest('[data-annuler]')) fini(p?.id);
    const delier = e.target.closest('[data-delier]');
    if (delier && confirm('Retirer cette union ?')) {
      modifier([{ op: 'union.retirer', famille: delier.dataset.delier }]).then(() => { dire('Union retirée'); delier.closest('fieldset').remove(); }, err => dire(err.message));
    }
  };
  f.onchange = e => {
    if (e.target === f.decede) f.querySelector('[data-deces]').hidden = !f.decede.checked;
    const nouveau = f.querySelector(`[data-nouveau="${e.target.name}"]`);
    if (nouveau) nouveau.hidden = e.target.value !== NOUVEAU;
    if (e.target.name === 'existant' && e.target.value) relier(e.target.value);
  };
  const relier = async autre => {
    if (!confirm(`Unir ${p.nom} et ${etat.arbre.personnes.get(autre).nom} ?`)) { f.elements.existant.value = ''; return; }
    try { await modifier([union(p, autre)]); dire('Conjoint ajouté'); fini(p.id); } catch (err) { dire(err.message); }
  };
  f.onsubmit = async e => {
    e.preventDefault();
    const v = nom => f.elements[nom].value.trim();
    const mort = f.decede.checked;
    // une date ou un lieu inchangés repartent tels qu'ils sont dans le fichier
    const date = (nom, avant = '') => (v(nom) === dateSaisie(avant) ? avant : dateGedcom(v(nom)));
    const valeurs = {
      prenom: v('prenom'), nom: v('nom'), nom_naissance: v('nom_naissance'), sexe,
      'naissance.date': date('naissance.date', q?.naissance?.date), 'naissance.lieu': v('naissance.lieu'),
      'deces.date': mort ? date('deces.date', q?.deces?.date) : '', 'deces.lieu': mort ? v('deces.lieu') : '',
      'deces.cause': mort ? v('deces.cause') : '', profession: v('profession'), decede: mort ? 'oui' : '', vivant: v('vivant'),
    };
    const note = f.elements.note.value.replace(/\r\n?/g, '\n').trim();
    const envoi = f.querySelector('[type=submit]');
    envoi.disabled = true;
    try {
      const cible = q?.id ?? 'n';
      const ops = q ? modification(q, valeurs, note) : ajout(etat.arbre, valeurs, note, p, lien);
      if (parents) {
        const { choisi, noms } = lireParents(f);
        const change = choisi.pere !== parents.pere || choisi.mere !== parents.mere;
        if (change || (de && (choisi.pere || choisi.mere))) ops.push(...filiation(cible, choisi, noms));
      }
      if (q) for (const [ref, famille, saisi] of lireUnions(f, q)) ops.push(...modifierUnion(ref, famille, saisi));
      ops.push(...sources(cible, v('niveau'), q?.niveau ?? null, v('source')));
      const ids = await modifier(ops);
      dire('Enregistré');
      fini(q?.id ?? ids.n);
    } catch (err) {
      f.querySelector('.erreur').textContent = err.message;
      envoi.disabled = false;
    }
  };
  zone.scrollTop = 0;
}
