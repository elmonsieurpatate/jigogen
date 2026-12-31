/** Les personnes : ce qu'on sait de chacune, avec recherche, tri et filtres. */
import { annuaire } from '../annuaire.js';
import { centre, etat } from '../donnees.js';
import { complete, filtrer, NIVEAUX, trier } from '../filtres.js';
import { paginer } from '../pages.js';
import { contient, motsDe } from '../recherche.js';
import { badge, barrePages, bouton, carte, esc, ligne, recherche, rond, vide } from '../ui/composants.js';
import { avatar, vie } from '../ui/personne.js';
import { brancherPanneau, vierge } from './personnes-filtres.js';
import { viser } from './fiche.js';

const vue = { cherche: '', page: 1, ouvert: false, ...vierge() };       // gardé d'un passage à l'autre

function etiquettes(g) {
  const sur = g.surete < 0 ? badge('À documenter') : badge(NIVEAUX[g.surete], `v${g.surete}`);
  const generation = g.generation === null ? '' : badge(`Génération ${g.generation > 0 ? '+' : ''}${g.generation}`);
  return `<span class="badges">${g.p.entourage ? badge('Entourage · hors arbre') : ''}${sur}${generation}${g.sources ? badge(`${g.sources} source${g.sources > 1 ? 's' : ''}`) : ''}${g.photos ? badge(`📷 ${g.photos}`) : ''}</span>`;
}

function rangee(g) {
  const { p } = g;
  const detail = [vie(p) || 'Dates inconnues', g.age === null ? '' : `${g.age} ans`, p.metier].filter(Boolean).join(' · ');
  const lieux = [...new Set([p.naissance?.lieu, p.deces?.lieu].map(l => l?.split(',')[0]).filter(Boolean))];
  const plus = `${lieux.length ? `<small>📍 ${esc(lieux.join(' → '))}</small>` : ''}${etiquettes(g)}`;
  return `<div class="rangee">${ligne({ titre: p.nom, detail, plus, avant: avatar(p), apres: '', href: '#', attrs: `data-fiche="${esc(p.id)}"` })}${
    etat.compte ? rond('modifier', `Modifier ${p.nom}`, `data-editer="${esc(p.id)}"`) : ''}</div>`;
}

export function ecranPersonnes(zone, { ouvrir }) {
  zone.innerHTML = `<div class="tete"><div><h1>Personnes</h1><p></p></div>${etat.compte ? bouton('＋ Ajouter', { href: '#personnes/nouveau' }) : ''}</div>${
    carte(`<div class="carte-corps">${recherche('Nom, lieu, métier, année…', vue.cherche)}<details class="tri"${vue.ouvert ? ' open' : ''}><summary></summary><div></div></details></div><div class="liste"></div>`)}<div></div>`;
  const q = s => zone.querySelector(s);
  const champ = q('input'), details = q('details'), pages = zone.lastElementChild;
  const montrer = () => {
    // toujours l'arbre courant : il change après un ajout ou une suppression
    const tous = annuaire(etat.arbre, centre()), mots = motsDe(vue.cherche);
    const trouves = trier(filtrer(tous.filter(g => contient(g.texte, mots)), vue.conditions, vue.unSeul), vue.tris);
    const page = paginer(trouves, vue.page);
    const actifs = vue.conditions.filter(complete).length;
    vue.page = page.page;
    q('.tete p').textContent = `${trouves.length} sur ${tous.length} fiches`;
    q('summary').textContent = `Tri et filtres${actifs ? ` · ${actifs} filtre${actifs > 1 ? 's' : ''}` : ''}`;
    q('.liste').innerHTML = page.tranche.map(rangee).join('') || vide('Personne ne correspond.');
    pages.innerHTML = barrePages(page);
  };
  const repartir = () => { vue.page = 1; montrer(); };
  champ.addEventListener('input', () => { vue.cherche = champ.value; repartir(); });
  details.addEventListener('toggle', () => { vue.ouvert = details.open; });
  brancherPanneau(details.lastElementChild, vue, repartir);
  pages.onclick = e => {
    const b = e.target.closest('[data-page]');
    if (!b) return;
    vue.page = Number(b.dataset.page);
    montrer();
    zone.scrollIntoView();
  };
  q('.liste').onclick = e => {
    const b = e.target.closest('[data-editer]');
    if (b) { viser('modifier'); ouvrir(b.dataset.editer); }
  };
  zone.rafraichir = montrer;
  montrer();
}
