/** Les favoris de l'ancienne interface restent valides après la promotion V4. */
export function migrerAdresse(url, racine) {
  const cible = new URL(url);
  if (!cible.hash || new URLSearchParams(cible.hash.slice(1)).has('p')) return null;
  const [section, ...suite] = cible.hash.slice(1).split('/');
  let quoi;
  try { quoi = decodeURIComponent(suite.join('/')); } catch { return null; }
  const pages = {
    ensemble:'home', arbre:'tree', carte:'places', personnes:'persons', biblio:'media',
    notes:'notes', sauvegardes:'backup', sauvegarde:'backup', exporter:'import', importer:'import',
    rattacher:'import', qualite:'quality', partage:'share', compte:'account', reglages:'account',
    membres:'admin', arbres:'admin', acces:'admin', vues:'admin', dot:'admin'
  };
  if (section === 'connexion') {
    cible.hash = '';
    cible.searchParams.set('connexion','1');
    return { url:cible, legacy:false };
  }
  if (!Object.hasOwn(pages,section)) return null;
  let params = new URLSearchParams({p:pages[section]});
  const personne = /^(?:fiche:)?(@I[^@]+@)$/.exec(quoi);
  if(personne) params = new URLSearchParams({p:'persons',q:personne[1],t:'profile'});
  else if(section==='personnes'&&quoi==='nouveau')params.set('nouveau','1');
  else if(quoi) {
    // L'ancienne adresse décrit un document, un dossier ou un sous-écran
    // sans équivalent direct. La conserver exactement dans l'ancienne vue.
    const historique = new URL('legacy.html',racine);
    historique.search = cible.search;
    historique.hash = cible.hash;
    return {url:historique,legacy:true};
  }
  cible.hash=params;
  return {url:cible,legacy:false};
}
