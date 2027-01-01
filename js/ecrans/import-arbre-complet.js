/** Formulaire commun : l'accueil sans arbre et Import / export emploient le même parcours. */
import { UI } from '../../components/ui/index.js';
import { importerArchiveComplete } from '../archive-complete.js';
import { aide, bouton } from '../ui/composants.js';

export const proprietaire = compte => Boolean(compte && (!compte.espace || compte.espace.role === 'owner'));

export function formulaireComplet({ v4 = false } = {}) {
  const champ = (titre, attributs) => UI.field(titre, UI.input(attributs), v4 ? '' : 'class="champ"');
  return UI.form(`data-import-complet${v4?' class="jg-panel v4-porte-form"':''}`, `${v4?'<h2>Importer un arbre JigoGen complet</h2>':''}
    ${aide('Crée un <strong>nouvel arbre privé</strong> à partir d’une archive JigoGen complète. Aucun arbre existant n’est remplacé.')}
    ${champ('Archive JigoGen (.zip)', 'type="file" name="fichier" accept=".zip,application/zip" required')}
    ${champ('Nom du nouvel arbre (facultatif)', 'name="nom" maxlength="100" placeholder="Nom de l’arbre dans l’archive"')}
    ${v4?UI.action('Importer comme nouvel arbre','','type="submit"',true):`<div class="outils">${bouton('Importer comme nouvel arbre',{attrs:'type="submit"'})}</div>`}
    <p data-import-complet-etat class="aide" role="status" aria-live="polite"></p>`);
}

export function monterImportComplet(zone, { archiveImportee, v4 = false } = {}) {
  if(!zone)return;
  zone.addEventListener('submit',async e=>{
    const f=e.target.closest('form[data-import-complet]');if(!f)return;
    e.preventDefault();
    const fichier=f.elements.fichier.files[0],nom=f.elements.nom.value,etat=f.querySelector('[data-import-complet-etat]');
    const controles=[...f.querySelectorAll('input,button')];if(controles.some(el=>el.disabled))return;
    if(!fichier||!fichier.size){etat.textContent='Choisissez un fichier non vide.';return;}
    controles.forEach(el=>{el.disabled=true;});
    f.setAttribute('aria-busy','true');
    try{
      const r=await importerArchiveComplete(fichier,nom,n=>{etat.textContent=n===100?'Validation et création du nouvel arbre…':`Envoi : ${n} %`;});
      const destination=new URL('../../',import.meta.url);destination.searchParams.set('arbre',r.espace.id);
      const avertissements=Array.isArray(r.avertissements)?r.avertissements.filter(a=>typeof a==='string'):[];
      etat.textContent=[`Arbre « ${r.espace.nom} » importé. Aucun autre arbre n’a été modifié.`,...avertissements].join(' ');
      etat.insertAdjacentHTML('afterend',bouton('Ouvrir le nouvel arbre',{href:destination.href,attrs:`target="_top" data-arbre-importe="${r.espace.id}"`,genre:v4?'jg-primary':''}));
      archiveImportee?.(r.espace);
    }catch(err){
      controles.forEach(el=>{el.disabled=false;});etat.textContent=err.message;
    }finally{f.removeAttribute('aria-busy');}
  });
}
