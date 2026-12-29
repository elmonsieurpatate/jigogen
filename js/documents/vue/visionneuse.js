/** Regarder un document : pages, zoom (boutons, molette, pincement), rotation, original. */
import { adresseFichier } from '../../serveur.js';
import { esc, rond } from '../../ui/composants.js';
import { estPdf } from '../lecture.js';

const ZOOMS = [1, 1.5, 2, 3, 4, 6];

export function monterVisionneuse(zone, pages) {
  let page = 0, zoom = 1, tour = 0;
  zone.className = 'visionneuse';
  zone.innerHTML = `<div class="vis-barre">${rond('moins', 'Réduire', 'data-v="moins"')}<output></output>${rond('ajouter', 'Agrandir', 'data-v="plus"')}
    <button type="button" class="rond" data-v="tourner" aria-label="Pivoter" title="Pivoter">⟳</button><i></i>
    ${pages.length > 1 ? '<button type="button" class="rond" data-v="avant" aria-label="Page précédente">‹</button><span class="vis-page"></span><button type="button" class="rond" data-v="apres" aria-label="Page suivante">›</button>' : ''}
    <a class="vis-original" target="_blank" rel="noopener">Ouvrir l’original</a></div><div class="vis-cadre" tabindex="0"></div>`;
  const q = s => zone.querySelector(s), cadre = q('.vis-cadre');

  const poser = () => {
    const img = cadre.querySelector('img');
    q('output').textContent = `${Math.round(zoom * 100)} %`;
    if (!img?.naturalWidth) return;
    const couche = tour % 180, l = cadre.clientWidth * zoom;
    const h = l * (couche ? img.naturalWidth / img.naturalHeight : img.naturalHeight / img.naturalWidth);
    Object.assign(cadre.firstElementChild.style, { width: `${l}px`, height: `${h}px` });
    Object.assign(img.style, { width: `${couche ? h : l}px`, transform: `translate(-50%,-50%) rotate(${tour}deg)` });
  };
  const montrer = () => {
    const { chemin, titre } = pages[page], url = adresseFichier(chemin), pdf = estPdf(chemin);
    q('.vis-original').href = url;
    if (pages.length > 1) q('.vis-page').textContent = `${page + 1} / ${pages.length}`;
    zone.classList.toggle('pdf', pdf);
    cadre.innerHTML = pdf ? `<iframe src="${esc(url)}" title="${esc(titre)}"></iframe>` : `<div><img src="${esc(url)}" alt="${esc(titre)}" draggable="false"></div>`;
    cadre.scrollTo(0, 0);
    const img = cadre.querySelector('img');
    if (img) {
      img.onload = poser;
      img.onerror = () => { cadre.innerHTML = '<p class="erreur">Ce fichier n’a pas pu être chargé.</p>'; };
    }
    poser();
  };
  /** Agrandir en gardant le centre de ce qu'on regarde. */
  const agrandir = neuf => {
    const k = Math.min(6, Math.max(1, neuf)) / zoom;
    const x = cadre.scrollLeft + cadre.clientWidth / 2, y = cadre.scrollTop + cadre.clientHeight / 2;
    zoom *= k;
    poser();
    cadre.scrollLeft = x * k - cadre.clientWidth / 2;
    cadre.scrollTop = y * k - cadre.clientHeight / 2;
  };

  q('.vis-barre').addEventListener('click', e => {
    const v = e.target.closest('[data-v]')?.dataset.v;
    if (v === 'plus') agrandir(ZOOMS.find(z => z > zoom + 0.01) ?? 6);
    else if (v === 'moins') agrandir([...ZOOMS].reverse().find(z => z < zoom - 0.01) ?? 1);
    else if (v === 'tourner') { tour = (tour + 90) % 360; poser(); }
    else if (v) { page = (page + (v === 'apres' ? 1 : pages.length - 1)) % pages.length; zoom = 1; tour = 0; montrer(); }
  });
  cadre.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); agrandir(zoom * Math.exp(-e.deltaY / 200)); } }, { passive: false });
  let ecart = 0;
  const distance = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  cadre.addEventListener('touchstart', e => { ecart = e.touches.length === 2 ? distance(e.touches) : 0; }, { passive: true });
  cadre.addEventListener('touchmove', e => {
    if (!ecart || e.touches.length !== 2) return;
    e.preventDefault();
    const d = distance(e.touches);
    agrandir(zoom * d / ecart);
    ecart = d;
  }, { passive: false });
  // à la souris, on attrape l'image pour la déplacer
  cadre.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && e.buttons === 1) { cadre.scrollLeft -= e.movementX; cadre.scrollTop -= e.movementY; } });
  new ResizeObserver(poser).observe(cadre);
  montrer();
}
