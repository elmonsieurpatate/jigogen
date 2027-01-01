/** Administration › Accès : qui peut voir l'arbre de la famille sans compte. */
import { envoyer, lire } from '../serveur.js';
import { aide, bouton, carte, champ, formulaireUI, liste, tete } from '../components/ui/composants.js';
import { dire } from '../ui/message.js';

export function ecranAcces(zone) {
  let mot = '', reglages = {};
  const dessiner = () => {
    zone.innerHTML = `${tete('Accès', 'Ce que voit quelqu’un qui n’a pas de compte.')}
      ${carte(formulaireUI(`${champ('access_code', 'Mot d’accès de la famille', mot, 'autocomplete="off"')}${bouton('Changer le mot', { attrs: 'type="submit"' })}${aide('Vide : personne ne peut entrer avec un mot.')}`, `class="carte-corps"`), { titre: 'Mot d’accès' })}
      ${carte(`<div class="reglage-rang"><div><strong>Votre arbre sans compte</strong><small>En entier, à qui donne le mot.</small></div>${
      liste('visibilite', '', [['public', 'Avec le mot'], ['prive', 'Privé']], reglages.visibilite ?? 'public', 'aria-label="Visibilité"')}</div>`, { titre: 'Confidentialité' })}`;
  };
  zone.onsubmit = async e => {
    e.preventDefault();
    try { mot = (await envoyer('admin.php', { access_code: e.target.access_code.value })).access_code; dessiner(); dire('Mot d’accès changé'); } catch (err) { dire(err.message); }
  };
  zone.onchange = async e => {
    if (e.target.name !== 'visibilite') return;
    try {
      reglages = { ...(await lire('settings.php')).reglages, visibilite: e.target.value };
      await envoyer('settings.php', { reglages });
      dire('Enregistré');
    } catch (err) { dire(err.message); }
  };
  Promise.all([lire('admin.php'), lire('settings.php')]).then(([a, s]) => { mot = a.access_code; reglages = s.reglages; dessiner(); }).catch(e => dire(e.message));
}
