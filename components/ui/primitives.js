/* Construction des éléments partagés. Les attributs sont du HTML fourni par
   l'appelant, les valeurs saisies passent par esc. Le thème définit l'apparence. */
(() => {
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  // Garder les classes métier (position, action, état) et ajouter un seul
  // marqueur de composant. Aucun rôle métier et aucun data-* n'est réécrit.
  const classes = (attrs, nom) => {
    const source = String(attrs ?? '').trim();
    // Ne jamais prendre class= au milieu d'un title ou d'une valeur échappée.
    const attrsRe = /([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g;
    const match = [...source.matchAll(attrsRe)].find(a => a[1] === 'class');
    if (!match) return `class="${nom}"${source ? ' ' + source : ''}`;
    const existantes = match[2] ?? match[3] ?? match[4] ?? '';
    return source.slice(0, match.index) + `class="${nom}${existantes ? ' ' + existantes : ''}"` + source.slice(match.index + match[0].length);
  };
  const element = (tag, attrs, corps, classe) => `<${tag} ${classes(attrs, classe)}>${corps}</${tag}>`;
  const button = (attrs, corps) => element('button', attrs, corps, 'ui-button');
  const buttonNode = (texte, classe = '') => Object.assign(document.createElement('button'), {
    type:'button', className:['ui-button',classe].filter(Boolean).join(' '), textContent:texte
  });
  const input = attrs => `<input ${classes(attrs, 'ui-field')}>`;
  const select = (attrs, corps) => element('select', attrs, corps, 'ui-field');
  const textarea = (attrs, corps) => element('textarea', attrs, corps, 'ui-field');
  const label = (attrs, corps) => element('label', attrs, corps, 'ui-label');
  const form = (attrs, corps) => element('form', attrs, corps, 'ui-form');
  const choices = (options, selected) => options.map(o => {
    const [value, texte] = Array.isArray(o) ? o : [o, o];
    return `<option value="${esc(value)}"${String(value) === String(selected) ? ' selected' : ''}>${esc(texte)}</option>`;
  }).join('');
  const field = (texte, corps, attrs = '') => label(attrs, `<span>${esc(texte)}</span>${corps}`);
  const textField = (name, texte, value = '', attrs = '') => field(texte, input(`name="${esc(name)}" value="${esc(value)}" ${attrs}`));
  const selectField = (name, texte, options, selected, attrs = '') => field(texte, select(`name="${esc(name)}" ${attrs}`, choices(options, selected)));
  const textAreaField = (name, texte, value = '', attrs = '', labelAttrs = '') => field(texte, textarea(`name="${esc(name)}" ${attrs}`, esc(value)), labelAttrs);
  const card = (tag, attrs, corps) => element(tag, attrs, corps, 'ui-card');
  const icon = nom => `<span class="jg-icon"><i data-lucide="${esc(nom)}" aria-hidden="true"></i></span>`;
  const action = (texte, icone, attrs = '', sorte = false) => button(
    `${/\btype=/.test(attrs) ? '' : 'type="button" '}aria-label="${esc(texte)}" class="${sorte === true ? 'jg-primary' : sorte === 'danger' ? 'jg-button danger' : 'jg-button'}" ${attrs}`,
    `${icone ? icon(icone) : ''}<span>${esc(texte)}</span>`
  );
  const iconButton = (nom, image, attrs = '') => button(
    `type="button" class="jg-iconbtn" aria-label="${esc(nom)}" title="${esc(nom)}" ${attrs}`, icon(image)
  );
  // Mesures réelles du navigateur, distinctes du thème : uniquement des
  // coordonnées numériques bornées. Les propriétés de présentation sont
  // définies dans les feuilles communes, jamais dans les écrans.
  const pixels = (node, valeurs) => {
    for (const [cle, valeur] of Object.entries(valeurs)) {
      if (!Number.isFinite(valeur)) continue;
      if (!['--ui-x','--ui-y','--ui-width','--ui-height','--ui-drag','--v4-espace-visible','--v4-viewport-top'].includes(cle)) throw new Error('Mesure UI inconnue');
      node.style.setProperty(cle, `${valeur}px`);
    }
  };
  const geometry = Object.freeze({
    viewport: (node, hauteur, haut) => pixels(node, {'--v4-espace-visible':hauteur,'--v4-viewport-top':haut}),
    cadre: (node, x, y, largeur, hauteur) => pixels(node, {'--ui-x':x,'--ui-y':y,'--ui-width':largeur,'--ui-height':hauteur}),
    position: (node, x, y) => pixels(node, {'--ui-x':x,'--ui-y':y}),
    deplacement: (node, dy) => pixels(node, {'--ui-drag':dy})
  });
  const barre = (valeur, max, classe = '') => {
    const hauteur = Math.min(100, Math.max(0, 100 * Number(valeur) / Math.max(1, Number(max))));
    return `<svg class="ui-chart-bar ${esc(classe)}" viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="${100-hauteur}" width="20" height="${hauteur}" rx="2"/></svg>`;
  };
  globalThis.JigoUI = Object.freeze({esc, button, buttonNode, input, select, textarea, label, form, field, textField, selectField, textAreaField, choices, card, icon, action, iconButton, geometry, barre});
})();
