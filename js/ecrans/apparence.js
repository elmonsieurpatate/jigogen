/** Le thème de l'appareil, et le titre et le logo du compte. */
import { etat } from '../donnees.js';
import { LOGO, logoDepuis, TITRE } from '../marque.js';
import { envoyer } from '../serveur.js';
import { aide, bouton, carte, champ, esc, liste } from '../ui/composants.js';
import { dire } from '../ui/message.js';

const theme = () => `<div class="reglage-rang"><div><strong>Thème de l’application</strong><small>Gardé sur cet appareil.</small></div>${
  liste('theme', '', window.theme.liste.map(t => [t.id, t.nom]), window.theme.choix(), 'data-theme-choix aria-label="Thème"')}</div>`;

const marque = () => `<form class="carte-corps" data-marque>${champ('titre', 'Titre du site', etat.marque.titre ?? '', `maxlength="40" placeholder="${TITRE}"`)}
  <div class="logo-choix"><img src="${esc(etat.marque.logo || LOGO)}" alt="Logo actuel"><label class="bouton doux">Changer le logo<input type="file" accept="image/*" data-logo hidden></label>${
  etat.marque.logo ? bouton('Retirer', { genre: 'doux', attrs: 'data-sans-logo' }) : ''}</div>
  ${bouton('Enregistrer le titre', { attrs: 'type="submit"' })}${aide('Vos visiteurs voient aussi ce titre et ce logo.')}</form>`;

/** `change` : à appeler quand le titre ou le logo ont changé. */
export function monterApparence(zone, change) {
  const dessiner = () => { zone.innerHTML = carte(theme() + (etat.compte ? marque() : ''), { titre: 'Apparence' }); };
  const enregistrer = async logo => {
    try {
      const titre = zone.querySelector('[name=titre]').value;
      etat.marque = (await envoyer('profil.php', { action: 'marque', titre, ...(logo === undefined ? {} : { logo }) })).marque;
      dessiner();
      change();
      dire('Enregistré');
    } catch (e) { dire(e.message); }
  };
  zone.onsubmit = e => { e.preventDefault(); enregistrer(); };
  zone.onchange = async e => {
    if (e.target.matches('[data-theme-choix]')) window.theme.choisir(e.target.value);
    else if (e.target.matches('[data-logo]') && e.target.files[0]) {
      try { await enregistrer(await logoDepuis(e.target.files[0])); } catch { dire('Image illisible.'); }
    }
  };
  zone.onclick = e => { if (e.target.closest('[data-sans-logo]')) enregistrer(''); };
  dessiner();
}
