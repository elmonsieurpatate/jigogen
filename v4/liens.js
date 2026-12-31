/* Partout où un nom de personne est écrit, on peut le toucher pour ouvrir sa fiche.
   Les accents ne comptent pas, et « premier prénom + nom » suffit s'il ne désigne qu'une personne. */
window.V4liens = (() => {
  // on ne touche ni à la saisie, ni à ce qui ouvre déjà autre chose (dossier, fichier, ligne de personne)
  const SAUF = 'a,button,[role="button"],[role="link"],input,textarea,select,option,[contenteditable="true"],script,style,svg,nav,.jg-sidebar,#jigo-mobile-header,.jg-menu,[data-person],[data-person-back],[data-sv-personne],.v4-lien-personne,.pf-person-cell,.pf-heading,.mx-sidebar,.mx-folder-tile,.mx-tile-name,.mx-file-name,.mx-crumb,.mx-main-toolbar,.v4-choix,.v4-pastilles,.jg-modal,form';
  const plat = s => Array.from(s, c => (c.length > 1 ? '_'.repeat(c.length) : c.normalize('NFD')[0].toLowerCase())).join('');
  const motsDe = t => [...plat(t).matchAll(/[a-z0-9]+/g)].map(m => ({ mot: m[0], de: m.index, a: m.index + m[0].length }));

  let index = null, compte = 0, plusLong = 0;
  addEventListener('v4-relu', () => { index = null; });
  function noms() {
    if (index && compte === V4.personnes.length) return index;
    index = new Map(); compte = V4.personnes.length; plusLong = 0;
    const courts = new Map();
    const ajouter = (carte, mots, i) => { if (mots.length < 2) return; const cle = mots.join(' '); carte.set(cle, [...new Set([...(carte.get(cle) ?? []), i])]); plusLong = Math.max(plusLong, mots.length); };
    V4.personnes.forEach((p, i) => {
      const prenoms = motsDe(p.first).map(m => m.mot), nom = motsDe(p.last).map(m => m.mot);
      if (!prenoms.length || !nom.length) return;
      ajouter(index, [...prenoms, ...nom], i);
      ajouter(courts, [prenoms[0], ...nom], i);
    });
    for (const [cle, qui] of courts) if (!index.has(cle)) index.set(cle, qui);
    return index;
  }

  /** Les noms trouvés dans un texte : [{ de, a, qui: [rangs] }] */
  function trouver(texte) {
    const carte = noms(), mots = motsDe(texte), trouves = [];
    for (let i = 0; i < mots.length; i++) {
      for (let n = Math.min(plusLong, mots.length - i); n >= 2; n--) {
        const suite = mots.slice(i, i + n);
        // un nom ne traverse ni une ponctuation ni un tiret long
        if (suite.some((m, k) => k && !/^[\s'’-]+$/.test(texte.slice(suite[k - 1].a, m.de)))) continue;
        const qui = carte.get(suite.map(m => m.mot).join(' '));
        if (qui) { trouves.push({ de: suite[0].de, a: suite[n - 1].a, qui }); i += n - 1; break; }
      }
    }
    return trouves;
  }

  function lier(noeud) {
    const courante = window.V4courante?.();
    const trouves = trouver(noeud.data).filter(t => !(t.qui.length === 1 && t.qui[0] === courante));
    if (!trouves.length) return;
    const bloc = document.createDocumentFragment();
    let fin = 0;
    for (const t of trouves) {
      const lien = document.createElement('span');
      lien.className = 'v4-lien-personne';
      lien.setAttribute('role', 'link');
      lien.tabIndex = 0;
      lien.dataset.qui = t.qui.join(',');
      lien.textContent = noeud.data.slice(t.de, t.a);
      bloc.append(noeud.data.slice(fin, t.de), lien);
      fin = t.a;
    }
    bloc.append(noeud.data.slice(fin));
    noeud.replaceWith(bloc);
  }

  function passer() {
    if (!window.V4?.personnes) return;
    for (const racine of document.querySelectorAll('#page, dialog[open]')) {
      const parcours = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, { acceptNode: n => (n.data.trim().length > 4 && !n.parentElement.closest(SAUF) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
      const noeuds = [];
      while (parcours.nextNode()) noeuds.push(parcours.currentNode);
      noeuds.forEach(lier);
    }
  }
  let prevu = false;
  new MutationObserver(() => {
    if (prevu) return;
    prevu = true;
    queueMicrotask(() => { prevu = false; passer(); });
  }).observe(document.body, { childList: true, subtree: true });

  function ouvrir(rang) {
    document.querySelector('.v4-homonymes')?.remove();
    document.querySelector('dialog[open] [data-fermer]')?.click();
    window.V4personne(rang);
  }
  /** Deux personnes du même nom : on demande laquelle. */
  function choisir(rangs) {
    const boite = document.createElement('dialog');
    boite.className = 'v4-homonymes';
    const annee = p => /\d{4}/.exec(p.events.find(e => e.type === 'Naissance')?.date ?? '')?.[0] ?? '?';
    for (const i of rangs) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = `${V4.personnes[i].first} ${V4.personnes[i].last} (né·e en ${annee(V4.personnes[i])})`;
      b.onclick = () => { boite.close(); ouvrir(i); };
      boite.append(b);
    }
    boite.addEventListener('close', () => boite.remove());
    boite.addEventListener('click', e => e.target === boite && boite.close());
    document.getElementById('jigo').append(boite);
    boite.showModal();
  }

  // avant tout le monde : toucher le nom n'ouvre pas la ligne qui le contient
  addEventListener('click', e => {
    const lien = e.target.closest?.('.v4-lien-personne');
    if (!lien) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const rangs = lien.dataset.qui.split(',').map(Number);
    if (rangs.length === 1) ouvrir(rangs[0]); else choisir(rangs);
  }, true);
  addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('.v4-lien-personne')) e.target.click(); });

  passer();
  return { trouver };
})();
