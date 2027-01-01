/** Le menu flottant. Rend la valeur choisie, ou null. */
import { esc } from './html.js';
import { icone } from './icones.js';

const choix = ({ valeur, texte, detail = '', genre = '' }) =>
  `<button type="button" class="menu-choix ${genre}" value="${esc(valeur)}">${esc(texte)}${detail ? `<small>${esc(detail)}</small>` : ''}</button>`;
/** Une entrée est un choix, ou un sous-menu { titre, choix, ouvert }. */
const entree = e => (e.choix
  ? `<button type="button" class="menu-groupe" aria-expanded="${Boolean(e.ouvert)}">${esc(e.titre)}${icone('suite')}</button><div class="menu-sous"${e.ouvert ? '' : ' hidden'}>${e.choix.map(choix).join('')}</div>`
  : choix(e));

/** `pres` : le point touché ; `contenu` : du HTML sous le titre (ses boutons choisissent aussi). */
export function menu(titre, entrees, { pres, contenu = '', classe = '' } = {}) {
  const d = Object.assign(document.createElement('dialog'), { className: ['menu',classe].filter(Boolean).join(' ') });
  d.innerHTML = `<strong class="menu-titre${contenu ? ' grand' : ''}">${esc(titre)}</strong><button type="button" class="menu-choix" data-fermer-menu aria-label="Fermer le menu">Fermer le menu</button>${contenu}${entrees.map(entree).join('')}`;
  if(classe) {
    const titreEl=d.querySelector('.menu-titre'), fermer=d.querySelector('[data-fermer-menu]');
    const enTete=document.createElement('header');enTete.className='menu-en-tete';
    titreEl.id='menu-information-titre';d.setAttribute('aria-labelledby',titreEl.id);
    d.prepend(enTete);enTete.append(titreEl,fermer);fermer.textContent='Fermer';fermer.setAttribute('aria-label','Fermer les informations');
  }
  document.body.append(d);
  d.showModal();
  if (pres && innerWidth > 760) {
    d.classList.add('pres');
    const placer = () => {
      d.style.left = `${Math.max(8, Math.min(pres.x, innerWidth - d.offsetWidth - 8))}px`;
      d.style.top = `${Math.max(8, Math.min(pres.y, innerHeight - d.offsetHeight - 8))}px`;
    };
    placer();
    d.addEventListener('toggle-groupe', placer);
  }
  return new Promise(rendre => {
    let termine=false;
    // WebKit peut différer l'événement close d'une boîte dans un iframe.
    // Le choix doit être transmis immédiatement, indépendamment de cet événement.
    function finir(valeur){
      if(termine)return;termine=true;
      if(d.open)d.close();
      d.remove();rendre(valeur||null);
    }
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
      if (b) finir(b.hasAttribute('data-fermer-menu')?'':b.value);
      else if (e.target === d && (e.offsetX < 0 || e.offsetY < 0 || e.offsetX > d.offsetWidth || e.offsetY > d.offsetHeight)) finir('');
    });
    d.addEventListener('close', () => finir(d.returnValue));
    d.addEventListener('cancel',e=>{e.preventDefault();finir(null);});
  });
}
