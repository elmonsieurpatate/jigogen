/** Commandes GEDCOM de fiche/événement/source/union. Indépendantes du rendu et
 * du cycle réseau : l'appelant leur fournit le transport d'une mutation. */
import { etat } from '../js/donnees.js';
import { dateGedcom } from './date.js';

const TAGS = { Naissance: 'BIRT', 'Baptême': 'BAPM', Mariage: 'MARR', 'Décès': 'DEAT', 'Sépulture': 'BURI', Recensement: 'CENS', 'Résidence': 'RESI', Profession: 'OCCU', 'Service militaire': 'EVEN', Divorce: 'DIV', Autre: 'EVEN' };
const QUAY = { 'À vérifier': 0, 'Hypothèse': 1, Probable: 2, 'Prouvée': 3 };
const SEXE = { Homme: 'M', Femme: 'F', Autre: 'U', 'Non renseigné': '' };

export const idDe = i => {
  const id = typeof i === 'string' ? i : window.V4?.ids[i];
  if (!id || !window.V4?.ids.includes(id)) throw new Error('Cette personne n’existe plus dans l’arbre. Rechargez la fiche.');
  return id;
};
const personneDe = i => window.V4.personnes[window.V4.ids.indexOf(idDe(i))];
const parentId = (lien, cle) => idDe(lien[cle+'Id'] ?? lien[cle]);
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

