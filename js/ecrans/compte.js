/** Mon compte : mon mot de passe, me déconnecter, ou tout supprimer. */
import { etat } from '../donnees.js';
import { envoyer } from '../serveur.js';
import { aide, bouton, carte, champ, esc, formulaireUI, tete } from '../components/ui/composants.js';
import { dire } from '../ui/message.js';

const motDePasse = () => carte(formulaireUI(`${champ('ancien', 'Mot de passe actuel', '', 'type="password" required autocomplete="current-password"')}${
  champ('nouveau', 'Nouveau (10 caractères au moins)', '', 'type="password" required minlength="10" autocomplete="new-password"')}${
  bouton('Changer de mot de passe', { attrs: 'type="submit"' })}`, `class="carte-corps" data-motdepasse`), { titre: 'Mot de passe' });

const suppression = () => carte(`<div class="carte-corps"><details><summary class="lien">Supprimer mon compte</summary>${formulaireUI(`${
  aide('Votre arbre, vos photos et toutes vos données seront effacés définitivement.')}${champ('password', 'Mot de passe', '', 'type="password" required autocomplete="current-password"')}${
  bouton('Supprimer définitivement', { genre: 'doux danger', attrs: 'type="submit"' })}`, `data-supprimer`)}</details></div>`);

async function partir(fichier, corps) {
  try {
    await envoyer(fichier, corps);
    location.hash = '';
    location.reload();
  } catch (e) { dire(e.message); }
}

export function ecranCompte(zone) {
  zone.innerHTML = `${tete('Mon compte', esc(etat.compte.email))}${motDePasse()}${
    carte(`<div class="carte-corps">${bouton('Se déconnecter', { genre: 'doux', attrs: 'data-deconnexion' })}</div>`)}${etat.compte.admin ? '' : suppression()}`;
  zone.onclick = e => { if (e.target.closest('[data-deconnexion]')) partir('logout.php'); };
  zone.onsubmit = async e => {
    e.preventDefault();
    const f = e.target;
    if (f.matches('[data-supprimer]')) { partir('delete-account.php', { password: f.password.value }); return; }
    try {
      await envoyer('profil.php', { action: 'motdepasse', ancien: f.ancien.value, nouveau: f.nouveau.value });
      f.reset();
      dire('Mot de passe changé');
    } catch (err) { dire(err.message); }
  };
}
