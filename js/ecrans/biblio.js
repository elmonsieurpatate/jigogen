/** Bibliothèque : un gestionnaire de fichiers, filtrable par personne. */
import { chercher, contexte } from '../biblio.js';
import * as actions from '../biblio/actions.js';
import { elements, extension, rangement } from '../biblio/elements.js';
import { etat } from '../donnees.js';
import { adresseFichier } from '../serveur.js';
import { esc, icone, recherche, rond } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { estImage } from '../televersement.js';
import { propositions } from './propositions.js';

let personne = '', chemin = '/', librairie = null;

/** La librairie et sa feuille ne se chargent qu'ici. */
function charger() {
  librairie ??= Promise.all([import('../../vendor/explorateur/explorateur.js'), new Promise((oui, non) => {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: 'vendor/explorateur/explorateur.css', onload: oui, onerror: non }));
  })]).then(([m]) => m).catch(e => { librairie = null; throw e; });
  return librairie;
}

const dessin = svg => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${svg}</svg>`)}`;
const DOSSIER = dessin('<path d="M5 11a3 3 0 0 1 3-3h10l5 5h17a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#7b92d8"/><path d="M5 19h38v18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="#9db2f0"/>');
const feuille = couleur => dessin(`<path d="M11 6a2 2 0 0 1 2-2h16l10 10v28a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2z" fill="#fff" stroke="${couleur}" stroke-width="2"/><path d="M17 22h15M17 29h15M17 36h9" stroke="${couleur}" stroke-width="2"/>`);
const FEUILLES = { pdf: feuille('#c0453f'), txt: feuille('#4963ae'), url: feuille('#2f855a'), ref: feuille('#8a93a8') };

export function ecranBiblio(zone, { ouvrir }) {
  zone.className = 'ecran-biblio';
  zone.innerHTML = `<div class="biblio-qui"><div class="biblio-choisie"></div>${recherche('Les documents d’une personne…', '')}<div class="propositions"></div></div>
    <div class="biblio-explorateur"><p class="aide">Chargement…</p></div>`;
  const q = s => zone.querySelector(s);
  const champ = q('input'), boite = q('.biblio-explorateur');
  let ctx, noeuds = new Map(), vue = null, parti = false;

  const donnees = () => {
    ctx = contexte(etat.arbre, etat.moi);
    if (!ctx.gens.has(personne)) personne = '';
    const range = rangement(etat.gedcom);
    const liste = personne ? chercher(etat.documents, ctx, { personne }, {}).liste : etat.documents;
    const { elements: items, documents } = elements(liste, range);
    noeuds = new Map(items.map(x => [x.id, x.type === 'folder' ? { dossier: x.id.slice(1) } : { document: documents.get(x.id) }]));
    const image = id => noeuds.get(id)?.document?.vues.find(estImage);
    return {
      elements: items, chemin: noeuds.has(chemin) ? chemin : '/', lecture: !etat.compte, actions: faire,
      apercu: id => (image(id) ? `${adresseFichier(image(id))}&mini=1` : null),
      icone: x => {
        if (x.type === 'folder') return DOSSIER;
        const d = noeuds.get(x.id)?.document;
        return FEUILLES[d ? extension(d) : 'ref'] ?? FEUILLES.ref;
      },
      infos: id => {
        const d = noeuds.get(id)?.document;
        if (!d) return null;
        const noms = d.personnes.map(p => etat.arbre.personnes.get(p)?.nom).filter(Boolean);
        return Object.fromEntries([['Année', d.annee], ['Commune', d.commune], ['Personnes', noms.slice(0, 8).join(', ') + (noms.length > 8 ? ` +${noms.length - 8}` : '')],
          ['État', d.vues.length ? '' : 'Scan manquant']].filter(x => x[1]));
      },
    };
  };
  const bandeau = () => {
    q('.biblio-choisie').innerHTML = personne ? `<span>${icone('personnes')}${esc(etat.arbre.personnes.get(personne).nom)}</span>${rond('fermer', 'Tous les documents', 'data-oublier')}` : '';
  };
  const redessiner = () => {
    if (parti || !vue) return;
    chemin = vue.chemin();
    vue.maj(donnees());
    bandeau();
  };
  /** Écrit, puis montre le résultat ; en cas d'échec, la liste revient à ce que dit le serveur. */
  const essayer = async (travail, message = 'Enregistré') => {
    try {
      const retour = await travail();
      dire(typeof retour === 'string' ? retour : message);
    } catch (e) { dire(e.message); }
    redessiner();
  };
  const documentsDe = () => etat.documents;
  const cibles = ids => ids.map(id => noeuds.get(id)).filter(Boolean);
  const voir = (id, prefixe) => { const d = noeuds.get(id)?.document; if (d) ouvrir(`${prefixe}:${d.cle}`); };
  const faire = {
    ajouter: (fichier, parent) => essayer(async () => {
      if (fichier.type === 'folder') await actions.creerDossier(parent, fichier.name);
      else if (fichier.file) { dire('Envoi…'); await actions.importer(fichier.file, parent); }
    }),
    renommer: (id, nom) => essayer(() => actions.renommer(noeuds.get(id), nom, documentsDe())),
    deplacer: (ids, cible) => essayer(() => actions.deplacer(cibles(ids), cible, documentsDe())),
    supprimer: ids => essayer(async () => {
      const gardes = await actions.supprimer(cibles(ids), documentsDe());
      return gardes ? `Dossier supprimé, ${gardes} document(s) gardé(s)` : 'Supprimé';
    }),
    ouvrir: id => voir(id, 'doc'),
    modifier: id => voir(id, 'modifier'),
    telecharger: id => {
      const d = noeuds.get(id)?.document, f = d?.vues[0] ?? d?.liens[0];
      if (f) window.open(adresseFichier(f), '_blank', 'noopener');
      else dire('Ce document n’a pas de fichier.');
    },
  };

  zone.oninput = e => { if (e.target === champ) q('.propositions').innerHTML = propositions(ctx.proposes, champ.value, p => `data-personne="${esc(p.id)}"`); };
  zone.onclick = e => {
    const b = e.target.closest('[data-personne],[data-oublier]');
    if (!b) return;
    personne = b.dataset.personne ?? '';
    champ.value = '';
    champ.blur();
    q('.propositions').innerHTML = '';
    redessiner();
  };
  zone.rafraichir = redessiner;
  zone.quitter = () => { parti = true; if (vue) { chemin = vue.chemin(); vue.detruire(); } };

  const premieres = donnees();
  bandeau();
  charger().then(m => {
    if (parti) return;
    boite.innerHTML = '';
    vue = m.monter(boite, premieres);
  }).catch(() => { boite.innerHTML = '<p class="erreur">L’explorateur ne s’est pas chargé. Rechargez la page.</p>'; });
}
