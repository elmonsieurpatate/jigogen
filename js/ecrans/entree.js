import { UI } from '../../components/ui/index.js';
import { envoyer, lienPartage } from '../serveur.js';
import { bouton, champ, groupe, ligne, vide } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { ACCEPTES, importer } from './fichiers.js';
import { monterRestauration } from './restauration.js';
import { formulaireComplet, monterImportComplet, proprietaire } from './import-arbre-complet.js';

const formulaire = (nom, champs, texte) => UI.form(`data-form="${nom}" class="carte carte-corps"`, `${champs}${bouton(texte, { attrs: 'type="submit"' })}`);

export function ecranEntree(zone, compte, fini) {
  if (lienPartage) return ecranLien(zone, fini);
  zone.innerHTML = compte
    ? `<h1>Votre arbre</h1>${vide('Aucun arbre pour le moment.')}${groupe('', ligne({ titre: 'Importer un fichier GEDCOM', fichier: ACCEPTES }))}${proprietaire(compte)?formulaireComplet():''}
       <p class="centre">${bouton('Créer la première personne', { attrs: 'data-premier' })}</p>${compte.admin ? '<details><summary class="lien">Restaurer une sauvegarde complète</summary><div data-restauration></div></details>' : ''}`
    : `<h1>JigoGen</h1><h2>Voir l’arbre familial</h2>${formulaire('acces', champ('mot', 'Mot d’accès', '', 'type="password" required'), 'Entrer')}
       <h2>Mon compte</h2>${formulaire('login', champ('email', 'E-mail', '', 'type="email" required autocomplete="email"') + champ('password', 'Mot de passe', '', 'type="password" required autocomplete="current-password"'), 'Se connecter')}
       <details><summary class="lien">Créer un compte</summary>${formulaire('register', champ('email', 'E-mail', '', 'type="email" required') + champ('password', 'Mot de passe (10 caractères)', '', 'type="password" required minlength="10"'), 'Demander un compte')}</details>`;
  monterImportComplet(zone);
  const restauration = zone.querySelector('[data-restauration]');
  if (restauration) monterRestauration(restauration);
  zone.onsubmit = async e => {
    if (!e.target.dataset.form) return;                     // la restauration s'occupe d'elle
    e.preventDefault();
    const f = e.target;
    try {
      const r = await envoyer(`${f.dataset.form}.php`, Object.fromEntries(new FormData(f)));
      if (r.attente) { f.reset(); dire('Demande envoyée. Connexion possible après validation.'); } else fini();
    } catch (err) { dire(err.message); }
  };
  zone.onchange = async e => { if (!e.target.closest('form[data-import-complet]') && e.target.files?.[0] && await importer(e.target.files[0])) fini(); };
  zone.onclick = async e => {
    if (!e.target.closest('[data-premier]')) return;
    try {
      await envoyer('tree.php', { user: compte.id, filename: 'arbre.ged', gedcom: '0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 TRLR\n', version: 0 });
      fini('personnes/nouveau');
    } catch (err) { dire(err.message); }
  };
}

/** La porte d'un arbre partagé par lien. */
function ecranLien(zone, fini) {
  zone.innerHTML = `<h1>JigoGen</h1><h2>Un arbre partagé avec vous</h2>${formulaire('acces', champ('mot', 'Mot de passe du lien', '', 'type="password" required'), 'Voir l’arbre')}`;
  zone.onsubmit = async e => {
    e.preventDefault();
    try {
      await envoyer('acces.php', { lien: lienPartage, mot: e.target.mot.value });
      fini();
    } catch (err) { dire(err.message); }
  };
}

/** Se connecter alors qu'on consulte déjà l'arbre avec le mot d'accès. */
export const ecranConnexion = (zone, { recharger }) => ecranEntree(zone, null, () => recharger('ensemble'));