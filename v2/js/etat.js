/** Ce que la maquette retient pendant la visite (rien n'est envoyé nulle part). */
export const etat = {
  role: 'admin',            // admin | membre | visiteur
  arbre: 'kerlann',
  replie: localStorage.getItem('replie') === '1',
  groupesFermes: new Set(['Administration']),
  theme: localStorage.getItem('theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair'),
  q: '',
  vue: '',                  // l'onglet de la page courante
  apercu: '',
};
export const ARBRES = [['kerlann', 'Famille Kerlann', 'Mon arbre · 13 personnes'], ['lucie', 'Arbre de Lucie', 'Partagé avec moi · lecture'], ['famille', 'Arbre commun', 'Ouvert par mot d’accès']];
export const nomArbre = () => ARBRES.find(a => a[0] === etat.arbre)[1];
