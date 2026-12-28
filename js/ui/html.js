/** Ce qu'il faut pour écrire du HTML sans risque. */
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** Sans accents ni majuscules, pour comparer. */
export const plier = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
