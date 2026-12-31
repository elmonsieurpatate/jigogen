/** La carte « Rattacher » : son fichier, la personne commune, vérifier, ajouter. */
import { deposerPhotos, ouvrir } from '../archive-arbre.js';
import { etat } from '../donnees.js';
import { fusionner } from '../fusion.js';
import { modele } from '../modele.js';
import { envoyer } from '../serveur.js';
import { bouton, groupe, ligne, liste, paragraphes } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { ACCEPTES } from './fichiers.js';

const personne = (nom, titre, arbre, actif) => liste(nom, titre, [['', 'Choisir…'],
  ...[...arbre.personnes.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr')).map(p => [p.id, p.nom])], actif);
const noms = (titre, l) => (l.length ? groupe(`${titre} (${l.length})`, paragraphes(l.slice(0, 40))) : '');

export function monterRattacher(zone, { recharger }) {
  let sien = null, moi = '', lui = '';
  const dessiner = () => {
    const bilan = sien && moi && lui ? fusionner(etat.gedcom, sien.texte, moi, lui) : null;
    zone.innerHTML = `${groupe('', ligne({ titre: sien ? sien.nom : 'Choisir son fichier .ged ou .zip', fichier: ACCEPTES }))}
      ${sien ? `<p>Quelle personne est dans les deux arbres ?</p>${personne('moi', 'Dans mon arbre', etat.arbre, moi)}${personne('lui', 'Dans son fichier', sien.arbre, lui)}` : ''}
      ${bilan ? noms('Ajoutées', bilan.ajoutes) + noms('Déjà dans mon arbre', bilan.communs) + noms('Complétées', bilan.completes) + noms('Gardent leurs parents actuels', bilan.conflits)
        + bouton('Rattacher', { attrs: 'data-rattacher' }) : ''}`;
    zone.onclick = async e => {
      if (!e.target.closest('[data-rattacher]')) return;
      try {
        await envoyer('backups.php', { motif: 'avant-rattachement' });
        const refus = await deposerPhotos(sien.medias, dire);
        if(refus)throw new Error(`Rattachement interrompu : ${refus} pièce(s) non enregistrée(s). L’arbre précédent est intact.`);
        await envoyer('tree.php', { user: etat.compteId, filename: etat.fichier, gedcom: bilan.texte, version: etat.version, mode:'fusion' });
        dire(`${bilan.ajoutes.length} personne(s) ajoutée(s)${refus ? ` ; ${refus} photo(s) refusée(s)` : ''}`);
        recharger('personnes');
      } catch (err) { dire(err.message); }
    };
  };
  zone.onchange = async e => {
    const t = e.target;
    if (t.type === 'file' && t.files[0]) {
      try {
        const f = await ouvrir(t.files[0]);
        sien = { ...f, arbre: modele(f.texte) };
      } catch (err) { dire(err.message); return; }
      lui = '';
    } else if (t.name === 'moi') moi = t.value;
    else if (t.name === 'lui') lui = t.value;
    dessiner();
  };
  dessiner();
}
