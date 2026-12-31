/** Partager son arbre : un lien, son mot de passe, et la protection des vivants. */
import { envoyer, lire } from '../serveur.js';
import { aide, bouton, carte, champ, coche, esc } from '../ui/composants.js';
import { dire } from '../ui/message.js';

// Le lien doit ouvrir la même version de l’application que celle qui le crée.
const adresse = jeton => {
  const racine = new URL('../../', import.meta.url);
  const v4 = new URL('v4/', racine);
  const url = location.pathname.startsWith(v4.pathname) ? v4 : racine;
  url.searchParams.set('lien', jeton);
  return url.href;
};

function contenu({ lien, masquer }) {
  const actuel = lien ? `<p><a class="lien" href="${esc(adresse(lien))}">${esc(adresse(lien))}</a></p>
    <div class="outils">${bouton('Copier le lien', { attrs: 'data-copier' })}${bouton('Supprimer le lien', { genre: 'doux', attrs: 'data-supprimer' })}</div>` : '';
  return `<h2>Partage en lecture seule</h2>${carte(`${actuel}<form>${
    champ('mot', lien ? 'Nouveau mot de passe (l’ancien lien tombe)' : 'Mot de passe à donner avec le lien', '', 'autocomplete="off" minlength="6" required')}${
    bouton(lien ? 'Changer de lien' : 'Créer un lien', { genre: lien ? 'doux' : '', attrs: 'type="submit"' })}</form>${
    coche('masquer', 'Protéger les personnes vivantes', masquer)}${
    aide('Les visiteurs voient leurs initiales, sans dates ni documents. Chaque fiche peut forcer son statut.')}`, { classe: 'carte-corps' })}`;
}

/** Remplit `zone` ; sans arbre ni compte, elle reste vide. */
export async function monterPartage(zone) {
  let partage;
  const dessiner = () => { zone.innerHTML = contenu(partage); };
  const agir = async (corps, message) => {
    try { partage = await envoyer('lien.php', corps); dessiner(); dire(message); } catch (e) { dire(e.message); }
  };
  zone.onsubmit = e => { e.preventDefault(); agir({ action: 'creer', mot: e.target.mot.value }, 'Lien créé'); };
  zone.onchange = e => { if (e.target.name === 'masquer') agir({ action: 'masquer', masquer: e.target.checked }, 'Enregistré'); };
  zone.onclick = async e => {
    if (e.target.closest('[data-supprimer]') && confirm('Supprimer le lien ? Personne ne pourra plus l’ouvrir.')) agir({ action: 'supprimer' }, 'Lien supprimé');
    else if (e.target.closest('[data-copier]')) {
      try { await navigator.clipboard.writeText(adresse(partage.lien)); dire('Lien copié'); } catch { dire('Copie impossible : maintenez le doigt sur le lien.'); }
    }
  };
  try { partage = await lire('lien.php'); dessiner(); } catch (e) { zone.innerHTML = aide(esc(e.message)); }
}
