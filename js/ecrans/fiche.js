import { UI } from '../../components/ui/index.js';
import { age, generationsDe } from '../annuaire.js';
import { ajouter, toutAfficher } from '../arbre/masques.js';
import { centre, etat, modifier, partirDe } from '../donnees.js';
import { NIVEAUX } from '../filtres.js';
import { chronologie, dateEnClair, arbreFamilial } from '../modele.js';
import { adresseFichier, envoyer } from '../serveur.js';
import { televerser } from '../televersement.js';
import { bouton, carte, esc, onglets, paragraphes, vide } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { vie } from '../ui/personne.js';
import { famille } from './fiche-famille.js';
import { monterMedias } from './fiche-medias.js';
import { formulaire } from './edition.js';

const ou = e => [e.date && dateEnClair(e.date), e.lieu].filter(Boolean).join(', ');
const proprietaire = () => Boolean(etat.compte);

function informations(arbre, p) {
  const ans = age(p), generation = generationsDe(arbreFamilial(arbre), centre()).get(p.id);
  const dit = (nom, valeur) => (valeur || valeur === 0 ? `<dt>${nom}</dt><dd>${esc(valeur)}</dd>` : '');
  // l'essentiel d'abord, toujours affiché, même inconnu
  const rang = (nom, html) => `<dt>${nom}</dt><dd>${html || '—'}</dd>`;
  const evenement = e => (e ? esc(ou(e) || 'date inconnue') : '');
  const qui = id => arbre.personnes.get(id);
  const nom = q => `<a class="puce" href="#" data-fiche="${esc(q.id)}">${esc(q.nom)}</a>`;
  const couples = p.enCouple.map(r => arbre.familles.get(r)).filter(Boolean);
  const unions = couples.map(f => [qui(f.conjoints.find(c => c !== p.id)), f]).filter(([q]) => q);
  const conjoints = unions.map(([q, f]) => rang({ M: 'Mari', F: 'Femme' }[q.sexe] ?? 'Conjoint',
    `${nom(q)}${f.mariage ? `<small>mariage ${esc(ou(f.mariage))}</small>` : ''}${f.divorce ? '<small>divorcés / séparés</small>' : ''}`)).join('');
  const liens = ids => ids.map(qui).filter(Boolean).map(nom).join('');
  const faits = rang('Nom', esc(p.patronyme)) + rang('Prénom', esc(p.prenom))
    + (conjoints || rang({ M: 'Femme', F: 'Mari' }[p.sexe] ?? 'Conjoint', ''))
    + rang('Naissance', evenement(p.naissance)) + rang('Décès', evenement(p.deces))
    + rang('Parents', liens(arbre.familles.get(p.chezParents[0])?.conjoints ?? []))
    + rang('Enfants', liens(couples.flatMap(f => f.enfants)))
    + dit('Âge', ans === null ? '' : `${ans} ans`) + dit('Génération', generation > 0 ? `+${generation}` : generation)
    + dit('Nom de naissance', p.nomNaissance) + dit('Cause du décès', p.cause) + dit('Genre', { M: 'Homme', F: 'Femme' }[p.sexe])
    + dit('Métier', p.metier) + dit('Sûreté', NIVEAUX[p.niveau] ?? 'À documenter');
  const texte = (titre, l) => (l.length ? `<div class="carte-corps"><h2>${titre}</h2>${paragraphes(l)}</div>` : '');
  return `<dl class="faits">${faits}</dl>${texte('Notes', p.notes)}${texte('Sources', p.sources)}`;
}

/** Ce qui agit sur l'arbre, sous les informations. */
const actions = p => `<div class="outils">${(p.entourage?[]:[['data-partir', '⚓ Partir de cette personne'], ['data-lignee="seulAsc"', '↑ Ses ancêtres'], ['data-lignee="seulDesc"', '↓ Ses descendants']])
  .map(([attrs, texte]) => bouton(texte, { genre: 'doux', attrs })).join('')}${proprietaire() ? bouton('Catégorie : '+(p.entourage?'Entourage':'Famille'), { genre:'doux', attrs:'data-categorie-personne' })+bouton('Supprimer cette personne', { genre: 'doux danger', attrs: 'data-supprimer' }) : ''}</div>`;

/** Les proches en schéma, puis de quoi en ajouter. */
function entourage(arbre, p, serre) {
  if(p.entourage)return vide('Cette fiche est classée Entourage, hors arbre. Replacez-la dans l’arbre pour ajouter une parenté.');
  const complet = (arbre.familles.get(p.chezParents[0])?.conjoints.length ?? 0) >= 2;
  const ajouts = [['parent', 'Parent'], ['conjoint', 'Conjoint'], ['enfant', 'Enfant'], ['frere', 'Frère ou sœur']].filter(([l]) => l !== 'parent' || !complet);
  return famille(arbre, p, serre) + (proprietaire() ? `<div class="outils centre">${ajouts.map(([l, nom]) => bouton(`＋ ${nom}`, { genre: 'doux', attrs: `data-ajouter="${l}"` })).join('')}</div>` : '');
}

