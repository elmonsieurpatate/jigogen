/** Tout ce qui parle au serveur passe par ici. */
const API = new URL('../api/', import.meta.url).href;
let compteAttendu = null;
/** null : aucun contexte chargé ; 0 : visite anonyme explicitement attendue. */
export const lierCompteEcriture = id => { compteAttendu = id === null ? null : Number(id); };
const enteteCompte = (id = compteAttendu) => id === null ? {} : { 'X-Genea-User': String(id) };
/** Le jeton d'un lien de partage (…/?lien=…), vide hors d'une visite par lien. */
export const lienPartage = new URLSearchParams(globalThis.location?.search ?? '').get('lien') ?? '';
/** En visite, les lectures disent par quel lien. */
export const arbreSelection = lienPartage ? '' : (new URLSearchParams(globalThis.location?.search ?? '').get('arbre') ?? '');
const avecArbre = chemin => arbreSelection ? `${chemin}${chemin.includes('?')?'&':'?'}arbre=${encodeURIComponent(arbreSelection)}` : chemin;
const visite = chemin => (lienPartage ? `${chemin}${chemin.includes('?') ? '&' : '?'}lien=${encodeURIComponent(lienPartage)}` : chemin);
const MESSAGES = {
  account_pending: 'Ce compte attend la validation de l’administrateur.', account_refused: 'Cette demande de compte a été refusée.', account_suspended: 'Ce compte est suspendu.',
  bad_credentials: 'E-mail ou mot de passe incorrect.', bad_access_code: 'Mot d’accès incorrect.', bad_link_password: 'Mot de passe incorrect, ou lien supprimé.',
  invalid_email: 'Adresse e-mail invalide.', invalid_password: 'Mot de passe : 10 caractères au moins.',
  email_taken: 'Cette adresse a déjà un compte.', too_many_attempts: 'Trop d’essais, réessayez dans une heure.',
  conflict: 'L’arbre a changé ailleurs. Rechargez la page.', not_logged_in: 'Connectez-vous.',
  file_too_big: '10 Mo au plus par fichier.', bad_type: 'Photo (JPEG, PNG, WebP, GIF) ou PDF.', quota: 'Plus de place.',
  tree_too_big: 'Fichier trop gros (10 Mo au plus).', invalid_code: 'Entre 6 et 100 caractères, ou rien pour fermer.',
  invalid_title: 'Titre : 40 caractères au plus.', invalid_logo: 'Image illisible ou trop lourde.', bad_password: 'Mot de passe actuel incorrect.',
  bad_confirmation: 'La confirmation ne correspond pas.', bad_archive: 'Ce fichier n’est pas une sauvegarde complète.',
  other_admin: 'Installez d’abord le site avec l’e-mail administrateur de cette sauvegarde.', admin_account: 'Le compte administrateur ne se supprime pas.',
};

async function appeler(chemin, options = {}) {
  const r = await fetch(API + avecArbre(chemin), { cache: 'no-store', ...options });
  let d;
  try { d=await r.json(); }
  catch {
    if(r.ok)throw new TypeError('Réponse serveur illisible.');
    d={};
  }
  if (!r.ok) throw Object.assign(new Error(d.message || MESSAGES[d.error] || 'Le serveur n’a pas répondu.'), { statut: r.status });
  return d;
}

/** Les lectures appartenant au compte doivent elles aussi être verrouillées sur ce compte.
 *  Le contrôle d'identité initial et final doit pouvoir interroger me.php sans contexte.
 */
export const lire = (chemin, { compte = compteAttendu } = {}) => appeler(visite(chemin), { headers: lienPartage ? {} : enteteCompte(compte) });
export const envoyer = (chemin, corps = {}) => appeler(chemin, { method: 'POST', headers: { ...enteteCompte(), 'X-Requested-With': 'genea', 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
export const envoyerMorceau = (partie, morceau, upload, total, endpoint = 'sauvegarde-complete.php') => appeler(`${endpoint}?${new URLSearchParams({ partie, upload, total })}`, { method: 'POST', headers: { ...enteteCompte(), 'X-Requested-With': 'genea', 'Content-Type': 'application/octet-stream' }, body: morceau });
export const adresseArchiveArbre = () => API + avecArbre(`archive-arbre-complete.php${compteAttendu>0?'?compte='+compteAttendu:''}`);
export const adresseSiteComplet = `${API}sauvegarde-complete.php`;
export const deposer = formulaire => appeler('media.php', { method: 'POST', headers: { ...enteteCompte(), 'X-Requested-With': 'genea' }, body: formulaire });
export const adresseFichier = chemin => (/^https?:/i.test(chemin) ? chemin : API + avecArbre(visite(`media.php?p=${encodeURIComponent(chemin)}${compteAttendu>0?'&compte='+compteAttendu:''}`)));
export const adresseSauvegarde = nom => API + avecArbre(`backups.php?f=${encodeURIComponent(nom)}${compteAttendu>0?'&compte='+compteAttendu:''}`);
