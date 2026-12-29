/**
 * La disposition d'un arbre, calculée une seule fois : en tâche de fond, puis
 * gardée (en mémoire et dans le navigateur) tant que le fichier ne change pas.
 * Seules des positions sont conservées, aucun nom ni date.
 */
const CLE = 'genea-dessins';
const REGLES = 11;                         // à augmenter quand le calcul change
const attentes = new Map(), enCours = new Map();
let ouvrier, numero = 0;

function empreinte(texte) {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i++) h = Math.imul(h ^ texte.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

function lire() {
  try { return JSON.parse(localStorage.getItem(CLE)) ?? {}; } catch { return {}; }
}
/** Ne garde que les dessins du fichier courant. */
function garder(cle, fichier, dessin) {
  const tous = Object.fromEntries(Object.entries(lire()).filter(([k]) => k.startsWith(fichier)));
  tous[cle] = { ...dessin, noeuds: [...dessin.noeuds] };
  try { localStorage.setItem(CLE, JSON.stringify(tous)); } catch { /* navigateur plein : on recalculera */ }
}

function demander(message) {
  if (!ouvrier) {
    ouvrier = new Worker(new URL('./travailleur.js', import.meta.url), { type: 'module' });
    ouvrier.onmessage = ({ data }) => {
      const { ok, ko } = attentes.get(data.numero);
      attentes.delete(data.numero);
      if (data.erreur) ko(new Error(data.erreur)); else ok(data.dessin);
    };
    ouvrier.onerror = () => {
      attentes.forEach(({ ko }) => ko(new Error('Le calcul de l’arbre a échoué.')));
      attentes.clear();
      ouvrier.terminate();
      ouvrier = null;
    };
  }
  return new Promise((ok, ko) => {
    attentes.set(++numero, { ok, ko });
    ouvrier.postMessage({ numero, ...message });
  });
}

export function calculer(arbre, gedcom, moi, vue) {
  const fichier = `${REGLES}.${empreinte(gedcom)}.`, cle = `${fichier}${moi}.${vue}`;
  if (!enCours.has(cle)) {
    const garde = lire()[cle];
    const travail = garde ? Promise.resolve({ ...garde, noeuds: new Map(garde.noeuds) })
      : demander({ arbre, moi, vue }).then(d => { garder(cle, fichier, d); return d; });
    enCours.set(cle, travail);
    travail.catch(() => enCours.delete(cle));
  }
  return enCours.get(cle);
}
