/* L'historique du navigateur suit les écrans, les fiches, les dossiers et les documents ouverts.
   La position est aussi écrite dans l'adresse : recharger ne ramène pas à l'accueil, et un lien se partage.
   Une position : { page, person, tab, folder, doc }. */
window.V4historique = (position, afficher) => {
  let suspendu = false, enRetour = false;
  const meme = (a, b) => a && b && ['page', 'person', 'tab', 'folder', 'doc'].every(k => a[k] === b[k]);

  function adresse(v) {
    if (v.page === 'home') return location.pathname + location.search;
    const q = new URLSearchParams({ p: v.page });
    if (v.person !== null) { q.set('q', V4.ids[v.person] ?? ''); q.set('t', v.tab); }
    if (v.folder !== null) q.set('f', v.folder);
    if (v.doc !== null) q.set('d', v.doc);
    return `#${q}`;
  }
  function lireAdresse() {
    const q = new URLSearchParams(location.hash.slice(1)), page = q.get('p'), i = V4.ids.indexOf(q.get('q'));
    if (!V4coque.existe(page)) return null;
    return { page, person: i < 0 ? null : i, tab: q.get('t') || 'profile', folder: q.get('f'), doc: q.get('d') };
  }
  function rejouer(v) {
    suspendu = true;
    afficher(v);
    suspendu = false;
  }

  addEventListener('popstate', e => {
    const v = lireAdresse() ?? (location.hash ? null : {page:'home',person:null,tab:'profile',folder:null,doc:null});
    enRetour = false;
    if (!v || meme(v, position())) return;
    rejouer(v);
    window.scrollTo(0, 0);
  });

  addEventListener('hashchange', () => {
    const v=lireAdresse();
    if(v&&!meme(v,position()))rejouer(v);
  });
  return {
    /** À l'ouverture : la position gardée par le navigateur, ou celle de l'adresse. */
    reprendre() {
      const v = lireAdresse();
      if (v) rejouer(v);
    },
    /** Après chaque affichage : une nouvelle position est une nouvelle étape. */
    noter() {
      if (suspendu || enRetour) return;
      const ici = position(), etat = history.state || {}, avant = etat.v4;
      if (!avant) { history.replaceState({ v4: { ...ici, n: 0 } }, '', adresse(ici)); return; }
      if (meme(avant, ici)) {
        if (avant.tab !== ici.tab) history.replaceState({ ...etat, v4: { ...avant, tab: ici.tab } }, '', adresse(ici));
        return;
      }
      // « retour » fait à la main (bouton de l'écran) : on recule au lieu d'empiler
      if (meme(avant.depuis, ici)) { enRetour = true; history.back(); return; }
      const { depuis, origine, ...nu } = avant;
      const v4 = { ...ici, n: avant.n + 1, depuis: nu };
      if (etat.couche) history.replaceState({ v4 }, '', adresse(ici));
      else history.pushState({ v4 }, '', adresse(ici));
    },
    /** Vrai s'il y a une étape d'avant à reprendre. */
    reculer() {
      if (!(history.state?.v4?.n > 0)) return false;
      history.back();
      return true;
    },
  };
};
