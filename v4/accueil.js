/* L'accueil : les chiffres de l'arbre, les naissances dans le temps, ce qu'il reste à faire. */
window.V4accueil = (() => {
  const { esc, I, bouton } = V4ui;

  const chiffre = (image, teinte, nom, valeur, note) => `<div class="jg-metric"><div class="jg-metric-icon ${teinte}">${I(image)}</div><div><div class="jg-metric-label">${nom}</div><div class="jg-metric-number">${valeur}</div><div class="jg-metric-note">${note}</div></div></div>`;
  const bloc = (nom, contenu, lien = '') => `<section class="jg-panel"><div class="jg-panel-title">${nom}${lien}</div>${contenu}</section>`;
  const voir = (nom, page) => `<button type="button" class="jg-link" data-page="${page}">${nom} ${I('arrow-right')}</button>`;
  const raccourci = (texte, image, teinte, page) => `<button type="button" data-page="${page}"><span class="jg-tiny-icon ${teinte}">${I(image)}</span> ${texte} ${I('chevron-right')}</button>`;

  function naissances() {
    const haut = Math.max(1, ...V4.barres), periode = i => V4.debut + i * 20;
    return `<div class="jg-chart-content">
      <div class="jg-chart-meta"><span>Naissances par période de 20 ans</span><b>${V4.stats.debut}–${V4.stats.fin}</b></div>
      <div class="jg-chart" role="img" aria-label="Naissances par période de vingt ans">${V4.barres.map((n, i) => `<div class="jg-bar-col"><div class="jg-bar" style="height:${(n / haut) * 100}%" title="${periode(i)} : ${n} naissance(s)"></div></div>`).join('')}</div>
      <div class="jg-chart-labels">${V4.barres.map((_, i) => `<span>${periode(i)}</span>`).join('')}</div></div>`;
  }

  const aFaire = () => `<div class="jg-tasks">${V4.afaire.map(x => `<button type="button" class="jg-row-item" data-page="tasks"><span class="jg-tiny-icon orange">${I('list-todo')}</span><span class="jg-row-copy">${esc(x.titre)}<small>${esc(x.qui)}</small></span>${I('chevron-right')}</button>`).join('')}</div>`;
  const recents = () => `<div class="jg-recent">${V4.recents.map(r => `<button type="button" class="jg-row-item" data-person="${r.i}"><span class="jg-person-avatar ${r.teinte}">${esc(r.initiales)}</span><span class="jg-row-copy">${esc(r.nom)}<small>Fiche individuelle</small></span>${I('chevron-right')}</button>`).join('')}</div>`;

  return {
    page: () => `${V4coque.entete('Vue d’ensemble', `Votre recherche généalogique · ${esc(V4.famille)}`, bouton('Ouvrir l’arbre', 'network', 'data-page="tree"'))}
      <div class="jg-metrics">
        ${chiffre('users-round', 'blue', 'Personnes', V4.stats.personnes, 'dans l’arbre')}
        ${chiffre('network', 'purple', 'Générations', V4.stats.generations, `de ${V4.stats.debut} à ${V4.stats.fin}`)}
        ${chiffre('book-open', 'green', 'Sources', V4.stats.sources, 'citations')}
        ${chiffre('shield-check', 'orange', 'À vérifier', V4.stats.verifier, 'fiches à contrôler')}
      </div>
      <div class="jg-dashboard-grid">
        ${bloc('Votre famille dans le temps', naissances())}
        ${bloc('À faire ensuite', aFaire(), voir('Tout voir', 'tasks'))}
        ${bloc('Ajouts récents', recents(), voir('Personnes', 'persons'))}
        ${bloc('Continuer à travailler', `<div class="jg-quick">${raccourci('Classer les documents', 'image', 'purple', 'media')}${raccourci('Reprendre les recherches', 'folder-search', 'orange', 'research')}${raccourci('Vérifier les données', 'shield-check', 'green', 'quality')}</div>`)}
      </div>`,
  };
})();
