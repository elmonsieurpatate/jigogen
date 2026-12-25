/**
 * Le panneau Réglages, son enregistrement sur le serveur, et la bande
 * « non rattachés ».
 */

import { state } from './state.js';
import { escHtml, escJs } from './gedcom-io.js';
import { applyFilter, centerView } from './render-2d.js';
import { refreshNodeColors } from './colors.js';
import { showIndiDetail } from './panels.js';
import { build3DTimeline, update3DNames } from './render-3d.js';
import { DEFAUTS, TOUTES, affichage, centre } from './portee.js';

let _timer = null;

export async function chargerReglages(publics = null) {
  let recu = publics || {};
  affichage.public = !!publics;   // un visiteur ne peut rien enregistrer
  try {
    const res = publics ? null : await fetch('api/settings.php');
    if (res?.ok) recu = (await res.json()).reglages || {};
  } catch { /* les valeurs par défaut */ }
  // Chaque ouverture repart de zéro : tout l'arbre, réglages d'origine. Seuls la
  // confidentialité et le point de départ choisi sont gardés.
  affichage.r = { ...DEFAUTS };
  if (recu.visibilite) affichage.r.visibilite = recu.visibilite;
  if (recu.personneCentrale) affichage.r.personneCentrale = recu.personneCentrale;
  affichage.lignee = false;
  affichage.toutVoir = true;
  if (window.getCurrentLang?.() !== affichage.r.langue) window.setLanguage?.(affichage.r.langue);
}

function enregistrer() {
  clearTimeout(_timer);
  _timer = null;
  if (affichage.public) return;
  fetch('api/settings.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'genea' },
    body: JSON.stringify({ reglages: affichage.r }),
    keepalive: true,
  }).then(res => { if (!res.ok) throw new Error(res.status); })
    .catch(() => { document.getElementById('status').textContent = 'Réglages non enregistrés.';
      globalThis.parent?.surAlerte?.('Réglages non enregistrés.', []); });
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden' && _timer) enregistrer();
});

function redessiner(cadrer) {
  applyFilter();
  refreshNodeColors();
  if (cadrer) setTimeout(centerView, 600);
}

export function changerReglage(cle, valeur) {
  affichage.r[cle] = valeur;
  // toucher à la portée la fait jouer ; colorer ou surligner ne cache personne
  if (!['colorerPar', 'surligner', 'visibilite', 'personneCentrale'].includes(cle)) affichage.toutVoir = false;
  if (!['colorerPar', 'surligner', 'visibilite', 'personneCentrale'].includes(cle)) affichage.lignee = false;
  state._revealed?.clear?.();
  redessiner(cle !== 'colorerPar');   // un surlignage doit se voir : on recadre
  dessinerPanneau();
  clearTimeout(_timer);
  _timer = setTimeout(enregistrer, 500);
}

// thème et langue : appliqués tout de suite, mémorisés avec le compte
function memoriser(cle, valeur) {
  if (!affichage.r) return;
  affichage.r[cle] = valeur;
  clearTimeout(_timer);
  _timer = setTimeout(enregistrer, 300);
}
export function choisirTheme(v) { window.appliquerTheme(v); memoriser('theme', v); }
export function choisirLangue(v) {
  window.setLanguage(v);
  memoriser('langue', v);
  if (affichage.r) redessiner(false);
}

// ce qui est dessiné en canvas ne suit pas le CSS
window._surTheme = () => {
  if (!state.graph3d) return;
  state.graph3d.backgroundColor(window.fondScene(state._3dAppearance.bgColor));
  update3DNames();
  build3DTimeline();
};

/** Partir de quelqu'un : il devient le point de départ, tout reste affiché. */
export function ancrer(id) {
  affichage.toutVoir = true;
  affichage.lignee = false;
  changerReglage('personneCentrale', id);
}

/** À la demande seulement : ne montrer que la lignée du point de départ. */
export function seulementLignee() {
  affichage.toutVoir = false;
  affichage.lignee = true;
  state._revealed?.clear?.();
  redessiner(true);
}

export function toutVoir(oui) {
  affichage.toutVoir = oui;
  affichage.lignee = false;
  redessiner(true);
}

// ── Panneau ──────────────────────────────────────────────────────────────

function choix(titre, cle, options) {
  const actuel = affichage.r[cle];
  return `<div class="rg-titre">${titre}</div><div class="rg-choix">${options.map(([v, nom]) =>
    `<button type="button" aria-pressed="${actuel === v}" onclick="changerReglage('${cle}', ${escHtml(JSON.stringify(v))})">${nom}</button>`
  ).join('')}</div>`;
}

const chiffres = () => [...[0, 1, 2, 3, 4, 5, 6].map(n => [n, n]), [TOUTES, 'Toutes']];

