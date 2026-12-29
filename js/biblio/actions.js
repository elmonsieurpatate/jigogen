/** Ce que la bibliothèque fait aux documents et aux dossiers : des opérations sur l'arbre. */
import { etat, modifier } from '../donnees.js';
import { envoyer } from '../serveur.js';
import { televerser } from '../televersement.js';
import { dedans, dossierDe, nomDe, parentDe, rangement, sous } from './elements.js';

const relatif = id => id.replace(/^\//, '');
const sansExtension = nom => nom.replace(/\.(jpe?g|png|webp|gif|pdf)$/i, '').trim();
const modifiable = d => {
  if (d.cle.startsWith('texte:')) throw new Error('Source écrite dans une fiche personne : elle se modifie là-bas.');
  return d;
};

/** Range des documents ; `dossiers` : la liste des dossiers faits à la main, si elle change. */
function ranger(places, dossiers) {
  const op = { op: 'classement.definir', places: Object.fromEntries(places.map(([d, chemin]) => [modifiable(d).cle, chemin])) };
  if (dossiers) op.dossiers = [...new Set(dossiers.filter(Boolean))];
  return modifier([op]);
}

/** Renommer ou déplacer un dossier avec son contenu. */
function changerDossier(documents, de, vers) {
  const range = rangement(etat.gedcom);
  const neuf = c => (dedans(c, de) ? vers + c.slice(de.length) : c);
  return ranger(documents.filter(d => dedans(dossierDe(d, range), de) && !d.cle.startsWith('texte:')).map(d => [d, neuf(dossierDe(d, range))]),
    range.dossiers.map(neuf).concat(vers));
}

export async function creerDossier(parent, nom) {
  await ranger([], [...rangement(etat.gedcom).dossiers, sous(relatif(parent), nom.replace(/\//g, '-').trim())]);
}

/** Un fichier envoyé devient un document ; rien ne reste sur le serveur si l'écriture échoue. */
export async function importer(fichier, parent) {
  const chemin = await televerser(fichier);
  try {
    await modifier([
      { op: 'document.definir', ref: 'd', titre: sansExtension(fichier.name).slice(0, 250) || 'Document', ...(relatif(parent) ? { dossier: relatif(parent) } : {}) },
      { op: 'document.fichiers', id: 'd', ajouter: [{ chemin }] },
    ]);
  } catch (e) {
    await envoyer('media.php', { supprimer: chemin }).catch(() => {});
    throw e;
  }
}

/** n : { dossier: chemin } ou { document }. */
export async function renommer(n, nom, documents) {
  if (n.dossier) return changerDossier(documents, n.dossier, sous(parentDe(n.dossier), nom.replace(/\//g, '-').trim()));
  await modifier([{ op: 'document.definir', id: modifiable(n.document).cle, titre: nom.trim() }]);
}

export async function deplacer(liste, cible, documents) {
  const vers = relatif(cible);
  const fichiers = liste.filter(n => n.document);
  if (fichiers.length && !vers) throw new Error('Choisissez un dossier.');
  if (fichiers.length) await ranger(fichiers.map(n => [n.document, vers]));
  for (const { dossier } of liste.filter(n => n.dossier)) {
    if (!dedans(vers, dossier)) await changerDossier(documents, dossier, sous(vers, nomDe(dossier)));
  }
}

/** Un dossier supprimé ne fait perdre aucun document : ils remontent d'un cran. */
export async function supprimer(liste, documents) {
  const retires = liste.filter(n => n.document).map(n => modifiable(n.document));
  if (retires.length) await modifier(retires.map(d => ({ op: 'document.retirer', id: d.cle })));
  let gardes = 0;
  for (const { dossier } of liste.filter(n => n.dossier)) {
    const range = rangement(etat.gedcom);
    const dedansLui = documents.filter(d => !retires.includes(d) && dedans(dossierDe(d, range), dossier) && !d.cle.startsWith('texte:'));
    const vers = parentDe(dossier) || (dossier === 'Divers' ? '' : 'Divers');
    gardes += dedansLui.length;
    await ranger(dedansLui.map(d => [d, vers]), range.dossiers.filter(c => !dedans(c, dossier)));
  }
  return gardes;
}
