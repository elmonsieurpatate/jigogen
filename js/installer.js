import { UI } from '../components/ui/index.js';
import { envoyer, lire } from './serveur.js';
import { bouton, champ, esc, vide } from './ui/composants.js';

const zone = document.getElementById('ecran');
const fini = () => { zone.innerHTML = '<h1>Installé</h1>' + vide('JigoGen est prêt.', bouton('Se connecter', { href: './' })); };

function formulaire() {
  zone.innerHTML = `<h1>Installer JigoGen</h1>${UI.form("novalidate", `
    <h2>Autorisation d’installation</h2>${UI.card("div", "class=\"carte carte-corps\"", String(champ('install_token','Jeton secret configuré sur l’hébergement','','type="password" autocomplete="off"')))}
    <h2>Base de données MySQL (vide)</h2>${UI.card("div", "class=\"carte carte-corps\"", `
      ${champ('db_host', 'Serveur', 'localhost', 'autocapitalize="off"')}${champ('db_name', 'Nom de la base', '', 'autocapitalize="off"')}
      ${champ('db_user', 'Utilisateur', '', 'autocapitalize="off"')}${champ('db_password', 'Mot de passe de la base', '', 'type="password"')}`)}
    <h2>Votre compte administrateur</h2>${UI.card("div", "class=\"carte carte-corps\"", `
      ${champ('admin_email', 'E-mail', '', 'type="email" autocomplete="email"')}${champ('admin_password', 'Mot de passe (10 caractères au moins)', '', 'type="password" autocomplete="new-password"')}
      ${champ('access_code', 'Mot d’accès à donner à la famille', '', 'autocapitalize="off"')}`)}
    <p class="erreur" role="alert"></p><p class="centre">${bouton('Installer', { attrs: 'type="submit"' })}</p>`)}`;
  const f = zone.querySelector('form');
  f.onsubmit = async e => {
    e.preventDefault();
    const envoi = f.querySelector('button');
    envoi.disabled = true;
    try { await envoyer('install.php', Object.fromEntries(new FormData(f))); fini(); } catch (err) {
      f.querySelector('.erreur').textContent = err.message;
      envoi.disabled = false;
    }
  };
}

const { installe, manque } = await lire('install.php');
if (manque.length) zone.innerHTML = '<h1>Installer JigoGen</h1>' + vide(`Il manque sur ce serveur : ${esc(manque.join(', '))}.`);
else if (installe) fini();
else formulaire();