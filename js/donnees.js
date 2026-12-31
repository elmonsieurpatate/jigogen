/** L'état de l'application : le compte, l'arbre et ses documents. */
import { cataloguer } from './documents.js';
import { modele } from './modele.js';
import { envoyer, lienPartage, lierCompteEcriture, lire } from './serveur.js';

export const etat = { compte: null, compteId: 0, moi: '', gedcom: '', version: 0, fichier: '', arbre: null, documents: [], marque: {}, vues: {} };

export async function charger() {
  etat.compte = lienPartage ? null : await lire('me.php').catch(() => null);
  etat.vues = await lire('vues.php').then(d => d.vues).catch(() => ({}));
  const t = await lire('tree.php');
  if(etat.compteId&&etat.compteId!==t.user)throw new Error('Le compte a changé. Rechargez la page.');
  lierCompteEcriture(etat.compte&&!lienPartage?t.user:0);
  Object.assign(etat, { compteId: t.user ?? 0, gedcom: t.gedcom ?? '', version: t.version ?? 0, fichier: t.filename ?? '', marque: t.marque ?? {} });
  etat.arbre = etat.gedcom ? modele(etat.gedcom) : null;
  // « moi » : le point de départ de l'arbre, réglé dans les paramètres
  etat.moi = t.centre ?? (etat.compte ? await lire('settings.php').then(d => d.reglages?.moi ?? '').catch(() => '') : '');
  const presents = etat.gedcom ? await lire('media.php?liste').then(d => new Set(d.chemins)).catch(() => null) : null;
  etat.documents = etat.gedcom ? cataloguer(etat.gedcom, etat.arbre.communes, presents) : [];
}

/** Applique des opérations puis relit tout ; rend les identifiants créés. */
export async function envoyerOperations(operations) {
  if(!operations.length)return {};
  const mutation=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const corps={user:etat.compteId,version:etat.version,mutation,operations};
  let r;
  try { r=await envoyer('modifier.php',corps); }
  catch(e) {
    if(!(e instanceof TypeError))throw e;
    // Un seul nouvel essai, avec le même identifiant : l'API renvoie l'accusé
    // déjà enregistré, sans exécuter une deuxième fois le contenu.
    r=await envoyer('modifier.php',corps);
  }
  if(!Number.isInteger(r.version)||!r.ids||typeof r.ids!=='object')throw new TypeError('Accusé de réception de l’arbre illisible.');
  etat.version=r.version;
  return r.ids;
}
export async function modifier(operations) {
  const ids=await envoyerOperations(operations);
  if(operations.length)await charger();
  return ids;
}

/** La personne centrale : le réglage d'Administration, sinon l'auteur du fichier, sinon la première. */
export function centre() {
  const { arbre, moi } = etat;
  if (arbre.personnes.has(moi)) return moi;
  const auteur = [...arbre.personnes.values()].find(p => p.nom.toLowerCase() === arbre.auteur.toLowerCase());
  return auteur?.id ?? arbre.personnes.keys().next().value;
}

/** Change le point de départ de l'arbre ; il est gardé avec le compte. */
export async function partirDe(id) {
  if (etat.compte) {
    const { reglages } = await lire('settings.php');
    await envoyer('settings.php', { reglages: { ...reglages, moi: id } });
  }
  etat.moi = id;
}
