/** « Parenté » : ce qui relie deux personnes, et rien d'autre. */
import { camera } from '../arbre/camera.js';
import { carte } from '../arbre/carte.js';
import { menuCarte } from '../arbre/menu.js';
import { degre, disposerParente, parCouples, parente } from '../arbre/parente.js';
import { bibliotheque } from '../arbre/vendor.js';
import { aide, badge, esc, liste } from '../ui/composants.js';

const VERDICTS = ['Non prouvée', 'Probable', 'Prouvée'];
const SOLIDITE = ['incertaine', 'probable', 'prouvee'];
const CLE = 'genea-parente' + ':' + (new URLSearchParams(globalThis.location?.search??'').get('arbre')??'principal');

function lireChoix(arbre) {
  try {
    const c = JSON.parse(localStorage.getItem(CLE));
    if (arbre.personnes.has(c?.a) && arbre.personnes.has(c?.b)) return c;
  } catch { /* choix illisible : on repart du début */ }
  return { a: '', b: '' };
}

function selections(arbre, { a, b }) {
  const nom = p => `${p.patronyme} ${p.prenom}`.trim() || p.nom;
  const gens = [...arbre.personnes.values()].sort((x, y) => nom(x).localeCompare(nom(y), 'fr'))
    .map(p => [p.id, p.dates[0] ? `${nom(p)} (${p.dates[0]})` : nom(p)]);
  const couples = [...arbre.familles].map(([id, f]) => [id, f.conjoints.map(c => arbre.personnes.get(c)?.nom).filter(Boolean)])
    .filter(([, noms]) => noms.length === 2).map(([id, noms]) => [id, noms.join(' + ')]).sort((x, y) => x[1].localeCompare(y[1], 'fr'));
  const champ = (libelle, select) => `<label class="parente-champ">${libelle}${select}</label>`;
  return champ('Première personne', liste('a', '', [['', 'Rechercher…'], ...gens], a, 'aria-label="Première personne"'))
    + champ('Deuxième personne', liste('b', '', [['', 'Rechercher…'], ...gens], b, 'aria-label="Deuxième personne"'))
    + champ('Ou bien les deux d’un couple', liste('couple', '', [['', 'Rechercher un couple…'], ...couples], '', 'aria-label="Choisir un couple"'));
}

function resume(arbre, res) {
  const nom = id => `<a href="#" data-fiche="${esc(id)}">${esc(arbre.personnes.get(id).nom)}</a>`;
  const groupes = parCouples(arbre, res.ancetres);
  const titre = g => degre(g.na, g.nb, g.ids.length === 1);
  const detail = g => `<p><strong>${g.ids.map(nom).join(' et ')}</strong><br>${g.na} et ${g.nb} générations · ${esc(titre(g))} ${badge(VERDICTS[g.force])}</p>`;
  return `<details${innerWidth > 760 ? ' open' : ''}><summary>${esc(titre(groupes[0]).split(' · ')[0])}</summary>${groupes.map(detail).join('')}${
    res.coupe ? aide('Arbre très ramifié : tous les chemins n’ont pas été explorés.') : ''}</details>`;
}

/** `vues` : les onglets, qui restent actifs ; `ouvrir` : la fiche. */
export async function monterParente(zone, toile, arbre, { changerDeVue, redessiner, ouvrir }) {
  const d3 = await bibliotheque('d3.v7.min.js', 'd3');
  if (!toile.isConnected) return;
  toile.querySelector('.arbre-attente').remove();
  toile.insertAdjacentHTML('beforeend', '<div class="parente"><div class="parente-choix"></div><div class="parente-resume"></div></div>');
  const plan = toile.querySelector('.arbre-plan'), choix = toile.querySelector('.parente-choix'), bilan = toile.querySelector('.parente-resume');
  let { a, b } = lireChoix(arbre), cam;
  // le zoom est posé une fois ; il lit les places du moment
  const places = new Map();

  const peindre = () => {
    choix.innerHTML = selections(arbre, { a, b });
    plan.innerHTML = '';
    places.clear();
    if (!a || !b || a === b) { bilan.innerHTML = aide('Choisissez deux personnes pour voir ce qui les relie.'); return; }
    const res = parente(arbre, a, b);
    if (!res.ancetres.length) {
      bilan.innerHTML = aide('Aucun ancêtre commun dans l’arbre affiché. Cela ne prouve rien : des parents manquent peut-être.');
      return;
    }
    bilan.innerHTML = resume(arbre, res);
    bilan.onclick = e => { const lien = e.target.closest('[data-fiche]'); if (lien) { e.preventDefault(); ouvrir(lien.dataset.fiche); } };
    const dessin = disposerParente(res);
    for (const [id, p] of dessin.places) places.set(id, p);
    const cote = c => (c.size > 1 ? 'commun' : c.has('a') ? 'cote-a' : 'cote-b');
    plan.innerHTML = dessin.traits.map(t => `<path class="parente-lien ${cote(t.cotes)} ${SOLIDITE[t.force]}" d="${t.d}"/>`).join('')
      + [...places].map(([id, p]) => carte(arbre.personnes.get(id), p, `${id === a || id === b ? 'moi' : ''}${res.noeuds.get(id).ancetre ? ' ancetre' : ''}`)).join('');
    cam ??= camera(d3, toile, plan, places, a, null, () => {}, () => bilan.offsetParent.offsetTop + bilan.offsetParent.offsetHeight);
    cam.toutVoir();
  };

  choix.onchange = e => {
    const { name, value } = e.target;
    if (name === 'couple') { const f = arbre.familles.get(value); if (!f) return; [a, b] = f.conjoints; }
    else if (name === 'a') a = value; else b = value;
    localStorage.setItem(CLE, JSON.stringify({ a, b }));
    peindre();
  };
  zone.onclick = e => {
    const el = e.target.closest('[data-vue],[data-menu],[data-noeud],[data-zoom],[data-voir],[data-moi]');
    if (!el) return;
    if (el.dataset.vue) changerDeVue(e);
    else if (el.dataset.menu || el.dataset.noeud) menuCarte(el.dataset.menu || el.dataset.noeud, { x: e.clientX, y: e.clientY }, { fiche: ouvrir, redessiner });
    else if (!places.size) return;
    else if (el.dataset.zoom) cam.zoomer(Number(el.dataset.zoom));
    else if (el.hasAttribute('data-moi')) cam.surPersonne(a);
    else cam.toutVoir();
  };
  peindre();
}
