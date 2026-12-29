import { age, generationsDe } from '../annuaire.js';
import { ajouter, toutAfficher } from '../arbre/masques.js';
import { centre, etat, modifier, partirDe } from '../donnees.js';
import { NIVEAUX } from '../filtres.js';
import { chronologie, dateEnClair, proches } from '../modele.js';
import { adresseFichier, envoyer } from '../serveur.js';
import { televerser } from '../televersement.js';
import { bouton, esc, groupe, ligne, onglets, paragraphes, vide } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { avatar, lignePersonne, vie } from '../ui/personne.js';
import { famille } from './fiche-famille.js';
import { monterMedias } from './fiche-medias.js';
import { formulaire } from './edition.js';

const ou = e => [e.date && dateEnClair(e.date), e.lieu].filter(Boolean).join(', ');
const fait = (nom, e) => (e ? `<dt>${nom}</dt><dd>${esc(ou(e) || 'date inconnue')}</dd>` : '');
const proprietaire = () => Boolean(etat.compte);

function apercu(arbre, p) {
  const mariages = p.enCouple.map(r => arbre.familles.get(r)?.mariage).filter(Boolean);
  const ans = age(p), generation = generationsDe(arbre, centre()).get(p.id);
  const dit = (nom, valeur) => (valeur || valeur === 0 ? `<dt>${nom}</dt><dd>${esc(valeur)}</dd>` : '');
  const faits = fait('Naissance', p.naissance) + mariages.map(m => fait('Mariage', m)).join('') + fait('Décès', p.deces)
    + dit('Âge', ans === null ? '' : `${ans} ans`) + dit('Génération', generation > 0 ? `+${generation}` : generation)
    + dit('Nom de naissance', p.nomNaissance) + dit('Cause du décès', p.cause) + dit('Genre', { M: 'Homme', F: 'Femme' }[p.sexe])
    + dit('Métier', p.metier) + dit('Sûreté', NIVEAUX[p.niveau] ?? 'À documenter');
  return groupe('Vie', faits && `<dl class="faits">${faits}</dl>`)
    + proches(arbre, p).map(([nom, l]) => groupe(nom, l.map(lignePersonne).join(''))).join('')
    + groupe('Notes', paragraphes(p.notes))
    + groupe('Sources', paragraphes(p.sources))
    + `<h2>Sur l’arbre</h2><div class="outils">${[['partir', 'data-partir', '⚓ Partir de cette personne'], ['', 'data-lignee="seulAsc"', '↑ Ses ancêtres'], ['', 'data-lignee="seulDesc"', '↓ Ses descendants']]
      .map(([, attrs, texte]) => bouton(texte, { genre: 'doux', attrs })).join('')}</div>`
    + (proprietaire() ? groupe('Ajouter à la famille', [['parent', 'Un parent'], ['conjoint', 'Un conjoint'], ['enfant', 'Un enfant'], ['frere', 'Un frère ou une sœur']]
      .filter(([l]) => l !== 'parent' || (arbre.familles.get(p.chezParents[0])?.conjoints.length ?? 0) < 2)
      .map(([l, titre]) => ligne({ titre, attrs: `data-ajouter="${l}"` })).join(''))
      + groupe('', ligne({ titre: 'Supprimer cette personne', attrs: 'data-supprimer', classe: 'danger' })) : '');
}

function frise(arbre, p) {
  const lignes = chronologie(arbre, p).map(e => `<li>${e.qui ? `<a data-fiche="${esc(e.qui)}" href="#">` : '<div>'}<small>${esc(dateEnClair(e.date))}${e.age === null ? '' : ` · ${e.age} ans`}</small><strong>${esc(e.titre)}</strong>${e.lieu ? `<span>${esc(e.lieu)}</span>` : ''}${e.qui ? '</a>' : '</div>'}</li>`).join('');
  return lignes ? `<ol class="frise">${lignes}</ol>` : vide('Aucune date connue.');
}

const ONGLETS = { famille: ['Famille', famille], apercu: ['Aperçu', apercu], frise: ['Chronologie', frise], documents: ['Documents'] };
let onglet = 'famille', dernier = '', vise = '';

