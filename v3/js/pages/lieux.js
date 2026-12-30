/** Lieux : la liste et la carte (Leaflet du projet, fonds OpenStreetMap). */
import { actes, lieux, personnes, plier, unions } from '../donnees.js';
import { etat } from '../etat.js';
import { esc, filtre, lignes, rangee } from '../ui.js';

const usages = nom => [...actes.filter(a => a.lieu === nom && ['recensement', 'militaire', 'photo'].includes(a.type)).map(a => [a.qui[0], `${a.an} · ${a.titre}`]), ...personnes.filter(p => p.nl === nom).map(p => [p.id, `Naissance ${p.n} · ${p.complet}`]), ...unions.filter(u => u[3] === nom).map(u => [u[0], `Mariage ${u[2]}`]), ...personnes.filter(p => p.dl === nom).map(p => [p.id, `Décès ${p.d} · ${p.complet}`])];
export const page = () => `<div class="lieux"><div class="lieux-liste"><div class="outils">${filtre(etat.q, 'Chercher un lieu')}</div>${lignes(Object.keys(lieux).filter(n => plier(n).includes(plier(etat.q)))
  .map(n => rangee({ nom: n, detail: `${usages(n).length} événement${usages(n).length > 1 ? 's' : ''}`, attrs: `data-action="lieu" data-lieu="${esc(n)}" tabindex="0"` })))}</div><div id="plan" aria-label="Carte des lieux"></div></div>`;

let charge, carte, ronds;
const leaflet = () => charge ??= new Promise((ok, ko) => {
  const adresse = f => new URL(`../../../vendor/leaflet/${f}`, import.meta.url).href;
  document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: adresse('leaflet.css') }), Object.assign(document.createElement('script'), { src: adresse('leaflet.js'), onload: () => ok(window.L), onerror: ko }));
});
export async function monter() {
  const L = await leaflet().catch(() => null), plan = document.getElementById('plan');
  if (!L || !plan) return;
  carte?.remove();
  carte = L.map(plan).setView([48, -3.4], 8);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(carte);
  ronds = new Map(Object.entries(lieux).map(([nom, pos]) => [nom, L.circleMarker(pos, { radius: 6 + usages(nom).length, color: '#fff', weight: 2, fillColor: getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(), fillOpacity: 0.9 })
    .addTo(carte).bindPopup(`<strong>${esc(nom)}</strong><br>${usages(nom).map(([id, t]) => `<a href="#personnes/${id}">${esc(t)}</a>`).join('<br>')}`)]));
}
export function viser(nom) {
  if (!ronds?.has(nom)) return;
  carte.setView(lieux[nom], 11, { animate: false });
  ronds.get(nom).openPopup();
}
