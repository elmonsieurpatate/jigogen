/** Ce qu'on fait aux documents : des opérations envoyées au serveur. */
import { modifier } from '../donnees.js';
import { envoyer } from '../serveur.js';
import { televerser } from '../televersement.js';

/** Vise un document existant ; un média seul devient un document à la première écriture. */
function cible(doc, champs, ref) {
  if (doc.ref === 'source') return { id: doc.cle, ops: Object.keys(champs).length ? [{ op: 'document.definir', id: doc.cle, ...champs }] : [] };
  const [premier, ...avec] = doc.medias.map(m => m.id);
  return { id: ref, ops: [{ op: 'document.definir', id: premier, avec, ref, titre: doc.titre, ...champs }] };
}

/** `personnes` et `fichiers` : absents quand ils ne changent pas. Rend la clé du document. */
export async function enregistrer(doc, champs, { personnes, fichiers } = {}) {
  const { id, ops } = doc ? cible(doc, champs, 'd') : { id: 'd', ops: [{ op: 'document.definir', ref: 'd', ...champs }] };
  if (personnes) ops.push({ op: 'document.personnes', id, personnes });
  if (fichiers) ops.push({ op: 'document.fichiers', id, ...fichiers });
  const ids = await modifier(ops);
  return ids.d ?? id;
}

/** Envoie les fichiers ; si la suite échoue, ils sont repris : pas d'orphelins. */
export async function avecFichiers(fichiers, progression, suite) {
  const envoyes = [];
  try {
    for (const [i, f] of fichiers.entries()) {
      progression(`Envoi ${i + 1} sur ${fichiers.length}…`);
      envoyes.push(await televerser(f));
    }
    return await suite(envoyes);
  } catch (e) {
    for (const chemin of envoyes) await envoyer('media.php', { supprimer: chemin }).catch(() => {});
    throw e;
  }
}

/**
 * Import en lot. lots : [{ titre, fichiers: [chemin] }] ; commun : les champs
 * partagés ; personnes : [{ id, role }].
 */
export async function importer(lots, commun, personnes) {
  const ops = lots.flatMap((lot, i) => {
    const ref = `d${i}`;
    return [
      { op: 'document.definir', ref, ...commun, titre: lot.titre },
      { op: 'document.fichiers', id: ref, ajouter: lot.fichiers.map(chemin => ({ chemin })) },
      ...(personnes.length ? [{ op: 'document.personnes', id: ref, personnes }] : []),
    ];
  });
  for (let i = 0; i < ops.length; i += 198) await modifier(ops.slice(i, i + 198));
}

/** Les mêmes champs, ou les mêmes personnes en plus, sur une sélection. */
export async function surPlusieurs(documents, champs, ajouts = []) {
  const ops = documents.filter(d => d.ref !== 'texte').flatMap((d, i) => {
    const { id, ops: debut } = cible(d, champs, `d${i}`);
    if (!ajouts.length) return debut;
    const deja = d.personnes.map(p => ({ id: p, role: d.roles[p].role }));
    return [...debut, { op: 'document.personnes', id, personnes: [...deja, ...ajouts.filter(a => !d.personnes.includes(a.id))] }];
  });
  for (let i = 0; i < ops.length; i += 198) await modifier(ops.slice(i, i + 198));
}

/** Regroupe `autres` dans `garde` : fichiers, notes et personnes s'additionnent. */
export async function fusionner(garde, autres) {
  const { id, ops } = cible(garde, {}, 'garde');
  const absorber = autres.flatMap(d => (d.ref === 'source' ? [d.cle] : d.medias.map(m => m.id)));
  const ids = await modifier([...ops, { op: 'document.fusionner', id, absorber }]);
  return ids.garde ?? id;
}

export const retirer = doc => modifier((doc.ref === 'source' ? [doc.cle] : doc.medias.map(m => m.id)).map(id => ({ op: 'document.retirer', id })));
