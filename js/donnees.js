/** L'état de l'application : le compte, l'arbre et ses documents. */
import { cataloguer } from './documents.js';
import { modele, arbreFamilial } from './modele.js';
import { lire as lireGedcom } from './gedcom.js';
import { envoyer, lienPartage, lierCompteEcriture, lire } from './serveur.js';

const vide = () => ({ compte: null, compteId: 0, moi: '', gedcom: '', version: 0, fichier: '', arbre: null, syntaxe: null, documents: [], marque: {}, vues: {}, presents: null });
export const etat = vide();
let contexteCharge = false;
let generationChargement = 0;

export function purgerContexte() {
  Object.assign(etat, vide());
  contexteCharge = false;
  generationChargement++;
  lierCompteEcriture(null);
}
const contexteInvalide = () => Object.assign(new Error('Le compte a changé. Rechargez la page.'), { statut: 401 });
async function compteCourant() {
  if (lienPartage) return null;
  try {
    const compte = await lire('me.php', { compte: null });
    if (!Number.isInteger(compte.id) || compte.id <= 0) throw contexteInvalide();
    return compte;
  } catch (e) {
    if (e.statut === 401 && e.message !== 'Le compte a changé. Rechargez la page.') return null;
    throw e;
  }
}
/** Un contexte est revérifié après des lectures parallèles, sans publier un mélange de deux comptes. */
export async function verifierContexte(attendu = etat.compteId, personneAttendue = etat.compte?.id ?? 0) {
  const courant = await compteCourant();
  if ((courant?.espace?.id ?? courant?.id ?? 0) !== attendu || (courant?.id ?? 0) !== personneAttendue) {
    purgerContexte();
    throw contexteInvalide();
  }
  return courant;
}
async function facultatif(promesse, defaut) {
  try { return await promesse; }
  catch (e) { if (e.statut === 401) throw e; return defaut; }
}

export async function charger() {
  const generation = ++generationChargement;
  try {
    const compte = await compteCourant(), compteId = compte?.espace?.id ?? compte?.id ?? 0;
    if (contexteCharge && (etat.compteId !== compteId || etat.compte?.id !== compte?.id)) throw contexteInvalide();
    const options = { compte: lienPartage ? null : (compte?.id ?? 0) };
    const [vues, t] = await Promise.all([
      facultatif(lire('vues.php', options).then(d => d.vues), {}),
      lire('tree.php', options),
    ]);
    if (compteId ? t.user !== compteId : (t.user !== undefined || t.public !== true)) throw contexteInvalide();
    const gedcom = t.gedcom ?? '', syntaxe = gedcom ? lireGedcom(gedcom) : null;
    const arbre = syntaxe ? modele(gedcom, syntaxe) : null;
    const [moi, presents] = await Promise.all([
      t.centre !== undefined ? t.centre : compte ? facultatif(lire('settings.php', options).then(d => d.reglages?.moi ?? ''), '') : '',
      gedcom ? facultatif(lire('media.php?liste', options).then(d => new Set(d.chemins)), null) : null,
    ]);
    await verifierContexte(compteId, compte?.id ?? 0);
    if (generation !== generationChargement) throw new Error('Un chargement plus récent est en cours.');
    const documents = arbre ? cataloguer(gedcom, arbre.communes, presents, syntaxe) : [];
    Object.assign(etat, { compte, compteId, vues, gedcom, syntaxe, version: t.version ?? 0, fichier: t.filename ?? '', marque: t.marque ?? {}, arbre, moi, presents, documents });
    contexteCharge = true;
    lierCompteEcriture(lienPartage ? null : (compte?.id ?? 0));
  } catch (e) {
    if (e.statut === 401) purgerContexte();
    throw e;
  }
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
  const { moi } = etat, arbre = arbreFamilial(etat.arbre);
  if (arbre.personnes.has(moi)) return moi;
  const auteur = [...arbre.personnes.values()].find(p => p.nom.toLowerCase() === arbre.auteur.toLowerCase());
  return auteur?.id ?? arbre.personnes.keys().next().value;
}

/** Change le point de départ de l'arbre ; il est gardé avec le compte. */
export async function partirDe(id) {
  if (!arbreFamilial(etat.arbre)?.personnes.has(id)) throw new Error('Choisissez une personne de l’arbre.');
  if (id === centre()) return;
  if (etat.compte && etat.compte.espace?.role !== 'reader') {
    const { reglages } = await lire('settings.php');
    await envoyer('settings.php', { reglages: { ...reglages, moi: id } });
  }
  etat.moi = id;
  globalThis.dispatchEvent?.(new Event('genea-reference'));
}
