/** Projection d'une vue V4 à partir d'un instantané chargé et validé, sans réseau ni DOM. */
import { enfants, valeur } from '../js/gedcom.js';
import { bilan } from '../js/bilan.js';
import { incoherences } from '../js/controles.js';
import { TYPES } from '../js/documents.js';
import { dateEnClair, rang, arbreFamilial } from '../js/modele.js';
import { LOGO, TITRE } from '../js/marque.js';
import { adresseFichier } from '../js/serveur.js';
import { APP, adresseDocument, sous, enregistrements, fiches, liensFamiliaux, mediatheque, sourcesDe } from './modele-v4.js?v=20270101-ficheunique1';

export function projeterV4(etat,notes,classement,suivi,centreId) {
  const { arbre } = etat, gens = [...arbre.personnes.values()];
  const ids = gens.map(p => p.id), place = new Map(ids.map((id, i) => [id, i]));
  const index = liste => liste.filter(id => place.has(id)).map(id => place.get(id));
  const nom = id => arbre.personnes.get(id)?.nom ?? '';
  const parRef = enregistrements(etat.gedcom, etat.syntaxe);
  const familial=arbreFamilial(arbre), b = bilan(familial), alertes = incoherences(familial).filter(a => a.ids.length);
  const citees = new Map();
  const fichesIndividuelles=fiches(etat,gens,parRef);
  fichesIndividuelles.forEach((p,i)=>p.sources.forEach(s=>{
    const k=s.ref.startsWith('@')?s.ref:s.id;
    const c=citees.get(k)??{source:s,personnes:new Set(),citations:new Set(),premier:i};
    c.personnes.add(i);c.citations.add(s.id);citees.set(k,c);
  }));
  for (const [ref,record] of parRef) if(record.tag==='SOUR'&&!citees.has(ref))citees.set(ref,{source:{id:ref,title:sous(record,'TITL')||'Source sans titre',type:sous(record,'_TYPE')||'Autre',date:sous(record,'_DATE'),reference:'',url:sous(record,'_URL')},personnes:new Set(),citations:new Set(),premier:null});
  const personnesRef = liste => liste.filter(id=>place.has(id)).map(id=>({id,i:place.get(id),nom:nom(id)}));
  const citationsParFamille=new Map();
  for(const fiche of fichesIndividuelles)for(const source of fiche.sources) {
    if(!arbre.familles.has(source.cible))continue;
    const groupe=citationsParFamille.get(source.cible)??new Map();
    groupe.set(source.id,source);citationsParFamille.set(source.cible,groupe);
  }
  const fichesFamilles = [...arbre.familles].map(([id,f])=>({id,conjoints:personnesRef(f.conjoints),enfants:personnesRef(f.enfants),
    mariage:f.mariage?{date:dateEnClair(f.mariage.date),lieu:f.mariage.lieu}:null,divorce:f.divorce,divorceDate:dateEnClair(f.divorceDate||''),
    sources:citationsParFamille.has(id)?[...citationsParFamille.get(id).values()]:sourcesDe(parRef.get(id),id,parRef)}));
  const catalogueSources = [...parRef].filter(([,r])=>r.tag==='SOUR').map(([id,r])=>({id,title:sous(r,'TITL')||'Source sans titre',type:sous(r,'_TYPE')||'Autre',
    date:sous(r,'_DATE'),repository:sous(r,'REPO'),url:sous(r,'_URL'),notes:sous(r,'NOTE'),transcription:sous(r,'TEXT'),mediaIds:[...new Set(enfants(r,'OBJE').map(valeur).filter(ref=>ref.startsWith('@')&&parRef.get(ref)?.tag==='OBJE'))]}));
  const moi = arbre.personnes.get(centreId);
  const famille = etat.compte?.espace?.nom || (moi?.patronyme ? `Famille ${moi.patronyme}` : 'Mon arbre');

  return {
    personnes: fichesIndividuelles, ids, centreId, familles:fichesFamilles, catalogueSources, liens: liensFamiliaux(etat,parRef, index), ...mediatheque(etat,notes, classement, parRef, ids), famille, initiale: famille.split(' ').pop()[0],
    compteId:etat.compteId, utilisateurId:etat.compte?.id??0, compte: etat.compte?.email ?? 'Visiteur', ecriture: Boolean(etat.compte && etat.compte.espace?.role !== 'reader'), connecte: Boolean(etat.compte), proprietaire: Boolean(etat.compte && (!etat.compte.espace || etat.compte.espace.role==='owner')), espace:etat.compte?.espace??null, espaces:etat.compte?.espaces??[], admin: Boolean(etat.compte?.admin), app: APP,
    marque: { logo: etat.marque.logo || LOGO, titre: etat.marque.titre || '', nom: etat.marque.titre || TITRE },
    stats: { personnes: b.personnes, generations: b.generations, sources: b.citations, verifier: b.aVerifier, debut: b.premiere ?? '?', fin: b.derniere ?? '?' },
    barres: b.periodes.map(x => x[1]), debut: b.periodes[0]?.[0] ?? 0,
    recents: b.recents.map(p => ({ i: place.get(p.id), nom: p.nom, initiales: (p.prenom[0] ?? '') + (p.patronyme[0] ?? ''), teinte: p.sexe === 'F' ? 'rose' : 'blue' })),
    suivi,
    propositions: b.aFaire.map(x => ({ titre: x.titre, qui: x.detail, personne: x.id })),
    // l'accueil montre d'abord vos tâches, puis ce que l'arbre suggère
    afaire: [...suivi.filter(x => x.genre === 'tache' && (x.statut === 'a_faire' || x.statut === 'en_cours')).map(x => ({ titre: x.titre, qui: nom(x.personne) || 'Tâche', personne:x.personne,id:x.id })),
      ...b.aFaire.filter(x => !suivi.some(s => s.titre === x.titre && s.personne === x.id)).map(x => ({ titre: x.titre, qui: x.detail, personne:x.id }))].slice(0, 5),
    actes: etat.documents.filter(d => ['naissance', 'mariage', 'deces', 'recensement', 'militaire'].includes(d.type))
      .map(d => [d.titre, String(d.annee ?? '—'), TYPES[d.type], d.commune || '—', d.vues.length ? 'Image' : d.liens.length ? 'Lien' : 'Référence', adresseDocument(d.cle), d.vues.map(v => ({ src: adresseFichier(v), pdf: /\.pdf$/i.test(v) })),
        {cle:d.cle,liens:d.liens,pages:d.pages,transcription:d.transcription,manquants:d.manquants,depot:d.depot,personnes:d.personnes.filter(id=>place.has(id)).map(id=>({i:place.get(id),nom:nom(id)}))}]),
    tables: {
      families: fichesFamilles.map(f=>[f.conjoints.map(c=>c.nom).join(' – ')||'Parents non renseignés',f.mariage?.date||'—',f.conjoints.length>1?'Union':'Famille',f.mariage?.lieu||'—',`${f.enfants.length} enfant(s)`,`famille:${f.id}`]),
      sources: [...citees.values()].sort((a,z)=>a.source.title.localeCompare(z.source.title,'fr')).map(c=>[c.source.title,c.source.date||'—',c.source.type,`${c.personnes.size} personne(s)`,`${c.citations.size} citation(s)`,c.premier!==null?`fiche-source:${c.premier}:${encodeURIComponent(c.source.id)}`:`source:${c.source.id}`]),
      quality: alertes.sort((x, y) => rang(arbre.personnes.get(x.ids[0]).naissance?.date) - rang(arbre.personnes.get(y.ids[0]).naissance?.date))
        .map(a => [nom(a.ids[0]), '—', a.texte, '—', 'À vérifier', `fiche:${place.get(a.ids[0])}`])
        // puis les fiches comptées « à vérifier » sur l'accueil : le même nombre des deux côtés
        .concat([...familial.personnes.values()].filter(p => (p.niveau ?? -1) < 2).map(p => [nom(p.id), '—', 'Fiche à prouver', '—', 'À vérifier', `fiche:${place.get(p.id)}`])),
    },
  };
}

