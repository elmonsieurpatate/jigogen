/* Ce que la maquette n'avait pas : le vrai arbre et la vraie carte, à la place de ses tableaux. */
window.V4cadres = (() => {
  const cadres = {};
  const base = document.currentScript.src;
  let cherche = '', gardee = null;
  function placer(cadre, zone) {
    const r=zone.getBoundingClientRect(),dock=document.getElementById('jigo-mobile-dock')?.getBoundingClientRect();
    // Le navigateur et ses polices peuvent changer la hauteur des onglets.
    // La vraie position du dock est la limite, pas une constante en pixels.
    const hauteur=dock?.height?Math.max(0,Math.min(r.height,dock.top-r.top)):Math.max(360,r.height);
    Object.assign(cadre.style,{top:`${r.top+scrollY}px`,left:`${r.left}px`,width:`${r.width}px`,height:`${hauteur}px`});
  }
  function creer(vue) {            // créé une fois : l'arbre garde sa place quand on revient
    const gestion = vue.startsWith('gestion-');
    let src = gestion ? `ecran.html?vue=gestion&page=${vue.slice(8)}` : `ecran.html?vue=${vue}${vue === 'arbre' && cherche ? `&localiser=${encodeURIComponent(cherche)}` : ''}`;
    const lien = new URLSearchParams(location.search).get('lien');
    if(lien)src += '&lien='+encodeURIComponent(lien);
    const arbre=new URLSearchParams(location.search).get('arbre');
    if(arbre&&!lien)src+='&arbre='+encodeURIComponent(arbre);
    if (vue === 'arbre') cherche = '';
    const title = { arbre: 'Arbre familial', carte: 'Carte des lieux', parente: 'Calcul de parenté' }[vue] ?? 'Gestion';
    const cadre = Object.assign(document.createElement('iframe'), { className: 'v4-cadre', id: `v4-${vue}`, title, src: new URL(src, base).href });
    document.body.append(cadre);
    return cadre;
  }
  const teinter = cadre => cadre.contentWindow.postMessage({ theme: window.theme.choix() }, location.origin);
  addEventListener('storage', () => { window.theme.choisir(window.theme.choix()); Object.values(cadres).forEach(teinter); });
  // Les cadres de même origine appartiennent à cette application.
  // La navigation directe évite les messages retardés après un dialogue WebKit.
  function ouvrirDepuisCadre(cadre,id,tab){
    if(!Object.values(cadres).includes(cadre)||cadre.style.visibility!=='visible')return false;
    const i=V4.ids.indexOf(id);
    if(i<0)return false;
    window.V4ouvrir(i,['profile','family','timeline','sources','media'].includes(tab)?tab:'profile');
    return true;
  }
  window.V4ouvrirDepuisCadre=ouvrirDepuisCadre;
  addEventListener('message', e => {
    if(e.origin!==location.origin||!e.data||typeof e.data!=='object')return;
    const cadre=Object.values(cadres).find(c=>c.contentWindow===e.source);
    if(!cadre)return;
    if(e.data.sessionTerminee===true){window.V4sessionTerminee?.();return;}
    if(e.data.fenetres!==undefined){cadre.dataset.fenetres=String(Math.max(0,Number(e.data.fenetres)||0));return;}
    if(cadre.style.visibility!=='visible')return;
    if(e.data.fiche)ouvrirDepuisCadre(cadre,e.data.fiche,e.data.tab);
    if (e.data.page) window.V4aller(e.data.page);
    // un réglage a changé (logo, « moi », import…) : on relit, sans fermer l'écran qui l'a fait
    if (e.data.relu) { gardee = e.source; V4relire().then(() => window.V4redessiner()).catch(e=>{window.alert('Impossible de relire les données : '+e.message);}).finally(() => { gardee = null; }); }
  });
  addEventListener('resize', () => { const z = document.querySelector('[data-v4-cadre]'); if (z && cadres[z.dataset.v4Cadre]) placer(cadres[z.dataset.v4Cadre], z); });
  // après une écriture, l'arbre et la carte seront redessinés à la prochaine visite
  addEventListener('v4-relu', () => { for (const [vue, c] of Object.entries(cadres)) { if (c.contentWindow === gardee) continue; c.remove(); delete cadres[vue]; } });
  return {
    /** Le prochain affichage de l'arbre se centre sur cette personne. */
    fermerFenetre(){const c=Object.values(cadres).find(c=>c.style.visibility==='visible'&&Number(c.dataset.fenetres)>0);if(!c)return false;c.contentWindow.postMessage({fermerFenetre:true},location.origin);return true;},
    vider(){for(const [vue,c] of Object.entries(cadres)){c.remove();delete cadres[vue];}},
    localiser(id) { cherche = id; cadres.arbre?.remove(); delete cadres.arbre; },
    theme: () => Object.values(cadres).forEach(teinter),
    apres(app) {
      const zone = app.querySelector('[data-v4-cadre]');
      for (const c of Object.values(cadres)){if(c.style.visibility==='visible'&&(!zone||c.id!==`v4-${zone.dataset.v4Cadre}`))c.contentWindow.postMessage({masquer:true},location.origin);c.style.visibility='hidden';}
      if (!zone) return;
      const vue = zone.dataset.v4Cadre, cadre = cadres[vue] ??= creer(vue);
      cadre.style.visibility = 'visible';
      placer(cadre, zone);
    },
  };
})();
