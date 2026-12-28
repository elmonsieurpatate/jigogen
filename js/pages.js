/** Les longues listes se lisent page par page. */
export const PAR_PAGE = 24;     // divisible par 2, 3 et 4 : les colonnes tombent juste

/** La tranche à montrer ; `page` est ramenée dans les bornes. */
export function paginer(liste, page, taille = PAR_PAGE) {
  const pages = Math.max(1, Math.ceil(liste.length / taille));
  const ici = Math.min(Math.max(1, page || 1), pages);
  return { tranche: liste.slice((ici - 1) * taille, ici * taille), page: ici, pages, debut: (ici - 1) * taille };
}
