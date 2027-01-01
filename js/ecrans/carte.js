import { UI } from '../../components/ui/index.js';
import { arbreFamilial } from '../modele.js';
/** La carte des lieux : Leaflet, fonds OpenStreetMap, un rond par lieu. */
import { etat } from '../donnees.js';
import { positions } from '../geocodage.js';
import { lieuxDe } from '../lieux.js';
import { paginer } from '../pages.js';
import { barrePages, carte as surface, esc, vide } from '../ui/composants.js';

const QUOI = { naissances: 'Naissance', unions: 'Union', deces: 'Décès' };
let charge;
const leaflet = () => charge ??= new Promise((ok, ko) => {
  const adresse = nom => new URL(`../../vendor/leaflet/${nom}`, import.meta.url).href;
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: adresse('leaflet.css') }),
    Object.assign(document.createElement('script'), { src: adresse('leaflet.js'), onload: () => ok(window.L), onerror: () => { charge = null; ko(new Error('leaflet')); } }));
});

const tableau = lignes => `<table class="table"><thead><tr><th>Lieu</th><th>Naissances</th><th>Unions</th><th>Décès</th></tr></thead><tbody>${lignes}</tbody></table>`;
const ligneLieu = (l, i) => `<tr data-lieu="${i}" tabindex="0"><td>${esc(l.lieu)}</td><td>${l.naissances || 0}</td><td>${l.unions || 0}</td><td>${l.deces || 0}</td></tr>`;

const bulle = l => `<div class="bulle"><strong>${esc(l.lieu)}</strong>${l.gens.map(g =>
  UI.button(`type="button" data-fiche="${esc(g.id)}"`, `${QUOI[g.quoi]} ${g.an || ''} · ${esc(g.nom)}`)).join('')}</div>`;

export async function ecranCarte(zone) {
  const lieux = lieuxDe(arbreFamilial(etat.arbre));
  if (!lieux.length) { zone.innerHTML = vide('Aucun lieu enregistré.'); return; }
  zone.innerHTML = `<div class="tete"><div><h1>Carte des lieux</h1><p>Naissances, unions et décès</p></div></div>${`<div class="carte-page">${`<div class="carte-vue"><div class="plan"></div><p class="plan-etat">Chargement de la carte…</p></div>`}${`<div class="carte-liste"></div>`}</div>`}`;
  const colonne = zone.querySelector('.carte-liste');
  const lister = numero => {
    const page = paginer(lieux, numero);
    colonne.innerHTML = surface(tableau(page.tranche.map((l, i) => ligneLieu(l, page.debut + i)).join('')), { titre: `${lieux.length} lieux` }) + barrePages(page);
  };
  lister(1);
  const plan = zone.querySelector('.plan'), message = zone.querySelector('.plan-etat');
  let L;
  try { L = await leaflet(); } catch { message.textContent = 'La carte n’a pas pu se charger.'; return; }
  if (!plan.isConnected) return;
  const carte = L.map(plan).setView([47.9, -3.4], 8);
  zone.quitter = () => carte.remove();
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(carte);
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
  const ronds = new Map(), parNom = new Map(lieux.map(l => [l.lieu, l]));
  let bouge = false, connus = 0;
  carte.on('mousedown touchstart zoomstart', e => { if (e.originalEvent) bouge = true; });
  const cadrer = () => { if (ronds.size && !bouge) carte.fitBounds([...ronds.values()].map(r => r.getLatLng()), { padding: [30, 30], maxZoom: 11, animate: false }); };

  zone.onclick = e => {
    const b = e.target.closest('[data-lieu],[data-page]');
    if (!b) return;
    if (b.dataset.page) { lister(Number(b.dataset.page)); colonne.scrollIntoView(); return; }
    const rond = ronds.get(lieux[b.dataset.lieu].lieu);
    if (!rond) { message.textContent = 'Ce lieu n’est pas sur la carte.'; return; }
    bouge = true;
    plan.scrollIntoView({ block: 'nearest' });
    carte.setView(rond.getLatLng(), 12, { animate: false });
    rond.openPopup();
  };

  // chaque rond apparaît dès que sa commune est trouvée
  const { panne } = await positions(lieux.map(l => l.lieu), (nom, position) => {
    if (!plan.isConnected) return;
    connus++;
    const l = parNom.get(nom);
    if (position) {
      const rond = L.circleMarker(position, { radius: Math.min(16, 6 + 1.4 * Math.sqrt(l.total)), color: '#fff', weight: 2, fillColor: accent, fillOpacity: 0.9 })
        .addTo(carte).bindPopup(() => bulle(l), { maxHeight: 200, minWidth: 180 });
      ronds.set(nom, rond);
    }
    message.textContent = `Recherche des communes… ${connus} / ${lieux.length}`;
    if (connus % 10 === 0) cadrer();
  });
  if (!plan.isConnected) return;
  // les petits par-dessus les gros
  [...ronds].sort((a, b) => parNom.get(b[0]).total - parNom.get(a[0]).total).forEach(([, r]) => r.bringToFront());
  cadrer();
  const perdus = lieux.length - ronds.size;
  message.textContent = `${ronds.size} lieux sur la carte${perdus ? ` · ${perdus} introuvable${perdus > 1 ? 's' : ''}` : ''}${panne ? ' · le service des communes répond mal, rouvrez la page plus tard' : ''}`;
}