/** Toucher une carte : le menu de la personne, et son aperçu. */
import { dateCourte } from '../dates.js';
import { centre, etat, partirDe } from '../donnees.js';
import { adresseFiche, viser } from '../ecrans/fiche.js';
import { proches } from '../modele.js';
import { esc } from '../ui/composants.js';
import { menu } from '../ui/menu.js';
import { dire } from '../ui/message.js';
import { ACTIONS, ajouter, cachees, lire, parente, retirer, toutAfficher } from './masques.js';

const pluriel = n => `${n} personne${n > 1 ? 's' : ''}`;
const INDIVIDU = [['famille', 'Famille', 'famille'], ['chrono', 'Chronologie', 'frise'], ['editer', 'Informations', 'modifier'], ['medias', 'Médias', 'documents']];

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

/** Les façons de masquer qui ont un sens pour cette personne, avec leur effet. */
function affichage(id) {
  const { arbre } = etat;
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
  if (id !== centre()) choix.unshift({ valeur: 'partir', texte: '⚓ Partir de cette personne', detail: 'en faire le point de départ' });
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
  const individu = [{ valeur: 'page', texte: 'Ouvrir sa fiche' }, { valeur: 'apercu', texte: 'Aperçu' },
    ...(etat.compte ? INDIVIDU.map(([valeur, texte]) => ({ valeur, texte })) : [])];
  const choisi = await menu(p.nom, [...miseEnValeur(id, agir), { titre: 'Affichage', choix: affichage(id) }, { titre: 'Individu', choix: individu, ouvert: true }], { pres });
  if (!choisi) return;
  if (choisi.startsWith('liens:')) { const mode = choisi.slice('liens:'.length); return mode ? agir.lier(id, mode) : agir.lier(); }
  if (choisi === 'page') { location.hash = adresseFiche(id); return; }
  if (choisi === 'apercu') return apercu(id, pres);
  const onglet = INDIVIDU.find(([v]) => v === choisi)?.[2];
  if (onglet) { viser(onglet); return agir.fiche(id); }
  if (choisi === 'partir') { await partirDe(id); dire(`Point de départ : ${p.nom}`); }
  else if (choisi === 'reafficher') { if (lire().some(f => f.id === id)) retirer(id); else toutAfficher(); }
  else {
    const type = choisi.slice('masquer:'.length), avant = cachees(etat.arbre).size;
    const n = cachees(etat.arbre, [...lire(), { type, id }]).size - avant;
    if (!n) return dire('Aucun effet : tout reste relié par une autre branche');
    ajouter(type, id);
    dire(`${pluriel(n)} masquée${n > 1 ? 's' : ''}`);
  }
  agir.redessiner();
}
