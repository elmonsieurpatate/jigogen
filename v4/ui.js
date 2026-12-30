// Les éléments communs de l'application. Un élément = un seul code : tous les écrans passent par ici.
// Leur apparence est dans controles.css.
(() => {
  const esc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = nom => `<span class="jg-icon"><i data-lucide="${nom}" aria-hidden="true"></i></span>`;
  const type = attrs => (/\btype=/.test(attrs) ? '' : 'type="button" ');

  /** sorte : true = action principale, 'danger' = suppression. */
  const bouton = (texte, icone, attrs = '', sorte = false) =>
    `<button ${type(attrs)}class="${sorte === true ? 'jg-primary' : sorte === 'danger' ? 'jg-button danger' : 'jg-button'}" ${attrs}>${I(icone)}<span>${esc(texte)}</span></button>`;

  /** Un bouton carré : une icône seule, avec son nom pour la lecture d'écran. */
  const icone = (nom, image, attrs = '') =>
    `<button type="button" class="jg-iconbtn" aria-label="${esc(nom)}" title="${esc(nom)}" ${attrs}>${I(image)}</button>`;

  /**
   * La fenêtre : titre et croix, contenu, actions en bas.
   * fermer = l'attribut qui ferme ; formulaire = l'attribut du <form> (sans lui, pas de formulaire).
   */
  const fenetre = ({ titre, corps, actions, fermer, formulaire = '', large = false }) => {
    const balise = formulaire ? 'form' : 'div';
    return `<div class="jg-modal-back"><${balise} class="jg-modal${large ? ' large' : ''}" ${formulaire} role="dialog" aria-modal="true" aria-label="${esc(titre)}">
      <header><h2>${esc(titre)}</h2>${icone('Fermer', 'x', fermer)}</header><div class="jg-modal-corps">${corps}</div><footer class="jg-modal-actions">${actions}</footer></${balise}></div>`;
  };

  window.V4ui = { esc, I, bouton, icone, fenetre };
})();
