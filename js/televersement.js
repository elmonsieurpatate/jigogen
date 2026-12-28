/** Envoyer une photo ou un PDF au serveur ; rend le chemin que le GEDCOM citera. */
import { deposer } from './serveur.js';

const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'application/pdf': 'pdf' };
export const estImage = chemin => /\.(jpe?g|png|webp|gif)$/i.test(chemin);

/** prefixe : « note- » pour une pièce de note, invisible aux visiteurs. */
export async function televerser(fichier, prefixe = 'doc-') {
  const extension = EXTENSIONS[fichier.type];
  if (!extension) throw new Error('Photo (JPEG, PNG, WebP, GIF) ou PDF.');
  const chemin = `media/${prefixe}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.${extension}`;
  const envoi = new FormData();
  envoi.append('path', chemin);
  envoi.append('file', fichier);
  await deposer(envoi);
  return chemin;
}
