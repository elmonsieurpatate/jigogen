import { UI } from '../../components/ui/index.js';
import { fabriquer, ouvrir } from '../archive-arbre.js';
import { etat } from '../donnees.js';
import { adresseArchiveArbre } from '../serveur.js';
import { formulaireComplet, monterImportComplet, proprietaire } from './import-arbre-complet.js';
import { modele } from '../modele.js';
import { telecharger } from '../telecharger.js';
import { aide, bouton, carte, esc, groupe, icone, ligne } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { ACCEPTES, importerOuvert } from './fichiers.js';
import { monterRattacher } from './rattacher.js';
import { monterSauvegardes } from './sauvegardes.js';

const nomArbre = () => (etat.fichier || 'arbre').replace(/\.(ged|zip|gdz)$/i, '');
const corps = (id, titre, sous, contenu = '') => carte(`<div class="carte-corps" id="corps-${id}">${contenu}</div>`, { titre, sous, classe: `gedcom-${id}` });

const exporter = () => corps('exporter', 'Exporter cet arbre', `${etat.arbre?.personnes.size ?? 0} fiches, y compris les personnes hors arbre. Choisissez ce que vous souhaitez emporter.`,
  groupe('', [
    ligne({titre:'GEDCOM seul (.ged)', detail:'Personnes, familles, événements et sources, sans les fichiers.', avant:icone('biblio'), apres:icone('telecharger'), attrs:'data-ged', classe:'entier'}),
    ligne({titre:'GEDCOM + fichiers liés (.zip)', detail:'Arbre, photos, scans et PDF référencés dans le GEDCOM.', avant:icone('image'), apres:icone('telecharger'), attrs:'data-zip', classe:'entier'}),
    proprietaire(etat.compte)?ligne({titre:'Arbre JigoGen complet (.zip)', detail:'Arbre, documents, sources, dossiers, classement, recherches, entourage et réglages de cet arbre.', avant:icone('dossier'), apres:icone('telecharger'), href:adresseArchiveArbre(),attrs:'data-zip-complet download',classe:'entier'}):''
  ].join(''))+aide('Le GEDCOM est destiné aux échanges entre logiciels. Le ZIP complet JigoGen conserve aussi votre organisation ; il ne concerne que cet arbre.'));


function apercu(f) {
  const a = f && modele(f.texte);
  const detail = a ? `${a.personnes.size} personnes · ${a.familles.size} familles${f.medias.length ? ` · ${f.medias.length} photos` : ''}` : 'Touchez pour le sélectionner';
  return `${UI.label("class=\"depot\"", `<strong>${esc(f?.nom ?? 'Choisissez votre fichier')}</strong><small>${detail}</small>${UI.input(`type="file" accept="${ACCEPTES}" hidden`)}`)}
    ${bouton('Remplacer mon arbre', { attrs: `data-importer${f ? '' : ' disabled'}` })}`;
}

const MODE_EMPLOI = [['Choisissez votre fichier GEDCOM', 'Un .ged, ou un .zip GEDCOM avec les pièces liées.'], ['Vérifiez l’aperçu', 'Nombre de personnes et de familles.'],
  ['Confirmez l’import', 'Il remplace l’arbre affiché.']];
const emploi = () => carte(`<ol class="frise carte-corps">${MODE_EMPLOI.map(([t, d]) => `<li><strong>${t}</strong><small>${d}</small></li>`).join('')}</ol>`, { titre: 'Comment ça marche' });

/** `vers` : la carte à montrer, selon l'entrée de menu touchée. */
export function ecranGedcom(vers) {
  return (zone, { recharger, seulement, archiveImportee }) => {
    const compte = Boolean(etat.compte), arbre = Boolean(etat.arbre);
    // « seulement » : la nouvelle interface sépare les sauvegardes des échanges de fichiers
    const garde = seulement !== 'echange', echange = seulement !== 'sauvegardes';
    zone.innerHTML = `${seulement ? '' : '<div class="tete"><div><h1>GEDCOM</h1><p>Le format d’échange de tous les logiciels de généalogie.</p></div></div>'}${compte && garde ? corps('sauvegardes', 'Sauvegardes', 'Des copies de mon arbre, à restaurer au besoin') : ''}${arbre && echange ? exporter() : ''}${compte && arbre && echange ? corps('rattacher', 'Rattacher l’arbre d’un proche', 'Ajoute sa famille à la mienne, sans rien remplacer') : ''}${compte && echange ? `<div class="deux-cartes">${corps('importer', 'Importer un GEDCOM', '.ged ou .zip GEDCOM · remplace l’arbre affiché', apercu(null))}${emploi()}</div>` : ''}${compte && echange && proprietaire(etat.compte)?corps('importer-complet','Importer un arbre JigoGen complet','Archive native .zip · crée un nouvel arbre',formulaireComplet()):''}`;
    const q = id => zone.querySelector(`#corps-${id}`);
    if (compte && garde) monterSauvegardes(q('sauvegardes'), { recharger });
    if (compte && arbre && echange) monterRattacher(q('rattacher'), { recharger });
    monterImportComplet(q('importer-complet'), { archiveImportee });
    let choisi = null;
    q('importer')?.addEventListener('change', async e => {
      try { choisi = e.target.files[0] ? await ouvrir(e.target.files[0]) : null; q('importer').innerHTML = apercu(choisi); } catch (err) { choisi = null; q('importer').innerHTML = apercu(null); dire(err.message); }
    });
    zone.onclick = async e => {
      const b = e.target.closest('[data-zip],[data-ged],[data-importer]');
      if (!b) return;
      try {
        if (b.hasAttribute('data-ged')) telecharger(new Blob([`\uFEFF${etat.gedcom}`], { type: 'text/plain' }), `${nomArbre()}.ged`);
        else if (b.hasAttribute('data-zip')) {
          dire('Préparation du .zip…');
          const { blob, manquants } = await fabriquer(etat.gedcom, `${nomArbre()}.ged`);
          if (manquants) dire(`${manquants} photo(s) introuvable(s)`);
          telecharger(blob, `${nomArbre()}.zip`);
        } else if (await importerOuvert(choisi)) await recharger('personnes');
      } catch (err) { dire(err.message); }
    };
    if (!seulement && vers !== 'sauvegardes') zone.querySelector(`.gedcom-${vers}`)?.scrollIntoView();
  };
}