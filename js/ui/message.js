/** Un message bref, au-dessus de tout (y compris de la fiche ouverte). */
let minuteur = 0;
export function dire(texte) {
  let t = document.getElementById('message');
  if (!t) t = Object.assign(document.createElement('div'), { id: 'message', role: 'status' });
  (document.querySelector('dialog[open]') ?? document.body).append(t);
  t.textContent = texte;
  clearTimeout(minuteur);
  minuteur = setTimeout(() => t.remove(), 3500);
}
