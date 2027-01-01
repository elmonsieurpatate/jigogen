/** Le panneau « Tri et filtres » ; `vue` garde les choix, `change` redessine la liste. */
import { CHAMPS, operateurs, sansValeur } from '../filtres.js';
import { actionUI, aide, bouton, champ, liste, rond } from '../components/ui/composants.js';

const NOMS = Object.entries(CHAMPS).map(([v, c]) => [v, c.nom]);
const SENS = [['0', '↑ Crois.'], ['1', '↓ Décr.']];
const COMBINAISONS = [['0', 'Répondre à tous les filtres'], ['1', 'Répondre à au moins un']];
const nouvelle = () => ({ champ: 'nom', op: 'contient', v: '' });

function saisie(c, i) {
  if (sansValeur(c.op)) return '';
  const { type, options } = CHAMPS[c.champ];
  const attrs = cle => `data-cond="${i}" data-quoi="${cle}"`;
  if (type === 'liste') return liste('v', '', [['', 'Choisir…'], ...options], c.v, `${attrs('v')} aria-label="Valeur"`);
  const un = (cle, texte) => champ(cle, '', c[cle] ?? '', `${attrs(cle)} placeholder="${texte}" aria-label="${texte}"${type === 'texte' ? ' autocomplete="off"' : ' type="number" inputmode="numeric"'}`);
  const exemple = type === 'annee' ? 'ex. 1900' : 'Valeur';
  return c.op === 'entre' ? `<div class="deux">${un('v', exemple)}${un('v2', 'et…')}</div>` : un('v', exemple);
}

export function panneau(vue) {
  const tris = vue.tris.map((t, i) => `<div class="rang">${liste('champ', '', NOMS, t.champ, `data-tri="${i}" aria-label="Critère de tri"`)}${
    liste('desc', '', SENS, t.desc ? '1' : '0', `data-tri="${i}" aria-label="Sens du tri"`)}${rond('fermer', 'Retirer ce tri', `data-moins-tri="${i}"`)}</div>`).join('');
  const conditions = vue.conditions.map((c, i) => `<div class="condition"><div class="rang">${
    liste('champ', '', NOMS, c.champ, `data-cond="${i}" data-quoi="champ" aria-label="Champ"`)}${
    liste('op', '', operateurs(c.champ), c.op, `data-cond="${i}" data-quoi="op" aria-label="Opérateur"`)}${
    rond('fermer', 'Retirer ce filtre', `data-moins-cond="${i}"`)}</div>${saisie(c, i)}</div>`).join('');
  return `${aide('Trier, dans cet ordre')}${tris}${bouton('＋ Ajouter un tri', { genre: 'doux', attrs: 'data-plus-tri' })}${aide('Filtrer')}${
    vue.conditions.length > 1 ? liste('unSeul', '', COMBINAISONS, vue.unSeul ? '1' : '0', 'aria-label="Combinaison des filtres"') : ''}${conditions}
    <div class="outils">${bouton('＋ Ajouter un filtre', { genre: 'doux', attrs: 'data-plus-cond' })}${actionUI(`Tout réinitialiser`, `class="lien" data-effacer`)}</div>`;
}

export const vierge = () => ({ tris: [{ champ: 'nom', desc: false }, { champ: 'prenom', desc: false }], conditions: [], unSeul: false });

export function brancherPanneau(zone, vue, change) {
  const refaire = () => { zone.innerHTML = panneau(vue); change(); };
  zone.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-plus-tri')) vue.tris.push({ champ: 'naissance', desc: false });
    else if (b.hasAttribute('data-plus-cond')) vue.conditions.push(nouvelle());
    else if (b.dataset.moinsTri) vue.tris.splice(Number(b.dataset.moinsTri), 1);
    else if (b.dataset.moinsCond) vue.conditions.splice(Number(b.dataset.moinsCond), 1);
    else if (b.hasAttribute('data-effacer')) Object.assign(vue, vierge());
    else return;
    refaire();
  };
  zone.onchange = e => {
    const { name, value, dataset } = e.target;
    if (name === 'unSeul') vue.unSeul = value === '1';
    else if (dataset.tri) vue.tris[dataset.tri][name] = name === 'desc' ? value === '1' : value;
    else if (dataset.quoi === 'champ') vue.conditions[dataset.cond] = { champ: value, op: operateurs(value)[0][0], v: '' };
    else if (dataset.quoi === 'op') vue.conditions[dataset.cond].op = value;
    else if (e.target.tagName === 'SELECT') vue.conditions[dataset.cond].v = value;
    else return;                           // la saisie libre suit « input »
    refaire();
  };
  // pendant la frappe, seule la liste change : le clavier reste en place
  zone.oninput = e => {
    const { dataset, value } = e.target;
    if (e.target.tagName !== 'INPUT') return;
    vue.conditions[dataset.cond][dataset.quoi] = value;
    change();
  };
  zone.innerHTML = panneau(vue);
}
