/** Restaurer une sauvegarde complète : envoi par morceaux, puis remplacement. */
import { envoyer, envoyerMorceau } from '../serveur.js';
import { aide, bouton, carte, champ } from '../ui/composants.js';
import { dire } from '../ui/message.js';

const MORCEAU = 1.5 * 1024 * 1024;

export function monterRestauration(zone) {
  zone.innerHTML = carte(`<form class="carte-corps">${aide('<strong>Remplace tout le site</strong> : comptes, arbres, photos, notes et réglages. Vous vous reconnecterez ensuite avec le mot de passe de la sauvegarde.')}
    <label class="champ"><span>Fichier de sauvegarde (.zip)</span><input type="file" name="fichier" accept=".zip,application/zip" required></label>
    ${champ('confirmation', 'Tapez RESTAURER', '', 'required autocomplete="off" autocapitalize="characters"')}${bouton('Restaurer', { genre: 'doux danger', attrs: 'type="submit"' })}<p class="aide" data-suivi></p></form>`, { titre: 'Restaurer' });
  zone.onsubmit = async e => {
    e.preventDefault();
    const f = e.target, fichier = f.fichier.files[0], suivi = f.querySelector('[data-suivi]'), envoi = f.querySelector('[type=submit]');
    if (f.confirmation.value !== 'RESTAURER') { dire('Tapez RESTAURER, en majuscules.'); return; }
    envoi.disabled = true;
    try {
      const upload = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2,'0')).join('');
      for (let i = 0; i * MORCEAU < fichier.size; i++) {
        suivi.textContent = `Envoi ${Math.round(100 * i * MORCEAU / fichier.size)} %`;
        await envoyerMorceau(i, fichier.slice(i * MORCEAU, (i + 1) * MORCEAU), upload, fichier.size);
      }
      suivi.textContent = 'Restauration…';
      await envoyer('sauvegarde-complete.php', { confirmation: 'RESTAURER', upload, total: fichier.size });
      location.hash = '';
      location.reload();
    } catch (err) {
      envoi.disabled = false;
      suivi.textContent = err.message;
    }
  };
}
