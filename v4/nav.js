/* Une seule règle pour toute fenêtre posée par-dessus un écran (formulaire, image en grand) :
   « retour » (Safari, geste, bouton) la ferme, et rien d'autre. */
(() => {
  const COUCHES = [['dialog[open]', '[data-fermer]'], ['.pf-modal-back', '[data-pf-cancel]'], ['.mx-modal-backdrop', '[data-mx-cancel]'], ['.jg-modal-back', '[data-sv-fermer], [data-close]']];
  const ouverte = () => COUCHES.find(([c]) => document.querySelector(c));
  let avant = false;
  new MutationObserver(() => {
    const maintenant = Boolean(ouverte());
    if (maintenant === avant) return;
    avant = maintenant;
    if (maintenant) history.pushState({ ...history.state, couche: true }, '');
    else if (history.state?.couche) history.back();
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] });
  addEventListener('popstate', () => {
    const c = ouverte();
    if (c && !history.state?.couche) { avant = false; document.querySelector(c[0]).querySelector(c[1])?.click(); }
  });
})();
