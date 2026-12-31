/* Les listes : familles, sources, qualité des données, et les actes (en galerie ou en tableau). */
window.V4listes = (() => {
  const { esc, I, bouton, icone } = V4ui;
  const COLONNES = ['Intitulé', 'Date', 'Type', 'Lieu', 'État'];
  const PAGES = {
    families: { legende: 'Les couples de votre arbre.', image: 'heart-handshake', lignes: () => V4.tables.families, colonnes: COLONNES },
    sources: { legende: 'Les sources citées dans les fiches.', image: 'book-open', lignes: () => V4.tables.sources, colonnes: COLONNES },
    quality: { legende: 'Les incohérences et les fiches à prouver.', image: 'shield-check', lignes: () => V4.tables.quality, colonnes: COLONNES },
    acts: { legende: 'Registres, actes et pièces justificatives.', image: 'file-text', lignes: () => V4.actes, colonnes: ['Intitulé de l’acte', 'Année', 'Type', 'Lieu', 'Pièce'] },
  };
  const TYPES_D_ACTE = ['Tous', 'Naissance', 'Mariage', 'Décès'];

  const memoire = {
    lire: () => { try { return localStorage.getItem('v4-actes') || 'galerie'; } catch { return 'galerie'; } },
    garder: v => { try { localStorage.setItem('v4-actes', v); } catch { /* navigation privée */ } },
  };
  let affichage = memoire.lire();
  let saisie = '', type = 'Tous', triee = false;
  let montrees = [];          // les lignes à l'écran, dans l'ordre : un bouton désigne la sienne par son rang

  const teinte = v => (v === 'Image' || v === 'Documenté' || v === 'Naissance' ? 'green' : v === 'Mariage' ? 'purple' : 'orange');

  function intitule(ligne, rang, page) {
    const [texte, , , , , lien] = ligne;
    const contenu = `${I(PAGES[page].image)} ${esc(texte)}`;
    if (lien?.startsWith('fiche:')) return `<button type="button" class="doc-title" data-person="${lien.slice(6)}">${contenu}</button>`;
    if (page === 'acts') return `<button type="button" class="doc-title" data-acte="${rang}">${contenu}</button>`;
    return lien ? `<a class="doc-title" href="${esc(lien)}">${contenu}</a>` : contenu;
  }

  const tableau = page => `<div class="jg-table-wrap"><table class="jg-table">
    <thead><tr>${PAGES[page].colonnes.map(c => `<th>${c}</th>`).join('')}</tr></thead>
    <tbody>${montrees.map((r, i) => `<tr><td>${intitule(r, i, page)}</td><td>${esc(r[1])}</td><td>${page === 'acts' ? `<span class="jg-status ${teinte(r[2])}">${esc(r[2])}</span>` : esc(r[2])}</td><td>${esc(r[3])}</td><td><span class="jg-status ${teinte(r[4])}">${esc(r[4])}</span></td></tr>`).join('')}</tbody></table></div>`;

  /* La vignette d'un acte : sa première image, ou la première page de son PDF (vignettes.js). */
  function vignette(acte, rang) {
    const pieces = acte[6], image = pieces.find(v => !v.pdf);
    const pdf = !image && pieces.length ? `data-pdf="${esc(pieces[0].src)}"` : '';
    const contenu = image ? `<img src="${esc(image.src)}" alt="" loading="lazy">` : I(pieces.length ? 'file-pdf' : 'book-open');
    return `<button type="button" class="v4-piece" data-acte="${rang}"><span class="v4-image" ${pdf}>${contenu}</span><b>${esc(acte[0])}</b><small>${esc(acte[1])} · ${esc(acte[2])}</small></button>`;
  }

  function page(nom) {
    const { legende, lignes } = PAGES[nom];
    const actes = nom === 'acts', galerie = actes && affichage === 'galerie';
    montrees = lignes().filter(r => V4contient(r.slice(0, 5).join(' '), saisie) && (!actes || type === 'Tous' || r[2] === type));
    if (triee) montrees.sort((a, b) => a[0].localeCompare(b[0], 'fr'));
    const outils = `<div class="jg-toolbar-group"><label class="jg-input">${I('search')}<input type="search" name="q" autocomplete="off" enterkeyhint="search" data-recherche="liste" aria-label="Rechercher" placeholder="Rechercher…" value="${esc(saisie)}"></label>${actes ? bouton(type === 'Tous' ? 'Tous les types' : type, 'filter', 'data-type-acte') : ''}</div>
      <div class="jg-toolbar-group">${icone('Trier par intitulé', 'arrow-down-up', `data-trier aria-pressed="${triee}"`)}</div>`;
    const bascule = actes ? bouton(galerie ? 'Liste' : 'Galerie', galerie ? 'list' : 'image', `data-actes="${galerie ? 'liste' : 'galerie'}"`) : '';
    return `${V4coque.entete(V4coque.titre(nom), legende, bascule)}
      <div class="jg-panel"><div class="jg-toolbar">${outils}</div><div data-resultats>
        ${galerie ? `<div class="v4-galerie">${montrees.map(vignette).join('')}</div>` : tableau(nom)}
        ${montrees.length ? '' : '<div class="jg-empty">Aucun résultat.</div>'}
        <div class="jg-table-count">${montrees.length} élément(s)</div></div></div>`;
  }

  /* Un acte : ses pièces en grand (et, à la suite, celles des actes voisins) ; sans pièce, l'ancienne fiche. */
  function ouvrirActe(rang) {
    const acte = montrees[rang];
    if (!acte[6].length) { location.href = acte[5]; return; }
    const pieces = montrees.flatMap(r => r[6].map(v => ({ ...v, titre: r[0], sous: `${r[1]} · ${r[2]}`, acte: r })));
    V4galerie.ouvrir(pieces, pieces.findIndex(p => p.acte === acte));
  }

  return {
    a: nom => nom in PAGES,
    page,
    oublier() { saisie = ''; type = 'Tous'; },
    chercher(texte) { saisie = texte; },
    /** Un bouton des listes ? Vrai s'il faut redessiner. */
    clic(b) {
      if (b.dataset.acte !== undefined) { ouvrirActe(Number(b.dataset.acte)); return false; }
      if (b.dataset.actes) { affichage = b.dataset.actes; memoire.garder(affichage); }
      else if (b.hasAttribute('data-type-acte')) type = TYPES_D_ACTE[(TYPES_D_ACTE.indexOf(type) + 1) % TYPES_D_ACTE.length];
      else if (b.hasAttribute('data-trier')) triee = !triee;
      else return false;
      return true;
    },
  };
})();