function dessinerPanneau() {
  const corps = document.getElementById('rg-corps');
  if (!corps) return;
  const r = affichage.r;
  const s = r.surligner;
  const personnes = [...state.individuals.values()]
    .sort((a, b) => (a.name || '').localeCompare(b.name || '', 'fr'));
  const surl = (axe, valeur) => escHtml(JSON.stringify(axe ? { axe, valeur } : null));
  const bouton = (nom, actif, axe, valeur) =>
    `<button type="button" aria-pressed="${actif}" onclick="changerReglage('surligner', ${surl(axe, valeur)})">${nom}</button>`;

  corps.innerHTML = `
    <h3>Portée</h3>
    ${choix('Générations au-dessus', 'profondeurAscendante', chiffres())}
    ${choix('Générations en dessous', 'profondeurDescendante', chiffres())}
    ${choix('Collatéraux', 'collateraux', [['aucun', 'Aucun'], ['lignee', 'Lignée'], ['tous', 'Tous']])}
    ${choix('Conjoints des collatéraux', 'conjointsCollateraux', [['oui', 'Oui'], ['non', 'Non']])}
    ${choix('Hors portée', 'horsPortee', [['bande', 'Bande en bas'], ['masquer', 'Masquer']])}
    <h3>Mise en valeur</h3>
    ${choix('Colorer par', 'colorerPar', [['fiabilite', 'Fiabilité'], ['generation', 'Génération'], ['patronyme', 'Nom'], ['aucun', 'Aucun']])}
    <div class="rg-titre">Surligner</div>
    <div class="rg-choix">
      ${bouton('Rien', !s, null)}
      ${bouton('Fiabilité', s?.axe === 'fiabilite', 'fiabilite', 0)}
      ${bouton('Génération', s?.axe === 'generation', 'generation', 0)}
    </div>
    ${s ? `<div class="rg-titre">${s.axe === 'fiabilite' ? 'Niveau' : 'Génération (0 = moi)'}</div><div class="rg-choix">${
      (s.axe === 'fiabilite' ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5, 6])
        .map(n => bouton(n, s.valeur === n, s.axe, n)).join('')}</div>` : ''}
    <h3>Centre</h3>
    <select onchange="changerReglage('personneCentrale', this.value)">
      ${personnes.map(p => `<option value="${escHtml(p.id)}"${p.id === centre() ? ' selected' : ''}>${escHtml(p.name || p.id)}</option>`).join('')}
    </select>`;
}

export function ouvrirReglages() {
  if (!affichage.r) return;
  fermerReglages();
  const fond = document.createElement('div');
  fond.id = 'rg-fond';
  fond.onclick = e => { if (e.target === fond) fermerReglages(); };
  fond.innerHTML = `<div id="rg-panneau" role="dialog" aria-label="Réglages">
    <div id="rg-tete"><strong>Réglages</strong><button type="button" onclick="fermerReglages()">Fermer</button></div>
    <div id="rg-corps"></div></div>`;
  document.body.appendChild(fond);
  dessinerPanneau();
}

export function fermerReglages() {
  document.getElementById('rg-fond')?.remove();
}

// ── Bande « non rattachés » ──────────────────────────────────────────────

/** Appelée à chaque recalcul de l'arbre, avec les ids dessinés. */
export function dessinerBande(visibles) {
  let bande = document.getElementById('rg-bande');
  const hors = affichage.r && !state.focusRootId
    ? [...state.individuals.values()].filter(i => !visibles.has(i.id)) : [];
  if (!hors.length && !affichage.toutVoir) { bande?.remove(); return; }
  if (!bande) {
    bande = document.createElement('div');
    bande.id = 'rg-bande';
    document.getElementById('graph-wrapper')?.appendChild(bande);
  }
  if (affichage.toutVoir) {
    bande.innerHTML = `<div class="rg-bande-tete"><span>Tout l'arbre est affiché</span>
      <button type="button" onclick="toutVoir(false)">Revenir à la portée</button></div>`;
    return;
  }
  const liste = affichage.r.horsPortee === 'bande' ? `<div class="rg-puces">${hors.map(i =>
    `<button type="button" onclick="showIndiDetail('${escJs(i.id)}')">${escHtml(i.name || i.id)}</button>`).join('')}</div>` : '';
  bande.innerHTML = `<div class="rg-bande-tete">
      <span>${affichage.r.horsPortee === 'bande' ? 'Non rattachés' : 'Masqués'} : ${hors.length}</span>
      <button type="button" onclick="toutVoir(true)">Tout afficher</button></div>${liste}`;
}

Object.assign(window, { choisirTheme, choisirLangue, ouvrirReglages, fermerReglages, changerReglage, toutVoir, showIndiDetail });
