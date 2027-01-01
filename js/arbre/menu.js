import { arbreFamilial } from '../modele.js';
/** Toucher une carte : le menu de la personne, et son aperçu. */
import { dateCourte } from '../dates.js';
import { centre, etat, partirDe } from '../donnees.js';
import { adresseFiche, informations, viser } from '../ecrans/fiche.js';
import { proches } from '../modele.js';
import { esc } from '../ui/composants.js';
import { menu } from '../ui/menu.js';
import { dire } from '../ui/message.js';
import { ACTIONS, ajouter, cachees, lire, parente, retirer, toutAfficher } from './masques.js';

const pluriel = n => `${n} personne${n > 1 ? 's' : ''}`;
const INDIVIDU = [{ valeur: 'apercu', texte: 'Aperçu' }, { valeur: 'infos', texte: 'Informations' }, { valeur: 'page', texte: 'Ouvrir sa fiche' }];

/** L'essentiel d'une personne ; toucher un proche montre le sien. */
async function apercu(id, pres) {
  const p = etat.arbre.personnes.get(id);
  const date = e => [dateCourte(e?.date), e?.lieu].filter(Boolean).join(' · ');
  const proche = q => `<button type="button" class="puce" value="${esc(q.id)}">${esc(q.nom)}</button>`;
  const [parents, , , enfants] = proches(etat.arbre, p).map(([, l]) => l.map(proche).join(''));
  const mariages = p.enCouple.map(r => etat.arbre.familles.get(r)).map(f => {
    const q = etat.arbre.personnes.get(f?.conjoints.find(c => c !== id));
    return q ? `<div>${proche(q)}${date(f.mariage) ? `<small>${esc(date(f.mariage))}</small>` : ''}${f.divorce ? '<small>divorcés / séparés</small>' : ''}</div>` : '';
  }).join('');
  const rang = (titre, html) => (html ? `<dt>${titre}</dt><dd>${html}</dd>` : '');
  const autre = await menu(p.nom, [], { pres, contenu: `<dl class="faits">${rang('Naissance', esc(date(p.naissance)))}${rang('Décès', esc(date(p.deces)))}${
    rang('Parents', parents)}${rang('Mariage', mariages)}${rang('Enfants', enfants)}</dl>` });
  if (autre) apercu(autre, pres);
}

/** Informations détaillées, sans quitter l'arbre. Les liens restent dans la fenêtre. */
async function infos(id, pres, agir) {
  const p = etat.arbre.personnes.get(id);
  if (!p) return;
  const proche = q => `<button type="button" class="puce" value="${esc(q.id)}">${esc(q.nom)}</button>`;
  const choix = await menu(`Informations · ${p.nom}`, [{ valeur: 'ouvrir-fiche', texte: 'Ouvrir sa fiche' }], {
    pres, classe: 'menu-informations', contenu: informations(etat.arbre, p, proche),
  });
  if (choix === 'ouvrir-fiche') return agir.fiche(id, 'profile');
  if (choix && etat.arbre.personnes.has(choix)) return infos(choix, pres, agir);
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
  if (choisi === 'apercu') return apercu(id, pres);
  if (choisi === 'infos') { if(window.parent!==window)return infos(id,pres,agir); viser('infos'); return agir.fiche(id); }   // le tiroir, sur son premier onglet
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
