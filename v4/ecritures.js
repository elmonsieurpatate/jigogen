/**
 * Ce que les formulaires de la maquette enregistrent, avec les API du site :
 * l'arbre (modifier.php), les notes (notes.php), les fichiers (media.php) et
 * le rangement de la médiathèque (classement.php). Après chaque écriture tout
 * est relu : l'écran montre ce que le serveur a gardé.
 */
import { envoyerOperations, purgerContexte } from '../js/donnees.js';
import { deposer as deposerServeur, envoyer as envoyerServeur } from '../js/serveur.js';

import { commandesPersonnes,idDe } from './commandes-personnes.js?v=20270101-ficheunique1';
import { dateGedcom } from './date.js';
export { dateGedcom } from './date.js';

export function ecritures(relire) {
  let relectureNecessaire=false, enCours=false, effectuees=0;
  const envoyer=async (...args)=>{const r=await envoyerServeur(...args);effectuees++;return r;};
  const deposer=async (...args)=>{const r=await deposerServeur(...args);effectuees++;return r;};
  /** Des opérations sur l'arbre, puis tout relire ; rend les identifiants créés. */
  async function arbre(operations) {
    const r=await envoyerOperations(operations);
    if(operations.length)effectuees++;
    return r;
  }
  /** Fait, relit, et rend le message d'erreur (null si tout va bien). */
  async function faire(travail) {
    if (relectureNecessaire) return { erreur: 'Rechargez la page avant une autre modification.', statut: 'echec' };
    if(enCours)return {erreur:'Une autre modification est en cours. Attendez son résultat.',statut:'echec'};
    enCours=true;effectuees=0;
    try {
      let resultat;
      try { resultat=await travail(); }
      catch(e){
        if(e.statut===401){ purgerContexte(); dispatchEvent(new Event('v4-session-invalide')); if(!window.V4sessionTerminee)location.replace(location.pathname+location.search); }
        if(effectuees>0||e.statut===409||e.statut===401||e.statut>=500||e instanceof TypeError){
          relectureNecessaire=true;
          const partiel=effectuees>0?' Une partie de cette opération a déjà été enregistrée.':'';
          return {erreur:e.message+partiel+' Rechargez et vérifiez les données avant de recommencer.',statut:'a_verifier'};
        }
        return {erreur:e.message,statut:'echec'};
      }
      try { await relire(); }
      catch {
        relectureNecessaire=true;
        return {resultat,erreur:null,statut:'enregistre',avertissement:'Enregistré sur le serveur, mais la relecture a échoué. Rechargez la page avant une autre modification.'};
      }
      return {resultat,erreur:null,statut:'enregistre'};
    }finally{enCours=false;}
  }

  const commandes=commandesPersonnes(arbre);

  const nomLibre = (fichier, prefixe) => `media/${prefixe}${Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')}.${(fichier.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')}`;

  async function televerser(fichier, prefixe = '') {
    const chemin = nomLibre(fichier, prefixe), f = new FormData();
    f.set('path', chemin);
    f.set('file', fichier);
    await deposer(f);
    return chemin;
  }
  const photo = async (i, fichier) => arbre([{ op: 'portrait.definir', id: idDe(i), chemin: await televerser(fichier) }]);

  // ── Médiathèque et notes ──

  const portable = corps => Object.fromEntries(Object.entries(corps).map(([cle,v])=>[cle,['contenu','texte_html'].includes(cle)&&typeof v==='string'?(window.V4mediaUtil?.conserverHTML(v)??v):v]));
  const classer = (cle, valeurs) => envoyer('classement.php', { cle, ...portable(valeurs) });
  const notes = corps => envoyer('notes.php', portable(corps));
  const personnes = liste => [...new Set(liste.map(idDe))];
  const numeroDe = dossier => (/^note-(\d+)$/.exec(dossier)?.[1] ?? null);
  /** Un dossier de la maquette, tel qu'on le retient. */
  const retenu = dossier => {
    if(dossier.startsWith('sources-person-'))dossier='person-'+dossier.slice('sources-person-'.length)+':sources';
    if(!dossier.startsWith('person-'))return dossier;
    const valeur=dossier.slice(7),m=/^(@[^@]+@)(?::([a-z][a-z0-9_-]*))?$/.exec(valeur),id=m?.[1]??idDe(Number(valeur));
    if(!id||!window.V4.ids.includes(id))throw new Error('Dossier de personne introuvable. Rechargez la page.');
    return 'p:'+id+(m?.[2]?':'+m[2]:'');
  };

  /** Range une note, un dossier ou un média à sa nouvelle place. */
  async function ranger(objet, dossier) {
    if (objet.obje||objet.source) return classer(objet.id, { dossier: retenu(dossier), corbeille: false });
    const parent = numeroDe(dossier);
    await notes({action:'ranger',id:objet.note,parent,classement:parent||dossier==='research'?null:retenu(dossier)});
  }
  async function creer(titre,dossier,{repertoire=false,qui=[],contenu='',fichier='',lien='',description='',texte='',texteHtml=null}={}) {
    const parent=numeroDe(dossier);
    const {note}=await notes({action:'creer',titre,dossier:repertoire,parent,contenu,fichier,lien,description,texte,...(texteHtml===null?{}:{texte_html:texteHtml}),
      classement:parent||dossier==='research'?null:retenu(dossier),personnes:personnes(qui)});
    return `${repertoire?'note-':'n'}${note.id}`;
  }
  const renommer = (objet, titre) => objet.source?arbre([{op:'source.definir',id:objet.source,titre}]):(objet.obje
    ? arbre([{ op: 'media.definir', id: objet.obje, titre, note: objet.texte ?? '' }])
    : notes({ action: 'enregistrer', id: objet.note, version: objet.version, titre }));
  /** Le texte d'un média de l'arbre : un mémo, une transcription, une description. */
  const decrire = async (objet, texte, description=objet.description||'', texteHtml=null) => {
    const riche=texteHtml===null?{}:{texte_html:texteHtml};
    if(objet.source){if(description!==(objet.description||'')||texte!==(objet.texte||''))await arbre([{op:'source.definir',id:objet.source,description,texte}]);await classer(objet.id,riche);}
    else if(objet.obje){if(texte!==(objet.texte||''))await arbre([{op:'media.definir',id:objet.obje,titre:objet.name,note:texte}]);await classer(objet.id,{description,...riche});}
    else await classer(objet.id,{texte,description,...riche});
  };
  /** Retire la personne de l'arbre, après une sauvegarde pour pouvoir revenir en arrière. */
  async function supprimerPersonne(i) {
    const id = idDe(i);
    await envoyer('backups.php', { motif: 'avant-suppression' });
    await arbre([{ op: 'personne.supprimer', id }]);
  }
  const ecrireNote = (objet, titre, contenu, description=objet.description||'') => notes({ action: 'enregistrer', id: objet.note, version: objet.version, titre, description, contenu });
  const associer = (objet, liste) => (objet.obje ? arbre([{ op: 'media.lier', id: objet.obje, personnes: personnes(liste) }]) : classer(objet.id, { personnes: personnes(liste) }));
  const jeter = (objet, corbeille) => classer(objet.id, { corbeille });
  const supprimerDossier = dossier => notes({ action: 'supprimer', id: dossier.note });

  /** Des fichiers déposés : sur la fiche des personnes, sinon dans la médiathèque. */
  async function importer(liste, dossier, qui) {
    const fichiers=Array.from(liste);
    // Figer la sélection et le dossier avant le premier await : un rechargement
    // de cadre peut modifier l’ordre des personnes pendant le téléversement.
    const personnesCibles=personnes(qui);
    const dossierCible=dossier.startsWith('person-')?'person-'+retenu(dossier).slice(2):dossier;
    // Refuser tout format/taille manifestement invalide avant le premier envoi.
    for(const f of fichiers){
      if(!/\.(?:jpeg|jpg|png|webp|gif|pdf|txt|md)$/i.test(f.name))throw new Error(f.name+' : format non accepté (JPEG, PNG, WebP, GIF, PDF ou texte).');
      if(f.size>10*1024*1024)throw new Error(f.name+' : plus de 10 Mo.');
    }
    const textes=new Map();
    for(const fichier of fichiers.filter(f=>/\.(txt|md)$/i.test(f.name))){
      const html='<p>'+(await fichier.text()).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(/\r?\n/g,'<br>')+'</p>';
      if(new TextEncoder().encode(html).length>1024*1024)throw new Error(fichier.name+' : texte supérieur à 1 Mo après mise en forme.');
      textes.set(fichier,html);
    }
    let ajoutes=0;
    for(const fichier of fichiers) {
      if (/\.(txt|md)$/i.test(fichier.name)) {
        await creer(fichier.name,dossierCible,{qui:personnesCibles,contenu:textes.get(fichier)});
      } else if (personnesCibles.length) {
        const chemin = await televerser(fichier);
        const [premier, ...autres] = personnes(personnesCibles);
        const ops=[{ op:'media.ajouter',ref:'mediaNeuf',cible:premier,chemin,titre:fichier.name }];
        if(autres.length)ops.push({op:'media.lier',id:'mediaNeuf',personnes:[premier,...autres]});
        const media=(await arbre(ops)).mediaNeuf;
        if (media) await classer(`o${media}`, { dossier: retenu(dossierCible) });
      } else {
        const chemin = await televerser(fichier, 'note-');
        await creer(fichier.name,dossierCible,{fichier:chemin});
      }
      ajoutes++;
    }
    return ajoutes;
  }


  /** Un ajout à un dossier, quel que soit son nom. */
  async function ajouterDocument(dossier,qui,{type,titre,description='',texte='',texteHtml=null,lien='',fichier=null}){
    const cible=dossier.startsWith('person-')?'person-'+retenu(dossier).slice(2):dossier;
    const ids=personnes(qui),nom=String(titre||fichier?.name||'').trim();
    if(!nom)throw new Error('Indiquez un titre.');
    if(nom.length>180||description.length>5000||texte.length>20000||(texteHtml!==null&&new TextEncoder().encode(texteHtml).length>200000))throw new Error('Le titre ou le texte est trop long.');
    const html=t=>'<p>'+t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])).replace(/\r?\n/g,'<br>')+'</p>';
    const riche=texteHtml===null?{}:{texte_html:texteHtml};
    if(type==='source'){
      const operations=[{op:'source.creer',ref:'sourceNeuve',titre:nom},
        {op:'source.definir',id:'sourceNeuve',titre:nom,description,texte,lien}];
      const ref=(await arbre(operations)).sourceNeuve;
      await classer('s'+ref,{dossier:retenu(cible),personnes:ids,...riche});return 's'+ref;
    }
    if(type==='texte')return creer(nom,cible,{qui:ids,contenu:texteHtml??html(texte),description});
    if(type==='lien'){
      try{const u=new URL(lien);if(!['http:','https:'].includes(u.protocol)||lien.length>4096)throw Error();}catch{throw new Error('Adresse HTTP ou HTTPS valide obligatoire.');}
      if(!ids.length)return creer(nom,cible,{lien,description,texte,texteHtml});
      const [premier,...autres]=ids,ops=[{op:'lien.ajouter',ref:'mediaNeuf',cible:premier,url:lien,titre:nom}];
      if(texte)ops.push({op:'media.definir',id:'mediaNeuf',titre:nom,note:texte});
      if(autres.length)ops.push({op:'media.lier',id:'mediaNeuf',personnes:ids});
      const media=(await arbre(ops)).mediaNeuf;await classer('o'+media,{dossier:retenu(cible),description,...riche});return 'o'+media;
    }
    if(!fichier||!/\.(?:jpeg|jpg|png|webp|gif|pdf|txt|md)$/i.test(fichier.name)||fichier.size<=0||fichier.size>10*1024*1024)throw new Error('Choisissez une image, un PDF ou un texte de 10 Mo maximum.');
    if(type==='image'&&!/\.(?:jpg|jpeg|png|webp|gif)$/i.test(fichier.name))throw new Error('Choisissez une image ou changez le type.');
    if(/\.(txt|md)$/i.test(fichier.name))return creer(nom,cible,{qui:ids,contenu:html(await fichier.text())+(texteHtml??html(texte)),description});
    if(!ids.length){const chemin=await televerser(fichier,'note-');return creer(nom,cible,{fichier:chemin,description,texte,texteHtml});}
    const chemin=await televerser(fichier),[premier,...autres]=ids,ops=[{op:'media.ajouter',ref:'mediaNeuf',cible:premier,chemin,titre:nom}];
    if(texte)ops.push({op:'media.definir',id:'mediaNeuf',titre:nom,note:texte});
    if(autres.length)ops.push({op:'media.lier',id:'mediaNeuf',personnes:ids});
    const media=(await arbre(ops)).mediaNeuf;await classer('o'+media,{dossier:retenu(cible),description,...riche});return 'o'+media;
  }

  /** Crée une preuve hors filiation. Les SOUR/OBJE sont au catalogue,
   * sans créer de citation, INDI ni FAM. L'observation est enregistrée séparément
   * par le formulaire Entourage, avec le numéro de version relu. */
  const preuveEntourage=({source,titre,depot,cote,date,lien,note,transcription,fichier})=>faire(async()=>{
    const catalogue=source?window.V4.catalogueSources?.find(s=>s.id===source):null;
    if(source&&!catalogue)throw new Error('Cette source n’existe plus. Rechargez la liste.');
    if(!source&&!String(titre??'').trim())throw new Error('Indiquez le titre de la nouvelle source.');
    if(source&&!fichier)throw new Error('Choisissez le scan à joindre à cette source.');
    if(fichier&&(!/\.(?:jpeg|jpg|png|webp|gif|pdf)$/i.test(fichier.name)||fichier.name.length>250||fichier.size<=0||fichier.size>10*1024*1024))throw new Error('Choisissez une image ou un PDF de 10 Mo maximum.');
    if(lien&&!/^https?:\/\//i.test(lien))throw new Error('Indiquez un lien https:// ou http://.');
    const cible=source||'preuveSource',ops=[];
    if(!source){
      const renseignements=[date&&'Date / période : '+date,cote&&'Cote / vue : '+cote,note].filter(Boolean).join('\n');
      ops.push({op:'source.creer',ref:cible,titre,depot,lien,note:renseignements});
      if(transcription?.trim())ops.push({op:'source.transcrire',source:cible,texte:transcription});
    }
    if(fichier){const chemin=await televerser(fichier);ops.push({op:'media.ajouter',ref:'preuveMedia',cible,chemin,titre:fichier.name});}
    const ids=await arbre(ops);
    return {source:source||ids.preuveSource,media:ids.preuveMedia||null};
  });

  const suivi = element => faire(() => envoyer('suivi.php',Array.isArray(element)?{operations:element}:element));
  const dateEntourage=v=>dateGedcom(String(v??'').trim().replace(/^(\d{3,4})\s*[-–—]\s*(\d{3,4})$/,'entre $1 et $2'));
  const entourage=element=>faire(()=>envoyer('entourage.php',element));
  return { faire, suivi, entourage, preuveEntourage, dateEntourage, ...commandes, photo, ranger, creer, renommer, ecrireNote, decrire, supprimerPersonne, associer, jeter, supprimerDossier, importer, ajouterDocument };
}