function frise(arbre, p) {
  const lignes = chronologie(arbre, p).map(e => `<li>${e.qui ? `<a data-fiche="${esc(e.qui)}" href="#">` : '<div>'}<small>${esc(dateEnClair(e.date))}${e.age === null ? '' : ` · ${e.age} ans`}</small><strong>${esc(e.titre)}</strong>${e.lieu ? `<span>${esc(e.lieu)}</span>` : ''}${e.qui ? '</a>' : '</div>'}</li>`).join('');
  return lignes ? `<ol class="frise">${lignes}</ol>` : vide('Aucune date connue.');
}

const ONGLETS = { infos: 'Informations', famille: 'Famille', frise: 'Chronologie', documents: 'Médias' };
let onglet = 'infos', dernier = '', vise = '';

/** La fiche en pleine page (les autres s'ouvrent par-dessus, dans le tiroir). */
export const adresseFiche = id => `personnes/${encodeURIComponent(`fiche:${id}`)}`;

/** La prochaine fiche s'ouvre sur cet onglet, ou sur « modifier ». */
export const viser = cible => { vise = cible; };

/** Le corps d'une rubrique, dans sa carte ; `titre` seulement en pleine page. */
function rubrique(cle, p, titre = '') {   // sans titre : on est dans le tiroir
  const corps = cle === 'infos' ? informations(etat.arbre, p)
    : `<div class="carte-corps" data-corps="${cle}">${cle === 'famille' ? entourage(etat.arbre, p, !titre) : cle === 'frise' ? frise(etat.arbre, p) : ''}</div>`;
  return `<div class="rubrique r-${cle}">${carte(corps, { titre })}${cle === 'infos' ? actions(p) : ''}</div>`;
}

/** `page` : toutes les rubriques à la fois ; sinon une par onglet. */
export function monterFiche(zone, p, aller, situer, { page = false } = {}) {
  if (p.id !== dernier) { onglet = 'infos'; dernier = p.id; }
  const cible = vise;
  vise = '';
  if (ONGLETS[cible]) onglet = cible;
  const relire = () => monterFiche(zone, etat.arbre.personnes.get(p.id), aller, situer, { page });
  const essayer = async travail => {
    try { await travail(); dire('Enregistré'); relire(); } catch (e) { dire(e.message); }
  };
  const image = p.photo ? `<img class="avatar grand" src="${esc(adresseFichier(p.photo))}" alt="">` : '';
  const photo = `${UI.label("class=\"bouton doux\"", `${p.photo ? 'Changer la photo' : 'Ajouter une photo'}${UI.input("type=\"file\" accept=\"image/*\" data-portrait hidden")}`)}${p.photo ? bouton('Retirer la photo', { genre: 'doux', attrs: 'data-sans-photo' }) : ''}`;
  const boutons = `${proprietaire() ? bouton('Modifier', { attrs: 'data-modifier' }) : ''}${page ? '' : bouton('Ouvrir sa fiche', { genre: 'doux', href: `#${adresseFiche(p.id)}` })}${p.entourage?'':bouton('Localiser sur l’arbre', { genre: 'doux', attrs: `data-situer="${esc(p.id)}"` })}${proprietaire() ? photo : ''}`;
  zone.innerHTML = `<div class="identite">${image}<div><h1>${esc(p.nom)}</h1><p>${esc(vie(p))}${p.entourage?' · Entourage hors arbre':''}</p></div></div><div class="outils">${boutons}</div>` + (page
    ? `<div class="fiche-colonnes"><div>${rubrique('infos', p, 'Informations')}${rubrique('frise', p, 'Chronologie')}</div><div>${rubrique('famille', p, 'Famille')}${rubrique('documents', p, 'Médias')}</div></div>`
    : onglets('data-onglet', Object.entries(ONGLETS), onglet) + rubrique(onglet, p));
  zone.onsubmit = zone.ondragstart = zone.ondragend = zone.ondragover = zone.ondrop = null;
  const medias = zone.querySelector('[data-corps=documents]');
  if (medias) monterMedias(medias, p, relire);
  const schema = zone.querySelector('.arbre-proche'), ici = schema?.querySelector('.ici');
  if (ici) schema.scrollLeft = ici.offsetLeft - (schema.clientWidth - ici.offsetWidth) / 2;

  zone.onclick = async e => {
    const b = e.target.closest('[data-onglet],[data-modifier],[data-ajouter],[data-supprimer],[data-sans-photo],[data-partir],[data-lignee]');
    if (!b) return;
    if (b.hasAttribute('data-categorie-personne')) {
      const cat=p.entourage?'famille':'entourage';
      if(confirm(`${p.nom} : ${p.entourage?'remettre dans l’arbre':'classer hors arbre'} ? La fiche entière est conservée.`))return essayer(()=>modifier([{op:'personne.categorie',id:p.id,categorie:cat}]));
      return;
    }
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