/* Photos et documents d'une fiche, côté interface. Les fichiers vont au serveur
   (api/media.php) ; l'arbre n'en garde que la référence GEDCOM (OBJE). */

const API = 'api/media.php';
export const urlDe = chemin => /^https?:/i.test(chemin) ? chemin : `${API}?p=${encodeURIComponent(chemin)}`;
export const estImage = chemin => /\.(jpe?g|png|webp|gif)$/i.test(chemin);

/** Les photos de téléphone pèsent plusieurs Mo : ramenées à 2000 px en JPEG. */
async function reduire(fichier) {
  if (!fichier.type.startsWith('image/') || fichier.type === 'image/gif') return fichier;
  const img = new Image();
  const url = URL.createObjectURL(fichier);
  try {
    img.src = url;
    await img.decode();
    const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
    const toile = document.createElement('canvas');
    toile.width = Math.round(img.naturalWidth * k);
    toile.height = Math.round(img.naturalHeight * k);
    toile.getContext('2d').drawImage(img, 0, 0, toile.width, toile.height);
    const blob = await new Promise(ok => toile.toBlob(ok, 'image/jpeg', 0.85));
    return new File([blob], fichier.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg' });
  } finally {
    URL.revokeObjectURL(url);
  }
}

const ERREURS = {
  file_too_big: 'Fichier trop gros (10 Mo au plus).', bad_type: 'Format non accepté : photo ou PDF.',
  quota: 'Plus de place pour d’autres fichiers.', no_tree: 'Importez d’abord un arbre.',
};

/** Envoie un fichier et rend { chemin, titre } ; lève un message lisible. */
export async function envoyer(fichier) {
  const f = await reduire(fichier).catch(() => fichier);
  const ext = f.type === 'application/pdf' ? 'pdf' : (f.type.split('/')[1] || 'bin').replace('jpeg', 'jpg');
  const chemin = `media/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const corps = new FormData();
  corps.append('path', chemin);
  corps.append('file', f);
  const res = await fetch(API, { method: 'POST', headers: { 'X-Requested-With': 'genea' }, body: corps }).catch(() => null);
  if (!res?.ok) {
    const code = (await res?.json().catch(() => ({})))?.error;
    throw new Error(ERREURS[code] || 'Envoi impossible, réessayez.');
  }
  return { chemin, titre: fichier.name.replace(/\.[^.]*$/, '') };
}

/** Dépose un fichier d'archive à son chemin ; rend '' ou le code d'erreur. */
export async function deposer(chemin, blob) {
  const corps = new FormData();
  corps.append('path', chemin);
  corps.append('file', blob, chemin.split('/').pop());
  const res = await fetch(API, { method: 'POST', headers: { 'X-Requested-With': 'genea' }, body: corps }).catch(() => null);
  return res?.ok ? '' : (await res?.json().catch(() => ({})))?.error || 'reseau';
}

export function effacer(chemin) {
  return fetch(API, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'genea' },
    body: JSON.stringify({ supprimer: chemin }),
  });
}
