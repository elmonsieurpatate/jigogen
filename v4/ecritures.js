/**
 * Ce que les formulaires de la maquette enregistrent, avec les API du site :
 * l'arbre (modifier.php), les notes (notes.php), les fichiers (media.php) et
 * le rangement de la médiathèque (classement.php). Après chaque écriture tout
 * est relu : l'écran montre ce que le serveur a gardé.
 */
import { envoyerOperations, etat } from '../js/donnees.js';
import { deposer as deposerServeur, envoyer as envoyerServeur } from '../js/serveur.js';

import { dateGedcom } from './date.js';
export { dateGedcom } from './date.js';

const TAGS = { Naissance: 'BIRT', 'Baptême': 'BAPM', Mariage: 'MARR', 'Décès': 'DEAT', 'Sépulture': 'BURI', Recensement: 'CENS', 'Résidence': 'RESI', Profession: 'OCCU', 'Service militaire': 'EVEN', Divorce: 'DIV', Autre: 'EVEN' };
const QUAY = { 'À vérifier': 0, 'Hypothèse': 1, Probable: 2, 'Prouvée': 3 };
const SEXE = { Homme: 'M', Femme: 'F', Autre: 'U', 'Non renseigné': '' };

const idDe = i => window.V4.ids[i];
const indice = id => window.V4.ids.indexOf(id);
const liens = () => window.V4.liens;
/** Le père et la mère actuels de quelqu'un, en identifiants. */
function parentsDe(id) {
  const personne = etat.arbre.personnes.get(id), familles=personne?.chezParents??[];
  if(familles.length>1)throw new Error('Plusieurs filiations : aucune modification automatique.');
  const f=etat.arbre.familles?.get(familles[0]);
  if(!f)return {pere:'',mere:''};
  return {pere:f.maris[0]??'',mere:f.conjoints.find(p=>!f.maris.includes(p))??''};
}
const role = sexe => (sexe === 'F' ? 'mere' : 'pere');
const sexeDe = (id, neuf) => neuf?.champs.sexe ?? etat.arbre.personnes.get(id)?.sexe;
function parentAjoute(enfant, parent, sexe) {
  const p = parentsDe(enfant);
  let place = role(sexe);
  if (p[place] && !p[place === 'pere' ? 'mere' : 'pere'] && sexe !== 'M' && sexe !== 'F') place = place === 'pere' ? 'mere' : 'pere';
  if (p[place]) throw new Error(`Cette personne a déjà ${place === 'pere' ? 'un père' : 'une mère'}. Retirez d’abord ce lien.`);
  return { op: 'parents.definir', id: enfant, ...p, [place]: parent };
}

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
        if(effectuees>0||e.statut===409||e.statut===401||e instanceof TypeError){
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

  async function fiche(i, saisie) {
    const avant = i === null ? null : window.V4.personnes[i];
    const change = k => saisie[k] !== (avant?.[k] ?? '');
    const champs = {}, extras = {};
    if (change('first')) champs.prenom = saisie.first;
    if (change('last')) champs.nom = saisie.last;
    if (!avant || change('sex')) champs.sexe = SEXE[saisie.sex] ?? '';
    if (change('occupation')) champs.profession = saisie.occupation;
    if (avant ? change('life') : saisie.life !== 'Non renseigné') {
      champs.vivant = saisie.life === 'Vivant(e)' ? 'oui' : '';
      champs.decede = saisie.life === 'Décédé(e)';
    }
    const evenement = type => avant?.events.find(e => e.type === type);
    for (const [prefixe, champ, type] of [['birth', 'naissance', 'Naissance'], ['death', 'deces', 'Décès']]) {
      const e = evenement(type);
      if (saisie[`${prefixe}Date`] !== (e?.date ?? '')) champs[`${champ}.date`] = dateGedcom(saisie[`${prefixe}Date`]);
      if (saisie[`${prefixe}Place`] !== (e?.place ?? '')) champs[`${champ}.lieu`] = saisie[`${prefixe}Place`];
    }
    if (champs['deces.date'] || champs['deces.lieu']) { delete champs.decede; delete champs.vivant; }
    for (const [cle, k] of [['alias', 'alias'], ['domicile', 'residence'], ['generation', 'generation'], ['sosa', 'sosa'], ['certitude', 'certainty']]) {
      if (avant ? change(k) : saisie[k]) extras[cle] = saisie[k];
    }
    if (change('bio')) extras.resume = saisie.bio;
    const id = avant ? idDe(i) : 'neuve';
    const ops = avant ? [] : [{ op: 'personne.creer', ref: 'neuve', champs: { prenom: champs.prenom ?? '', nom: champs.nom ?? '', sexe: champs.sexe ?? '' } }];
    if (Object.keys(champs).length || Object.keys(extras).length) ops.push({ op: 'fiche.definir', id, champs, ...extras });
    if (extras.certitude !== undefined && QUAY[extras.certitude] !== undefined) ops.push({ op: 'fiabilite.definir', id, niveau: QUAY[extras.certitude] });
    const ids = await arbre(ops);
    return avant ? id : ids.neuve;
  }

  async function evenement(i, eventId, r) {
    const [cible, tag, rang] = eventId === 'new' ? [] : eventId.split('|');
    const ancien = window.V4.personnes[i].events.find(e => e.id === eventId);
    if (ancien && r.type !== ancien.type) throw new Error('Le type d’un événement existant ne peut pas être changé sans préserver toutes ses preuves. Créez le bon événement séparément.');
    const neuf = ancien ? tag : TAGS[r.type];
    let porteur = cible;
    if (!porteur || neuf !== tag) {
      if (neuf === 'MARR' || neuf === 'DIV') {
        const unions = etat.arbre.personnes.get(idDe(i)).enCouple;
        if (unions.length !== 1) throw new Error(unions.length ? 'Plusieurs unions : modifiez celle-ci depuis l’onglet Famille.' : 'Ajoutez d’abord le conjoint dans l’onglet Famille.');
        [porteur] = unions;
      } else porteur = idDe(i);
    }
    const garde = ancien && neuf === tag && porteur === cible;
    // le texte affiché reprend le métier ou l'union : on n'enregistre que la note
    const details = ancien && r.details === ancien.details ? ancien.note : r.details;
    const op = { op:'evenement.definir',cible:porteur,type:neuf,rang:garde?Number(rang):null };
    if(!ancien||r.date!==ancien.date)op.date=dateGedcom(r.date);
    if(!ancien||r.place!==ancien.place)op.lieu=r.place;
    if(!ancien||r.certainty!==ancien.certainty)op.certitude=r.certainty;
    if(!ancien||r.details!==ancien.details)op.details=details;
    if(neuf==='EVEN'&&!ancien)op.nom=r.type==='Autre'?'Autre':r.type;
    if ((!ancien || r.source !== ancien.source) && (!r.source || r.source.startsWith('@'))) op.source = r.source;
    await arbre([...(ancien && !garde ? [{ op: 'evenement.retirer', cible, type: tag, rang: Number(rang) }] : []), op]);
  }
  const retirerEvenement = eventId => {
    const [cible, type, rang] = eventId.split('|');
    return arbre([{ op: 'evenement.retirer', cible, type, rang: Number(rang) }]);
  };

  async function source(i, sourceId, r) {
    const ancienne = window.V4.personnes[i].sources.find(s => s.id === sourceId);
    const champsSource = [['title','TITL'],['type','_TYPE'],['date','_DATE'],['repository','REPO'],['url','_URL'],['notes','NOTE']]
      .filter(([cle]) => !ancienne || !ancienne.ref?.startsWith('@') || ancienne[cle] !== r[cle]).map(([, tag]) => tag);
    await arbre([{ op: 'citation.definir', cible: ancienne?.cible ?? idDe(i), source: ancienne?.ref ?? (sourceId === 'new' ? '' : sourceId),
      ...(ancienne?.rangCitation === undefined ? {} : { rangCitation: ancienne.rangCitation }),
      champsSource, modifierSourcePartagee: r.modifierSourcePartagee === 'oui',
      titre: r.title, genre: r.type, date: r.date, depot: r.repository, cote: r.reference, url: r.url, note: r.notes, ...(!ancienne||r.noteCitation!==ancienne.noteCitation?{noteCitation:r.noteCitation??''}:{}) }]);
  }
  const retirerSource = (i, sourceId) => {
    const s = window.V4.personnes[i].sources.find(s => s.id === sourceId);
    if (!s || s.modifiable === false) throw new Error('Cette citation ne peut pas être retirée ici.');
    return arbre([{ op: 'citation.retirer', cible: s.cible, source: s.ref, ...(s.rangCitation === undefined ? {} : { rangCitation: s.rangCitation }) }]);
  };

  async function lienAjouter(i, { relation, autre, neuf, certainty, date, place, notes }) {
    const moi = idDe(i), lui = autre === null ? 'neuve' : idDe(autre);
    const creation = autre === null ? [{ op: 'personne.creer', ref: 'neuve', champs: { prenom: neuf.first, nom: neuf.last, sexe: SEXE[neuf.sex] ?? '' } }] : [];
    const personne = autre === null ? { champs: creation[0].champs } : null;
    const ops = [...creation];
    const detail = { certitude: certainty, note: notes };
    if (relation === 'parent') ops.push(parentAjoute(moi, lui, sexeDe(lui, personne)),{op:'lien.definir',enfant:moi,parent:lui,...detail});
    else if (relation === 'child') ops.push(autre === null ? { op: 'parents.definir', id: lui, [role(sexeDe(moi))]: moi } : parentAjoute(lui, moi, sexeDe(moi)),{op:'lien.definir',enfant:lui,parent:moi,...detail});
    else if (relation === 'sibling') {
      const sansParents = autre !== null && !etat.arbre.personnes.get(moi).chezParents.length && etat.arbre.personnes.get(lui).chezParents.length;
      const enfant=sansParents?moi:lui;
      ops.push({ op: 'fratrie.ajouter', id: sansParents ? lui : moi, autre: enfant },{op:'lien.definir',enfant,...detail});
    } else {
      const elle = sexeDe(moi) === 'F' || sexeDe(lui, personne) === 'M';
      ops.push({ op: 'famille.creer', ref: 'union', mari: elle ? lui : moi, femme: elle ? moi : lui },
        { op: 'union.definir', famille: 'union', champs: { 'mariage.date': dateGedcom(date), 'mariage.lieu': place } },
        { op: 'lien.definir', famille: 'union', ...detail });
    }
    await arbre(ops);
  }
  async function lienModifier(lien, { certainty, date, place, notes }) {
    const ops = [{ op: 'lien.definir', famille: lien.fam, ...(lien.type === 'parent' ? { enfant: idDe(lien.b),parent:idDe(lien.a) } : lien.type==='sibling'?{enfant:idDe(lien.b)}:{}), certitude: certainty, note: notes }];
    if (lien.type === 'partner' && (date !== lien.date || place !== lien.place)) {
      const champs = {};
      if (date !== lien.date) champs['mariage.date'] = dateGedcom(date);
      if (place !== lien.place) champs['mariage.lieu'] = place;
      ops.push({ op: 'union.definir', famille: lien.fam, champs });
    }
    await arbre(ops);
  }
  async function lienRetirer(lien) {
    if (lien.type === 'partner') return arbre([{ op: 'union.retirer', famille: lien.fam }]);
    if (lien.type === 'sibling') return arbre([{op:'fratrie.retirer',famille:lien.fam,enfant:idDe(lien.b)}]);
    const enfant = idDe(lien.b), p = parentsDe(enfant);
    for (const cle of ['pere', 'mere']) if (p[cle] === idDe(lien.a)) p[cle] = '';
    return arbre([{ op: 'parents.definir', id: enfant, ...p }]);
  }

  // ── Fichiers ──

  const nomLibre = (fichier, prefixe) => `media/${prefixe}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.${(fichier.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  async function televerser(fichier, prefixe = '') {
    const chemin = nomLibre(fichier, prefixe), f = new FormData();
    f.set('path', chemin);
    f.set('file', fichier);
    await deposer(f);
    return chemin;
  }
  const photo = async (i, fichier) => arbre([{ op: 'portrait.definir', id: idDe(i), chemin: await televerser(fichier) }]);

  // ── Médiathèque et notes ──

  const classer = (cle, valeurs) => envoyer('classement.php', { cle, ...valeurs });
  const notes = corps => envoyer('notes.php', corps);
  const personnes = liste => liste.map(idDe).filter(Boolean);
  const numeroDe = dossier => (/^note-(\d+)$/.exec(dossier)?.[1] ?? null);
  /** Un dossier de la maquette, tel qu'on le retient. */
  const retenu = dossier => {
    if(!dossier.startsWith('person-'))return dossier;
    const valeur=dossier.slice(7),id=valeur.startsWith('@')?valeur:idDe(Number(valeur));
    if(!id||!window.V4.ids.includes(id))throw new Error('Dossier de personne introuvable. Rechargez la page.');
    return 'p:'+id;
  };

  /** Range une note, un dossier ou un média à sa nouvelle place. */
  async function ranger(objet, dossier) {
    if (objet.obje) return classer(objet.id, { dossier: retenu(dossier), corbeille: false });
    const parent = numeroDe(dossier);
    await notes({action:'ranger',id:objet.note,parent,classement:parent||dossier==='research'?null:retenu(dossier)});
  }
  async function creer(titre,dossier,{repertoire=false,qui=[],contenu='',fichier=''}={}) {
    const parent=numeroDe(dossier);
    const {note}=await notes({action:'creer',titre,dossier:repertoire,parent,contenu,fichier,
      classement:parent||dossier==='research'?null:retenu(dossier),personnes:personnes(qui)});
    return `${repertoire?'note-':'n'}${note.id}`;
  }
  const renommer = (objet, titre) => (objet.obje
    ? arbre([{ op: 'media.definir', id: objet.obje, titre, note: objet.texte ?? '' }])
    : notes({ action: 'enregistrer', id: objet.note, version: objet.version, titre }));
  /** Le texte d'un média de l'arbre : un mémo, une transcription, une description. */
  const decrire = (objet, texte) => arbre([{ op: 'media.definir', id: objet.obje, titre: objet.name, note: texte }]);
  /** Retire la personne de l'arbre, après une sauvegarde pour pouvoir revenir en arrière. */
  async function supprimerPersonne(i) {
    const id = idDe(i);
    await envoyer('backups.php', { motif: 'avant-suppression' });
    await arbre([{ op: 'personne.supprimer', id }]);
  }
  const ecrireNote = (objet, titre, contenu) => notes({ action: 'enregistrer', id: objet.note, version: objet.version, titre, contenu: contenu.replace(/(src|href)="\.\.\/api\/media\.php/g, '$1="api/media.php') });
  const associer = (objet, liste) => (objet.obje ? arbre([{ op: 'media.lier', id: objet.obje, personnes: personnes(liste) }]) : classer(`n${objet.note}`, { personnes: personnes(liste) }));
  const jeter = (objet, corbeille) => classer(objet.obje ? objet.id : `n${objet.note}`, { corbeille });
  const supprimerDossier = dossier => notes({ action: 'supprimer', id: dossier.note });

  /** Des fichiers déposés : sur la fiche des personnes, sinon dans la médiathèque. */
  async function importer(liste, dossier, qui) {
    const fichiers=Array.from(liste);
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
        await creer(fichier.name,dossier,{qui,contenu:textes.get(fichier)});
      } else if (qui.length) {
        const chemin = await televerser(fichier);
        const [premier, ...autres] = personnes(qui);
        const ops=[{ op:'media.ajouter',ref:'mediaNeuf',cible:premier,chemin,titre:fichier.name }];
        if(autres.length)ops.push({op:'media.lier',id:'mediaNeuf',personnes:[premier,...autres]});
        const media=(await arbre(ops)).mediaNeuf;
        if (media && !dossier.startsWith('person-')) await classer(`o${media}`, { dossier: retenu(dossier) });
      } else {
        const chemin = await televerser(fichier, 'note-');
        await creer(fichier.name,dossier,{fichier:chemin});
      }
      ajoutes++;
    }
    return ajoutes;
  }

  const suivi = element => faire(() => envoyer('suivi.php',Array.isArray(element)?{operations:element}:element));
  return { faire, suivi, fiche, evenement, retirerEvenement, source, retirerSource, lienAjouter, lienModifier, lienRetirer, photo, ranger, creer, renommer, ecrireNote, decrire, supprimerPersonne, associer, jeter, supprimerDossier, importer };
}
