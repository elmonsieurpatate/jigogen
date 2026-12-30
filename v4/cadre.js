/** L'arbre, la parenté et la carte : les écrans de l'application, chacun créé une fois. */
const cadres = {};
const TITRES = { arbre: 'Arbre familial', carte: 'Carte des lieux', parente: 'Calcul de parenté' };

export const sombre = () => (document.documentElement.dataset.theme
  ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches);
export const teinter = () => {
  const theme = sombre() ? 'dark' : 'light';
  for (const c of Object.values(cadres)) c.contentWindow.postMessage({ theme }, location.origin);
};

export function montrerCadre(boite, vue) {
  boite.hidden = !vue;
  if (vue && !cadres[vue]) {
    cadres[vue] = Object.assign(document.createElement('iframe'), { title: TITRES[vue], src: `ecran.html?vue=${vue}` });
    boite.append(cadres[vue]);
  }
  for (const [nom, c] of Object.entries(cadres)) c.classList.toggle('actif', nom === vue);
}

addEventListener('message', e => {
  if (e.origin === location.origin && e.data.fiche) location.hash = `#/personne/${encodeURIComponent(e.data.fiche)}`;
});
