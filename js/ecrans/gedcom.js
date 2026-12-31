/** GEDCOM, sur une page comme en production : sauvegarder, exporter, rattacher, importer. */
import { fabriquer, ouvrir } from '../archive-arbre.js';
import { etat } from '../donnees.js';
import { modele } from '../modele.js';
import { telecharger } from '../telecharger.js';
import { bouton, carte, esc } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { ACCEPTES, importerOuvert } from './fichiers.js';
import { monterRattacher } from './rattacher.js';
import { monterSauvegardes } from './sauvegardes.js';

const nomArbre = () => (etat.fichier || 'arbre').replace(/\.(ged|zip|gdz)$/i, '');
const corps = (id, titre, sous, contenu = '') => carte(`<div class="carte-corps" id="corps-${id}">${contenu}</div>`, { titre, sous, classe: `gedcom-${id}` });

const exporter = () => corps('exporter', 'Exporter le GEDCOM complet', `${etat.arbre?.personnes.size ?? 0} fiches, y compris les personnes classées hors arbre. Le marqueur JigoGen est conservé ; un autre logiciel peut les afficher dans son arbre. Les dossiers de recherche indépendants sont conservés dans la sauvegarde complète du site.`,
  `<div class="outils">${bouton('Exporter en .zip (avec photos)', { attrs: 'data-zip' })}${bouton('Exporter en .ged', { genre: 'doux', attrs: 'data-ged' })}</div>`);

function apercu(f) {
  const a = f && modele(f.texte);
  const detail = a ? `${a.personnes.size} personnes · ${a.familles.size} familles${f.medias.length ? ` · ${f.medias.length} photos` : ''}` : 'Touchez pour le sélectionner';
  return `<label class="depot"><strong>${esc(f?.nom ?? 'Choisissez votre fichier')}</strong><small>${detail}</small><input type="file" accept="${ACCEPTES}" hidden></label>
    ${bouton('Remplacer mon arbre', { attrs: `data-importer${f ? '' : ' disabled'}` })}`;
}

const MODE_EMPLOI = [['Choisissez votre fichier GEDCOM', 'Un .ged, ou un .zip avec les photos.'], ['Vérifiez l’aperçu', 'Nombre de personnes et de familles.'],
  ['Confirmez l’import', 'Il remplace l’arbre affiché.']];
const emploi = () => carte(`<ol class="frise carte-corps">${MODE_EMPLOI.map(([t, d]) => `<li><strong>${t}</strong><small>${d}</small></li>`).join('')}</ol>`, { titre: 'Comment ça marche' });

/** `vers` : la carte à montrer, selon l'entrée de menu touchée. */
export function ecranGedcom(vers) {
  return (zone, { recharger, seulement }) => {
    const compte = Boolean(etat.compte), arbre = Boolean(etat.arbre);
    // « seulement » : la nouvelle interface sépare les sauvegardes des échanges de fichiers
    const garde = seulement !== 'echange', echange = seulement !== 'sauvegardes';
    zone.innerHTML = `${seulement ? '' : '<div class="tete"><div><h1>GEDCOM</h1><p>Le format d’échange de tous les logiciels de généalogie.</p></div></div>'}${
      compte && garde ? corps('sauvegardes', 'Sauvegardes', 'Des copies de mon arbre, à restaurer au besoin') : ''}${arbre && echange ? exporter() : ''}${
      compte && arbre && echange ? corps('rattacher', 'Rattacher l’arbre d’un proche', 'Ajoute sa famille à la mienne, sans rien remplacer') : ''}${
      compte && echange ? `<div class="deux-cartes">${corps('importer', 'Importer un fichier', '.ged ou .zip', apercu(null))}${emploi()}</div>` : ''}`;
    const q = id => zone.querySelector(`#corps-${id}`);
    if (compte && garde) monterSauvegardes(q('sauvegardes'), { recharger });
    if (compte && arbre && echange) monterRattacher(q('rattacher'), { recharger });
    let choisi = null;
    q('importer')?.addEventListener('change', async e => {
      try { choisi = await ouvrir(e.target.files[0]); q('importer').innerHTML = apercu(choisi); } catch (err) { dire(err.message); }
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