/** La fiche en pleine page (les autres s'ouvrent par-dessus, dans le tiroir). */
export const adresseFiche = id => `personnes/${encodeURIComponent(`fiche:${id}`)}`;

/** La prochaine fiche s'ouvre sur cet onglet, ou sur « modifier ». */
export const viser = cible => { vise = cible; };

export function monterFiche(zone, p, aller, situer) {
  if (p.id !== dernier) { if (!etat.compte) onglet = 'apercu'; dernier = p.id; }
  const cible = vise;
  vise = '';
  if (ONGLETS[cible]) onglet = cible;
  const relire = () => monterFiche(zone, etat.arbre.personnes.get(p.id), aller, situer);
  const essayer = async travail => {
    try { await travail(); dire('Enregistré'); relire(); } catch (e) { dire(e.message); }
  };
  const image = p.photo ? `<img class="avatar grand" src="${esc(adresseFichier(p.photo))}" alt="">` : avatar(p, 'grand');
  const photo = proprietaire() ? `<div class="outils centre"><label class="bouton doux">${p.photo ? 'Changer la photo' : 'Photo de profil'}<input type="file" accept="image/*" data-portrait hidden></label>${
    p.photo ? bouton('Retirer la photo', { genre: 'doux', attrs: 'data-sans-photo' }) : ''}</div>` : '';
  zone.innerHTML = `<div class="identite">${image}<div><h1>${esc(p.nom)}</h1><p>${esc(vie(p))}</p></div></div>
    <div class="outils centre">${proprietaire() ? bouton('Modifier', { attrs: 'data-modifier' }) : ''}${bouton('Localiser sur l’arbre', { genre: 'doux', attrs: `data-situer="${esc(p.id)}"` })}</div>${photo}`
    + onglets('data-onglet', Object.entries(ONGLETS).map(([cle, [nom]]) => [cle, nom]), onglet)
    + `<div data-corps>${ONGLETS[onglet][1]?.(etat.arbre, p) ?? ''}</div>`;
  const corps = zone.querySelector('[data-corps]');
  zone.onsubmit = zone.ondragstart = zone.ondragend = zone.ondragover = zone.ondrop = null;
  if (onglet === 'documents') monterMedias(corps, p, relire);
  corps.querySelector('.ici')?.scrollIntoView({ inline: 'center', block: 'nearest' });

  zone.onclick = async e => {
    const b = e.target.closest('[data-onglet],[data-modifier],[data-ajouter],[data-supprimer],[data-sans-photo],[data-partir],[data-lignee]');
    if (!b) return;
    if (b.hasAttribute('data-partir')) return essayer(() => partirDe(p.id));
    if (b.dataset.lignee) { toutAfficher(); ajouter(b.dataset.lignee, p.id); situer(p.id); return; }
    if (b.hasAttribute('data-sans-photo')) return essayer(() => modifier([{ op: 'portrait.definir', id: p.id, chemin: '' }]));
    const retour = id => (id && id !== p.id ? aller(id) : relire());
    if (b.dataset.onglet) { onglet = b.dataset.onglet; relire(); }
    else if (b.hasAttribute('data-modifier')) formulaire(zone, p, '', retour);
    else if (b.dataset.ajouter) formulaire(zone, p, b.dataset.ajouter, retour);
    else if (b.hasAttribute('data-supprimer')) {
      if (!confirm(`Supprimer ${p.nom} ? Une sauvegarde est faite avant.`)) return;
      try { await envoyer('backups.php', { motif: 'avant-suppression' }); await modifier([{ op: 'personne.supprimer', id: p.id }]); aller(''); dire('Supprimé'); } catch (err) { dire(err.message); }
    }
  };
  zone.onchange = e => {                  // la photo de profil
    const f = e.target.hasAttribute('data-portrait') && e.target.files[0];
    if (!f) return;
    dire('Envoi…');
    essayer(async () => {
      const chemin = await televerser(f);
      try { await modifier([{ op: 'portrait.definir', id: p.id, chemin }]); } catch (err) {
        await envoyer('media.php', { supprimer: chemin });        // pas de fichier orphelin
        throw err;
      }
    });
  };
  if (cible === 'modifier' && proprietaire()) formulaire(zone, p, '', id => (id && id !== p.id ? aller(id) : relire()));
}
