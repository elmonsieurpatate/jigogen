import { UI } from '../components/ui/index.js';
import { etat } from '../js/donnees.js';
import { envoyer, lienPartage } from '../js/serveur.js';
import { importer } from '../js/ecrans/fichiers.js';
import { formulaireComplet, monterImportComplet, proprietaire } from '../js/ecrans/import-arbre-complet.js';

const champ = (nom,label,type,attrs='') => UI.field(label,UI.input(`name="${nom}" type="${type}" required ${attrs}`));
const form = (action, titre, champs, bouton) => UI.form(`data-entree="${action}" class="jg-panel v4-porte-form"`, `<h2>${titre}</h2>${champs}${UI.action(bouton,'','type="submit"',true)}`);
const email = champ('email','Adresse e-mail','email','autocomplete="email"');
const mdp = (nouveau=false) => champ('password','Mot de passe','password',nouveau?'autocomplete="new-password" minlength="10"':'autocomplete="current-password"');
export function ouvrirPorte(zone) {
  const echapper=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const choix=etat.compte?.espaces?.filter(e=>e.id!==etat.compteId).map(e=>`<a class="jg-primary" href="?arbre=${e.id}">${echapper(e.nom)}</a>`).join('')??'';
  const contenu = lienPartage ? form('acces','Un arbre partagé avec vous',champ('mot','Mot de passe du lien','password'),'Voir l’arbre')
    : etat.compte ? `<p>Bienvenue ! Votre compte est actif. Commencez par un arbre vide ou importez votre GEDCOM.</p>
      ${choix}${UI.button("class=\"jg-primary\" type=\"button\" data-premier", "Créer un arbre")}${UI.label("class=\"v4-porte-form\"", `Importer un GEDCOM (.ged ou .zip)${UI.input("type=\"file\" accept=\".ged,.zip,.gdz\" data-importer")}`)}${proprietaire(etat.compte)?formulaireComplet({v4:true}):''}`
    : form('login','Mon compte',email+mdp(),'Se connecter')
      + form('acces','Voir l’arbre familial',champ('mot','Mot d’accès','password'),'Consulter')
      + `<details><summary>Créer un compte</summary><p>Une demande est envoyée à l’administrateur avant activation.</p>${form('register','Demander un compte',email+mdp(true),'Envoyer ma demande')}</details>`;
  zone.innerHTML=`<main class="v4-porte"><h1>JigoGen</h1>${contenu}<p data-entree-message role="status"></p></main>`;
  monterImportComplet(zone, {v4:true});
  const message=t=>{zone.querySelector('[data-entree-message]').textContent=t;};
  let occupe=false;
  async function agir(travail) {
    if(occupe)return;occupe=true;zone.setAttribute('aria-busy','true');
    try{await travail();}catch(e){message(e.message);}finally{occupe=false;zone.removeAttribute('aria-busy');}
  }
  zone.addEventListener('submit',e=>{
    const f=e.target.closest('form[data-entree]');if(!f)return;
    e.preventDefault();
    agir(async()=>{
      const data=Object.fromEntries(new FormData(f));
      if(lienPartage)data.lien=lienPartage;
      const r=await envoyer(f.dataset.entree+'.php',data);
      if(r.attente){f.reset();message('Demande envoyée. Vous pourrez vous connecter après validation.');}
      else location.reload();
    });
  });
  zone.addEventListener('click',e=>{
    if(!e.target.closest('[data-premier]'))return;
    agir(async()=>{
      await envoyer('tree.php',{user:etat.compteId,filename:'arbre.ged',gedcom:'0 HEAD\n1 GEDC\n2 VERS 5.5.1\n1 CHAR UTF-8\n0 TRLR\n',version:etat.version});
      location.hash='p=persons&nouveau=1';location.reload();
    });
  });
  zone.addEventListener('change',e=>{
    if(e.target.matches('[data-importer]')&&e.target.files?.[0])agir(async()=>{
      message('Importation en cours…');
      if(await importer(e.target.files[0]))location.reload();else message('Importation interrompue. Vérifiez le fichier.');
    });
  });
}