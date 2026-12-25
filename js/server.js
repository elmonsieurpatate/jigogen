/**
 * L'arbre vit sur le serveur (api/tree.php).
 *
 * `active` passe à vrai une fois l'arbre chargé : à partir de là, chaque
 * modification part au serveur et rien n'est écrit dans IndexedDB.
 */

import { state } from './state.js';
import { _downloadBlob, _loadDatasetFile, serializeGEDCOM } from './gedcom-io.js';
import { chargerReglages } from './reglages.js';
import { demarrerMoteur } from './moteur.js';
import { applyHighlight } from './relations.js';

export const server = { active: false };

const URL_TREE = 'api/tree.php';
let _user = null;
let _version = 0;
let _timer = null;
let _changes = 0;      // compte les modifications
let _saved = 0;        // ... et celles que le serveur a reçues
let _sending = false;
let _conflict = false;

const pending = () => server.active && _changes !== _saved;

export async function loadFromServer() {
  const overlay = document.getElementById('loading-overlay');
  overlay.style.display = 'flex';
  try {
    const res = await fetch(URL_TREE);
    if (res.status === 401) { top.location.replace('compte.html'); return; }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    _user = data.user;
    _version = data.version;
    server.public = !!data.public;                       // visiteur : lecture seule
    await chargerReglages(data.public ? { personneCentrale: data.centre } : null);   // avant le premier dessin
    if (data.gedcom) {
      const name = (data.filename || 'arbre').replace(/\.(ged|json|ya?ml|zip|gdz)$/i, '') + '.ged';
      await _loadDatasetFile(new File([data.gedcom], name), null, { fromServer: true, keepMedia: true });
    } else {
      overlay.style.display = 'none';
    }
    server.active = true;
    applyHighlight();
    demarrerMoteur();
  } catch (err) {
    console.error(err);
    // Pas de repli sur le navigateur : on croirait enregistrer sans le faire.
    // Le voile de chargement reste, pour qu'on ne saisisse rien.
    _notice("Impossible de charger ton arbre.", 'Réessayer', () => location.reload());
  }
}

export function scheduleSave() {
  if (server.public) return;
  _changes++;
  _later(1500);
}

function _later(delay) {
  clearTimeout(_timer);
  _timer = setTimeout(_send, delay);
}

async function _send() {
  clearTimeout(_timer);
  if (!pending() || _sending || _conflict) return;
  _sending = true;
  const upTo = _changes;
  try {
    const body = JSON.stringify({
      user: _user, version: _version,
      filename: window._gedcomFilename || '', gedcom: serializeGEDCOM(),
    });
    const res = await fetch(URL_TREE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'genea' },
      body,
      // survit à la fermeture de la page ; les navigateurs le limitent à 64 Ko
      keepalive: new Blob([body]).size < 60000,
    });
    if (res.ok) {
      _version = (await res.json()).version;
      _saved = upTo;
      _notice(null);
    } else if (res.status === 409) {
      _conflict = true;
      _notice("L'arbre a été modifié sur un autre appareil.", 'Recharger',
        () => { _saved = _changes; location.reload(); },
        'Télécharger ma version',
        () => _downloadBlob(serializeGEDCOM(), 'ma-version.ged', 'text/plain;charset=utf-8'));
    } else if (res.status === 401) {
      _notice('Non enregistré : reconnecte-toi.', 'Se connecter',
        () => window.open('compte.html', '_blank'), 'Réessayer', _send);
    } else {
      throw new Error(`HTTP ${res.status}`);
    }
  } catch (err) {
    console.error(err);
    _notice('Enregistrement impossible, nouvel essai dans 10 s.', 'Réessayer', _send);
    _later(10000);
  } finally {
    _sending = false;
  }
  // Modifié pendant l'envoi : on repart.
  if (_saved === upTo && pending()) _later(300);
}

// Le bandeau de stemma (celui de la sauvegarde automatique) sert aux alertes.
function _notice(text, label, action, label2, action2) {
  globalThis.parent?.surAlerte?.(text, [[label, action], [label2, action2]]);
  const bar = document.getElementById('autosave-bar');
  if (!text) { bar.style.display = 'none'; return; }
  document.getElementById('autosave-bar-text').textContent = text;
  const set = (id, name, fn) => {
    const b = document.getElementById(id);
    b.style.display = name ? '' : 'none';
    b.textContent = name || '';
    b.onclick = fn || null;
  };
  set('autosave-restore-btn', label, action);
  set('autosave-discard-btn', label2, action2);
  bar.style.display = 'flex';
}

// Sur iPhone on quitte l'appli sans prévenir : envoyer tout de suite.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') _send();
});
window.addEventListener('beforeunload', e => {
  if (pending()) { e.preventDefault(); e.returnValue = ''; }
});
