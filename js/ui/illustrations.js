/** Les images en couleur de l'explorateur de notes : dossier, note, PDF. */
const dessin = corps => `<svg class="illustration" viewBox="0 0 64 64" aria-hidden="true">${corps}</svg>`;
const FEUILLE = '<path d="M13 7a4 4 0 0 1 4-4h22l13 13v41a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4z" fill="#fff" stroke="#ccd2e0"/><path d="M39 3v9a4 4 0 0 0 4 4h9z" fill="#dde1ea"/>';

export const ILLUSTRATIONS = {
  dossier: dessin('<path d="M5 13a4 4 0 0 1 4-4h15l6 7h25a4 4 0 0 1 4 4v6H5z" fill="#3b87d9"/><rect x="5" y="20" width="54" height="35" rx="5" fill="#64aef2"/>'),
  note: dessin(`${FEUILLE}<path d="M21 26h22M21 34h22M21 42h14" stroke="#8b7ff0" stroke-width="3" stroke-linecap="round"/>`),
  pdf: dessin(`${FEUILLE}<rect x="9" y="33" width="34" height="16" rx="4" fill="#e0554d"/><text x="26" y="45" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">PDF</text>`),
};
