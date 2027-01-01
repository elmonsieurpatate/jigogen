/** Le menu flottant. Rend la valeur choisie, ou null. */
import { deplacer } from './position.js';
import { actionUI } from './composants.js';
import { esc } from '../../ui/html.js';
import { icone } from '../../ui/icones.js';

const choix = ({ valeur, texte, detail = '', genre = '' }) =>
  actionUI(`${esc(texte)}${detail ? `<small>${esc(detail)}</small>` : ''}`, `class="menu-choix ${genre}" value="${esc(valeur)}"`);
/** Une entrée est un choix, ou un sous-menu { titre, choix, ouvert }. */
const entree = e => (e.choix
  ? `${actionUI(`${esc(e.titre)}${icone('suite')}`, `class="menu-groupe" aria-expanded="${Boolean(e.ouvert)}"`)}<div class="menu-sous"${e.ouvert ? '' : ' hidden'}>${e.choix.map(choix).join('')}</div>`
  : choix(e));

/** `pres` : le point touché ; `contenu` : du HTML sous le titre (ses boutons choisissent aussi). */
export function menu(titre, entrees, { pres, contenu = '' } = {}) {
  const d = Object.assign(document.createElement('dialog'), { className: 'menu' });
  d.innerHTML = `<strong class="menu-titre${contenu ? ' grand' : ''}">${esc(titre)}</strong>${contenu}${entrees.map(entree).join('')}`;
  document.body.append(d);
  d.showModal();
  if (pres && innerWidth > 760) {
    d.classList.add('pres');
    const placer = () => {
      const x = Math.max(8, Math.min(pres.x, innerWidth - d.offsetWidth - 8));
      const y = Math.max(8, Math.min(pres.y, innerHeight - d.offsetHeight - 8));
      deplacer(d, x, y);
    };
    placer();
    d.addEventListener('toggle-groupe', placer);
  }
  return new Promise(rendre => {
    d.addEventListener('click', e => {
      const groupe = e.target.closest('.menu-groupe');
      if (groupe) {
        const ouvrir = groupe.getAttribute('aria-expanded') !== 'true';
        groupe.setAttribute('aria-expanded', String(ouvrir));
        groupe.nextElementSibling.hidden = !ouvrir;
        d.dispatchEvent(new Event('toggle-groupe'));
        return;
      }
      const b = e.target.closest('button');
      if (b) d.close(b.value);
      else if (e.target === d && (e.offsetX < 0 || e.offsetY < 0 || e.offsetX > d.offsetWidth || e.offsetY > d.offsetHeight)) d.close('');
    });
    d.addEventListener('close', () => { d.remove(); rendre(d.returnValue || null); });
  });
}
