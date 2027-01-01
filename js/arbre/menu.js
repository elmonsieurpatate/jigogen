import { UI } from '../../components/ui/index.js';
import { arbreFamilial } from '../modele.js';
/** Toucher une carte : le menu de la personne et ses informations. */
import { centre, etat, partirDe } from '../donnees.js';
import { adresseFiche, viser } from '../ecrans/fiche.js';
import { proches, dateEnClair } from '../modele.js';
import { avatar, vie } from '../ui/personne.js';
import { icone } from '../ui/icones.js';
import { esc } from '../ui/composants.js';
import { menu } from '../ui/menu.js';
import { dire } from '../ui/message.js';
import { ACTIONS, ajouter, cachees, lire, parente, retirer, toutAfficher } from './masques.js';

const pluriel = n => `${n} personne${n > 1 ? 's' : ''}`;
const INDIVIDU = [{ valeur: 'infos', texte: 'Informations' }, { valeur: 'page', texte: 'Ouvrir sa fiche' }];

/** Une petite fiche de synthèse, sans navigation hors de l'arbre. */
async function infos(id, agir) {
  const arbre = etat.arbre, p = arbre.personnes.get(id);
  if (!p) return;
  const evenement = (titre, e) => `<div class="info-evenement"><span>${titre}</span><strong>${esc(e?.date ? dateEnClair(e.date) : 'Non renseignée')}</strong>${e?.lieu ? `<small>${esc(e.lieu)}</small>` : ''}</div>`;
  const ligne = q => UI.button(`type="button" class="info-proche" value="${esc(q.id)}"`, `${avatar(q)}<span><strong>${esc(q.nom)}</strong>${vie(q)?`<small>${esc(vie(q))}</small>`:''}</span>${icone('suite')}`);
  const groupe = (titre, liste) => `<section class="info-groupe"><h3>${titre}${liste.length?` <span>${liste.length}</span>`:''}</h3>${liste.length?`<div class="info-proches">${liste.map(ligne).join('')}</div>`:'<p class="info-vide">Non renseigné</p>'}</section>`;
  const [parents, , conjoints, enfants] = proches(arbre,p).map(([,liste])=>liste);
  const contenu = `<div class="info-hero">${avatar(p,'info-avatar')}<div><h2>${esc(p.nom)}</h2>${vie(p)?`<p>${esc(vie(p))}</p>`:''}${p.metier?`<small>${esc(p.metier)}</small>`:''}</div></div><div class="info-evenements">${evenement('Naissance',p.naissance)}${evenement('Décès',p.deces)}</div>${groupe('Parents',parents)}${groupe('Conjoints',conjoints)}${groupe('Enfants',enfants)}`;
  const choix = await menu('Informations', [{ valeur: 'ouvrir-fiche', texte: 'Ouvrir sa fiche' }], { classe: 'menu-informations', contenu });
  if (choix === 'ouvrir-fiche') return agir.fiche(id, 'profile');
  if (choix && arbre.personnes.has(choix)) return infos(choix, agir);
}

/** Les façons de masquer qui ont un sens pour cette personne, avec leur effet. */
function affichage(id) {
  const arbre = arbreFamilial(etat.arbre);
  const { parents, enfants, freres } = parente(arbre);
  const possible = { asc: parents(id).length > 0, desc: enfants(id).length > 0, fratrie: freres(id).length > 0 };
  const filtres = lire(), masques = cachees(arbre, filtres);
  const choix = Object.entries(ACTIONS).filter(([t]) => possible[t] ?? true).map(([type, texte]) => {
    const n = cachees(arbre, [...filtres, { type, id }]).size - masques.size;
    return { valeur: `masquer:${type}`, texte, detail: n ? `${pluriel(n)} en moins` : 'aucun effet', genre: n ? '' : 'inerte' };
  });
  if (filtres.length) {
    // ce qui est replié à côté de cette personne ; à défaut, tout ce qui est masqué
    const reste = filtres.some(f => f.id === id) ? cachees(arbre, filtres.filter(f => f.id !== id)).size : 0;
    choix.push({ valeur: 'reafficher', texte: 'Réafficher les branches masquées', detail: `${pluriel(masques.size - reste)} en plus` });
  }
  return choix;
}

/** Les fils à faire ressortir, dans les vues qui le permettent. */
function miseEnValeur(id, agir) {
  if (!agir.lier) return [];
  const actif = agir.lie().id === id ? agir.lie().mode : '';
  const un = (mode, texte, detail) => ({ valeur: `liens:${mode}`, texte: `${actif === mode ? '✓ ' : ''}${texte}`, detail });
  const choix = [un('directs', 'Liens directs', 'ses parents et ses enfants'), un('ascendance', 'Jusqu’en haut', 'tous ses ancêtres')];
  return [{ titre: 'Mise en valeur', choix: actif ? [...choix, { valeur: 'liens:', texte: 'Enlever' }] : choix }];
}

/** `agir` : { fiche(id), redessiner(), lier(id?, mode)?, lie()? }. */
export async function menuCarte(id, pres, agir) {
  const p = etat.arbre.personnes.get(id);
  const reference = id !== centre() ? [{ valeur: 'partir', texte: 'Définir comme personne de référence', detail: 'Recentrer les générations et les liens sur cette personne' }] : [];
  const choisi = await menu(id === centre() ? `${p.nom} · Référence` : p.nom, [...reference, ...miseEnValeur(id, agir), { titre: 'Affichage', choix: affichage(id) }, { titre: 'Individu', choix: INDIVIDU, ouvert: true }], { pres });
  if (!choisi) return;
  if (choisi.startsWith('liens:')) { const mode = choisi.slice('liens:'.length); return mode ? agir.lier(id, mode) : agir.lier(); }
  if (choisi === 'page') { if(window.parent!==window)return agir.fiche(id,'profile'); location.hash = adresseFiche(id); return; }
  if (choisi === 'infos') { if(window.parent!==window)return infos(id,agir); viser('infos'); return agir.fiche(id); }   // le tiroir, sur son premier onglet
  if (choisi === 'partir') {
    try { await partirDe(id); dire(`Personne de référence : ${p.nom}`); return (agir.reference ?? agir.redessiner)(id); }
    catch (e) { dire(e.message); return; }
  }
  else if (choisi === 'reafficher') { if (lire().some(f => f.id === id)) retirer(id); else toutAfficher(); }
  else {
    const type = choisi.slice('masquer:'.length), avant = cachees(arbreFamilial(etat.arbre)).size;
    const n = cachees(arbreFamilial(etat.arbre), [...lire(), { type, id }]).size - avant;
    if (!n) return dire('Aucun effet : tout reste relié par une autre branche');
    ajouter(type, id);
    dire(`${pluriel(n)} masquée${n > 1 ? 's' : ''}`);
  }
  agir.redessiner();
}