export function commandesPersonnes(arbre) {
  async function fiche(i, saisie) {
    const avant = i === null ? null : personneDe(i);
    const change = k => Object.hasOwn(saisie,k) && saisie[k] !== (avant?.[k] ?? '');
    const champs = {}, extras = {};
    if (change('first')) champs.prenom = saisie.first;
    if (change('last')) champs.nom = saisie.last;
    if (Object.hasOwn(saisie,'birthName') && change('birthName')) champs.nom_naissance = saisie.birthName;
    if (!avant || change('sex')) champs.sexe = SEXE[saisie.sex] ?? '';
    if (change('occupation')) champs.profession = saisie.occupation;
    if (avant ? change('life') : saisie.life !== 'Non renseigné') {
      champs.vivant = saisie.life === 'Vivant(e)' ? 'oui' : '';
      champs.decede = saisie.life === 'Décédé(e)';
    }
    const ancienFait = type => avant?.events.find(e => e.type === type);
    for (const [prefixe, champ, type] of [['birth', 'naissance', 'Naissance'], ['death', 'deces', 'Décès']]) {
      const e = ancienFait(type);
      if (Object.hasOwn(saisie,`${prefixe}Date`) && saisie[`${prefixe}Date`] !== (e?.date ?? '')) champs[`${champ}.date`] = dateGedcom(saisie[`${prefixe}Date`]);
      if (Object.hasOwn(saisie,`${prefixe}Place`) && saisie[`${prefixe}Place`] !== (e?.place ?? '')) champs[`${champ}.lieu`] = saisie[`${prefixe}Place`];
    }
    if (champs['deces.date'] || champs['deces.lieu']) { delete champs.decede; delete champs.vivant; }
    for (const [cle, k] of [['alias', 'alias'], ['domicile', 'residence'], ['generation', 'generation'], ['sosa', 'sosa'], ['certitude', 'certainty']]) {
      if (avant ? change(k) : saisie[k]) extras[cle] = saisie[k];
    }
    const ancienneSituation=avant?.situation||(avant?.id&&(window.V4.entourage??[]).find(f=>!f.archive&&f.integration?.personne===avant.id&&f.situation)?.situation)||'non_renseigne';
    if (Object.hasOwn(saisie,'situation')&&saisie.situation!==ancienneSituation) extras.situation=saisie.situation;
    if (change('bio')) extras.resume = saisie.bio;
    const id = avant ? idDe(i) : 'neuve';
    const ops = avant ? [] : [{ op: 'personne.creer', ref: 'neuve', categorie:saisie.categorie==='entourage'?'entourage':'famille', champs: { prenom: champs.prenom ?? '', nom: champs.nom ?? '', sexe: champs.sexe ?? '' } }];
    if (avant && ['famille','entourage'].includes(saisie.categorie) && (saisie.categorie==='entourage')!==Boolean(avant.entourage)) ops.push({op:'personne.categorie',id,categorie:saisie.categorie});
    if (Object.keys(champs).length || Object.keys(extras).length) ops.push({ op: 'fiche.definir', id, champs, ...extras });
    if (extras.certitude !== undefined && QUAY[extras.certitude] !== undefined) ops.push({ op: 'fiabilite.definir', id, niveau: QUAY[extras.certitude] });
    const ids = await arbre(ops);
    return avant ? id : ids.neuve;
  }

  async function evenement(i, eventId, r) {
    const [cible, tag, rang] = eventId === 'new' ? [] : eventId.split('|');
    const ancien = personneDe(i).events.find(e => e.id === eventId);
    if(eventId!=='new'&&!ancien)throw new Error('Cet événement a changé. Rechargez la fiche.');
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
    const ancienne = personneDe(i).sources.find(s => s.id === sourceId);
    if(sourceId!=='new'&&!ancienne)throw new Error('Cette citation a changé. Rechargez la fiche.');
    const catalogue = sourceId==='new'&&r.sourceRef ? window.V4.catalogueSources?.find(s=>s.id===r.sourceRef) : null;
    if(sourceId==='new'&&r.sourceRef&&!catalogue)throw new Error('La source choisie n’existe plus.');
    const champsSource = catalogue ? [] : [['title','TITL'],['type','_TYPE'],['date','_DATE'],['repository','REPO'],['url','_URL'],['notes','NOTE'],['transcriptionSource','TEXT']]
      .filter(([cle])=>Object.hasOwn(r,cle)&&(!ancienne||!ancienne.ref?.startsWith('@')||ancienne[cle]!==r[cle])).map(([,tag])=>tag);
    const op = {op:'citation.definir',cible:ancienne?.cible??idDe(i),source:ancienne?.ref??catalogue?.id??'',
      ...(catalogue?{nouvelleCitation:true}:{}),
      ...(ancienne?.rangCitation===undefined?{}:{rangCitation:ancienne.rangCitation}),
      champsSource,modifierSourcePartagee:r.modifierSourcePartagee==='oui',
      titre:catalogue?.title??r.title,genre:r.type,date:r.date,depot:r.repository,cote:r.reference,
      url:catalogue?.url??r.url,note:r.notes,
      ...(!ancienne||r.noteCitation!==ancienne.noteCitation?{noteCitation:r.noteCitation??''}:{}),
      ...(Object.hasOwn(r,'transcriptionSource')?{transcriptionSource:r.transcriptionSource}:{}),
      ...(Object.hasOwn(r,'transcriptionCitation')&&(!ancienne||r.transcriptionCitation!==ancienne.transcriptionCitation)?{texteCitation:r.transcriptionCitation}:{})};
    await arbre([op]);
  }
  const retirerSource = (i, sourceId) => {
    const s = personneDe(i).sources.find(s => s.id === sourceId);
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
    const ops = [{ op: 'lien.definir', famille: lien.fam, ...(lien.type === 'parent' ? { enfant: parentId(lien,'b'),parent:parentId(lien,'a') } : lien.type==='sibling'?{enfant:parentId(lien,'b')}:{}), certitude: certainty, note: notes }];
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
    if (lien.type === 'sibling') return arbre([{op:'fratrie.retirer',famille:lien.fam,enfant:parentId(lien,'b')}]);
    const enfant = parentId(lien,'b'), p = parentsDe(enfant);
    for (const cle of ['pere', 'mere']) if (p[cle] === parentId(lien,'a')) p[cle] = '';
    return arbre([{ op: 'parents.definir', id: enfant, ...p }]);
  }

  const categorie=(i,categorie)=>arbre([{op:'personne.categorie',id:idDe(i),categorie}]);
  return {fiche,evenement,retirerEvenement,source,retirerSource,lienAjouter,lienModifier,lienRetirer,categorie};
}
