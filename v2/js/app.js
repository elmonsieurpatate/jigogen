/** Maquettes v2 : navigation, recherche globale, choix de direction et de thème. */
import { etat, lireTout } from './donnees.js';
import { ecranDocuments } from './ecrans/documents.js';
import { ecranNotes } from './ecrans/notes.js';
import { ecranPersonnes } from './ecrans/personnes.js';
import { bouton, esc, fermerFeuille, icone, ouvrirFeuille, plier, rang, rond } from './ui.js';

const ECRANS = { documents: ['Documents', 'files', ecranDocuments], personnes: ['Personnes', 'users', ecranPersonnes], notes: ['Notes', 'notebook-pen', ecranNotes] };
const DIRECTIONS = { a: 'A · Atelier', b: 'B · Carnet', c: 'C · Natif' };
const page = document.getElementById('page'), nav = document.getElementById('nav');

function adresse() {
  const [s, ...reste] = location.hash.slice(1).split('/');
  return [ECRANS[s] ? s : 'documents', decodeURIComponent(reste.join('/'))];
}
const aller = (s, quoi = '') => { location.hash = quoi ? `${s}/${encodeURIComponent(quoi)}` : s; };

function dessinerNav(section) {
  nav.innerHTML = `<a class="marque" href="../" aria-label="Jigo Tree, application actuelle"><img src="../img/favicon.png" alt=""><span>Jigo Tree</span></a>
    <button type="button" data-chercher>${icone('search')}<span>Chercher</span></button>
    <a href="../#arbre">${icone('network')}<span>Arbre</span></a>
    ${Object.entries(ECRANS).map(([id, [nom, ico]]) => `<a href="#${id}"${id === section ? ' aria-current="page"' : ''}>${icone(ico)}<span>${nom}</span></a>`).join('')}
    <button type="button" class="fin" data-plus>${icone('ellipsis')}<span>Maquette</span></button>`;
}

function montrer() {
  const [s, quoi] = adresse();
  page.onclick = page.oninput = null;
  dessinerNav(s);
  ECRANS[s][2](page, { quoi, aller });
  if (matchMedia('(max-width:899px)').matches || window.apparence.da() === 'b') scrollTo(0, 0);
}

/** Une seule recherche pour tout : personnes et documents. */
function chercher() {
  document.getElementById('feuille').dataset.haut = '1';        // le clavier du téléphone couvre le bas
  ouvrirFeuille(`<header><input class="input" type="search" placeholder="Personne, document, commune…" aria-label="Recherche globale">${rond('x', 'Fermer', 'data-fermer')}</header><section class="liste"><p class="vide">Tapez au moins deux lettres.</p></section>`, f => {
    const champ = f.querySelector('input'), sortie = f.querySelector('section');
    champ.oninput = () => {
      const mot = plier(champ.value.trim());
      if (mot.length < 2) return;
      const gens = [...etat.arbre.personnes.values()].filter(p => plier(`${p.nom} ${p.variantes}`).includes(mot)).slice(0, 8);
      const docs = etat.documents.filter(d => plier(`${d.titre} ${d.commune} ${d.annee ?? ''}`).includes(mot)).slice(0, 8);
      sortie.innerHTML = gens.map(p => rang({ titre: p.nom, detail: p.dates.filter(Boolean).join(' – '), avant: icone('user'), attrs: `data-va="personnes" data-id="${esc(p.id)}"` })).join('')
        + docs.map(d => rang({ titre: d.titre, detail: [d.annee, d.commune].filter(Boolean).join(' · '), avant: icone('file-text'), attrs: `data-va="documents" data-id="${esc(d.cle)}"` })).join('')
        || '<p class="vide">Rien ne correspond.</p>';
    };
    sortie.onclick = e => { const b = e.target.closest('[data-va]'); if (b) { fermerFeuille(); aller(b.dataset.va, b.dataset.id); } };
    requestAnimationFrame(() => champ.focus());
  });
}

function reglages() {
  const contenu = () => `<header><h2>Maquette v2</h2>${rond('x', 'Fermer', 'data-fermer')}</header><section>
    <fieldset><legend>Direction graphique</legend>${Object.entries(DIRECTIONS).map(([k, t]) => bouton(t, { variante: window.apparence.da() === k ? 'default' : 'outline', attrs: `data-da-choix="${k}"` })).join('')}</fieldset>
    <fieldset><legend>Thème</legend>${[['0', 'Clair', 'sun'], ['1', 'Sombre', 'moon']].map(([v, t, i]) => bouton(`${icone(i)}${t}`, { variante: window.apparence.sombre() === (v === '1') ? 'default' : 'outline', attrs: `data-sombre="${v}"` })).join('')}</fieldset>
    <p class="discret">Lecture seule : ces écrans montrent vos données sans rien modifier. « Modifier » ouvre l’application actuelle.</p>
    <a class="btn" data-variant="outline" href="../">Revenir à l’application</a></section>`;
  delete document.getElementById('feuille').dataset.haut;
  ouvrirFeuille(contenu(), f => {
    f.addEventListener('click', e => {
      const b = e.target.closest('[data-da-choix],[data-sombre]');
      if (!b) return;
      window.apparence.choisir(b.dataset.daChoix ?? window.apparence.da(), b.dataset.sombre ? b.dataset.sombre === '1' : window.apparence.sombre());
      f.innerHTML = contenu();
      montrer();
    });
  });
}

nav.addEventListener('click', e => {
  if (e.target.closest('[data-chercher]')) chercher();
  else if (e.target.closest('[data-plus]')) reglages();
});
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); chercher(); } });
addEventListener('hashchange', montrer);

lireTout().then(() => {
  if (etat.arbre) { montrer(); return; }
  page.innerHTML = '<p class="vide">Connectez-vous d’abord dans <a href="../">l’application</a>, puis revenez ici.</p>';
}).catch(() => { page.innerHTML = '<p class="vide">Connectez-vous d’abord dans <a href="../">l’application</a>, puis revenez ici.</p>'; });
