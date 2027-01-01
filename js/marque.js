/** Le titre et le logo du site : ceux du compte, sinon ceux de l'application. */
import { esc } from './components/ui/composants.js';

export const TITRE = 'Jigo Tree';
export const LOGO = new URL('../img/logo-tete.webp', import.meta.url).href;

export const titreDe = marque => marque.titre || TITRE;

export const enteteMarque = marque => `<div class="marque"><img src="${esc(marque.logo || LOGO)}" alt=""><span><strong>${esc(titreDe(marque))}</strong><small>votre histoire, reliée</small></span></div>`;

/** L'image choisie, recadrée au carré et allégée, en « data: ». */
export async function logoDepuis(fichier) {
  const image = await createImageBitmap(fichier);
  const cote = Math.min(image.width, image.height);
  let donnees = '';
  for (const [px, type] of [[160, 'image/png'], [160, 'image/webp'], [128, 'image/jpeg']]) {
    const toile = Object.assign(document.createElement('canvas'), { width: px, height: px });
    toile.getContext('2d').drawImage(image, (image.width - cote) / 2, (image.height - cote) / 2, cote, cote, 0, 0, px, px);
    donnees = toile.toDataURL(type, 0.85);
    if (donnees.length < 90000) break;
  }
  return donnees;
}
