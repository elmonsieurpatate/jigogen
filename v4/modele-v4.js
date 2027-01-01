/** Projection GEDCOM de la V4 : lecture seule, sans dépendance au DOM ou à un état global. */
import { TYPES, typeDe } from '../js/documents.js';
import { enfant, enfants, lire as arbreGedcom, valeur } from '../js/gedcom.js';
import { dateEnClair, enVie } from '../js/modele.js';
import { adresseFichier, lienPartage, arbreSelection } from '../js/serveur.js';

const racine = new URL('../', import.meta.url);
const adresseApp = new URL(racine);
if(lienPartage) adresseApp.searchParams.set('lien', lienPartage);
if(arbreSelection) adresseApp.searchParams.set('arbre',arbreSelection);
export const APP = adresseApp.href;
const MOIS = { JAN: '01', FEB: '02', MAR: '03', APR: '04', MAY: '05', JUN: '06', JUL: '07', AUG: '08', SEP: '09', OCT: '10', NOV: '11', DEC: '12' };
/** Une date exacte en ISO, que la maquette sait écrire ; les autres en clair. */
const date = (d = '') => {
  const m = /^(?:(\d{1,2}) )?([A-Z]{3}) (\d{4})$/.exec(d);
  return m && MOIS[m[2]] ? [m[3], MOIS[m[2]], m[1]?.padStart(2, '0')].filter(Boolean).join('-') : dateEnClair(d);
};
const FIABILITE = ['À vérifier', 'Hypothèse', 'Probable', 'Prouvée'];
export const EVENEMENTS = { BIRT: 'Naissance', BAPM: 'Baptême', CHR: 'Baptême', MARR: 'Mariage', DIV: 'Divorce', DEAT: 'Décès', BURI: 'Sépulture', CREM: 'Sépulture', CENS: 'Recensement', RESI: 'Résidence', OCCU: 'Profession' };
const DE_FAMILLE = ['MARR', 'DIV'];
export const adresseDocument = cle => `${APP}#biblio/${encodeURIComponent(`doc:${cle}`)}`;
/** Les images des notes sont écrites « api/… » depuis la racine du site. */
const cheminMedia = new URL('api/media.php', racine).pathname;
const depuisIci = html => String(html ?? '').replace(/(src|href)="api\/media\.php\?p=([^"]+)"/g, (_, attribut,p) => {
  try { return `${attribut}="${arbreSelection?adresseFichier(decodeURIComponent(p)).replaceAll('&','&amp;'):cheminMedia+'?p='+p}"`; } catch { return `${attribut}=""`; }
});

export const sous = (n, tag) => valeur(enfant(n, tag));
/** Tous les « SOUR » d'un enregistrement, avec leur citation. */
const citations = n => n.fils.flatMap(f => [...(f.tag === 'SOUR' && f.reste ? [f] : []), ...citations(f)]);

/** L'arbre relu ligne à ligne : ce que le modèle de l'application ne garde pas. */
export function enregistrements(gedcom, syntaxe = arbreGedcom(gedcom)) {
  const parRef = new Map();
  for (const f of syntaxe.fils) if (f.ref) parRef.set(f.ref, f);
  return parRef;
}

function evenements(record, cible, tags) {
  const rangs = {};
  const parValeur = new Map(), indexCitation = new Map();
  for (const c of citations(record)) {
    const v = valeur(c), rang = parValeur.get(v) ?? 0;
    parValeur.set(v,rang+1);
    indexCitation.set(c,rang);
  }
  return record.fils.flatMap(n => {
    const rg = rangs[n.tag] = (rangs[n.tag] ?? -1) + 1;
    const nom = sous(n, 'TYPE');
    if (!tags.includes(n.tag) || (n.tag === 'DEAT' && valeur(n).trim().toUpperCase() === 'N')) return [];
    const type = EVENEMENTS[n.tag] ?? (nom === 'Service militaire' ? nom : 'Autre');
    const refs = enfants(n, 'SOUR').filter(c => valeur(c).startsWith('@'));
    const source = valeur(refs[0]);
    const sourceCitations=refs.map(c=>`${cible}|${valeur(c)}|${indexCitation.get(c)}`);
    const sourceCitation = sourceCitations[0] ?? '';
    const niveau = sous(refs[0], 'QUAY');
    const autres = [n.tag === 'OCCU' ? valeur(n) : '', type === 'Autre' ? nom : '', sous(n, 'NOTE')].filter(Boolean);
    return [{ id: `${cible}|${n.tag}|${rg}`, type, date: date(sous(n, 'DATE')), place: sous(n, 'PLAC'), certainty: sous(n, '_FIABILITE') || (niveau !== '' ? FIABILITE[Number(niveau)] : '') || 'Référence indiquée', source, sourceCitation, sourceCitations, details: autres.join('\n'), note: sous(n, 'NOTE'), nom }];
  });
}

export function sourcesDe(record, cible, parRef) {
  const sources = [], rangs = new Map();
  function visiter(n, contexte = '') {
    if (n.tag === 'SOUR' && n.reste && valeur(n) !== 'Appréciation personnelle') {
      const ref = valeur(n), adresse = ref.startsWith('@');
      const rang = rangs.get(ref) ?? 0;
      rangs.set(ref, rang + 1);
      const source = adresse ? parRef.get(ref) : n;
      if (source) {
        const depot = sous(source, 'REPO');
        const inline = enfants(record, 'SOUR').indexOf(n);
        sources.push({
          id: adresse ? `${cible}|${ref}|${rang}` : `${cible}|inline:${inline}`,
          ref: adresse ? ref : `inline:${inline}`, rangCitation: adresse ? rang : undefined, cible,
          contexte, title: adresse ? sous(source, 'TITL') || 'Source sans titre' : ref,
          type: sous(source, '_TYPE') || 'Autre', date: sous(source, '_DATE'),
          repository: depot.startsWith('@') ? sous(parRef.get(depot), 'NAME') : depot,
          reference: sous(n, 'PAGE'), url: sous(source, '_URL'),
          notes: adresse ? sous(source, 'NOTE') : '', noteCitation: sous(n, 'NOTE'),
          transcriptionSource: sous(source, 'TEXT'), transcriptionCitation: sous(enfant(n, 'DATA'), 'TEXT'),
          transcription: [sous(source, 'TEXT'), sous(enfant(n, 'DATA'), 'TEXT')].filter(Boolean).join('\n\n'),
          certainty: FIABILITE[Number(sous(n, 'QUAY') || -1)] || 'Référence indiquée',
          modifiable: adresse || inline >= 0,
        });
      }
    }
    for (const f of n.fils) visiter(f, n === record ? contexte : EVENEMENTS[n.tag] || contexte || n.tag);
  }
  visiter(record, 'Fiche');
  return sources;
}

export function fiches(etat, gens, parRef) {
  const { arbre } = etat;
  const comptes = new Map();
  for (const r of parRef.values()) if (r.tag === 'INDI' || r.tag === 'FAM') {
    for (const c of citations(r)) comptes.set(valeur(c), (comptes.get(valeur(c)) ?? 0) + 1);
  }
  return gens.map(p => {
    const record = parRef.get(p.id);
    const unions = p.enCouple.flatMap(ref => {
      const f = parRef.get(ref), autre = arbre.personnes.get(arbre.familles.get(ref)?.conjoints.find(c => c !== p.id))?.nom;
      return f ? evenements(f, ref, DE_FAMILLE).map(e => ({ ...e, details: [autre && `Union avec ${autre}`, e.note].filter(Boolean).join('\n') })) : [];
    });
    const individuels = evenements(record, p.id, ['BIRT', 'BAPM', 'CHR', 'DEAT', 'BURI', 'CREM', 'CENS', 'RESI', 'OCCU', 'EDUC', 'EMIG', 'IMMI', 'NATU', 'RETI', 'EVEN']);
    const sources = [...sourcesDe(record, p.id, parRef), ...p.enCouple.flatMap(ref => (parRef.get(ref) ? sourcesDe(parRef.get(ref), ref, parRef) : []))];
    const variantes = [...new Set(enfants(record,'NAME').map(n=>valeur(n).replace(/\//g,' ').replace(/\s+/g,' ').trim()).filter(n=>n&&n!==p.nom))];
    if(p.nomNaissance && !variantes.includes(p.nomNaissance)) variantes.push(p.nomNaissance);
    return {
      id: p.id, entourage:p.entourage===true, lieFamille:Boolean(p.chezParents.length||p.enCouple.length||[...arbre.familles.values()].some(f=>f.conjoints.includes(p.id)||f.enfants.includes(p.id))), first: p.prenom, last: p.patronyme || (p.prenom ? '' : p.nom), alias: sous(record, '_ALIAS'), birthName:p.nomNaissance||'', variants: variantes.join(' · '),
      sex: { M: 'Homme', F: 'Femme', U: 'Autre', X: 'Autre' }[p.sexe] ?? 'Non renseigné', life: p.deces ? 'Décédé(e)' : p.vivant === 'oui' || (p.vivant !== 'non' && enVie(p)) ? 'Vivant(e)' : 'Non renseigné',
      situation: sous(record, '_JIGO_SITUATION'), occupation: p.metier, residence: sous(record, '_DOMICILE'), generation: sous(record, '_GENERATION'), sosa: sous(record, '_SOSA'),
      certainty: sous(record, '_FIABILITE') || (p.niveau === null ? (p.citations ? 'Référence indiquée' : 'À vérifier') : FIABILITE[p.niveau]),
      bio: p.notes.join('\n\n'), photo: p.photo ? adresseFichier(p.photo) : '', events: [...individuels, ...unions], sources: sources.map(s => ({ ...s, partages: comptes.get(s.ref) ?? 1 })),
    };
  });
}

export function liensFamiliaux(etat, parRef, index) {
  return [...etat.arbre.familles].flatMap(([ref, f]) => {
    const couple = index(f.conjoints), record = parRef.get(ref);
    return [
      ...(couple.length > 1 ? [{ type: 'partner', fam: ref, a: couple[0], b: couple[1], aId:f.conjoints.find(id=>index([id])[0]===couple[0]), bId:f.conjoints.find(id=>index([id])[0]===couple[1]), date: date(f.mariage?.date), place: f.mariage?.lieu ?? '', certainty: sous(record, '_FIABILITE') || 'Référence indiquée', notes: sous(record, 'NOTE') }] : []),
      ...f.enfants.flatMap(id => {
        const [b] = index([id]);
        if (b === undefined) return [];
        const famc = enfants(parRef.get(id), 'FAMC').find(n => valeur(n) === ref);
        return couple.map(a => {
          const preuve=enfants(famc,'_PARENT').find(n=>valeur(n)===etat.arbre.familles.get(ref)?.conjoints.find(p=>index([p])[0]===a));
          return { type:'parent',fam:ref,a,b,aId:f.conjoints.find(id=>index([id])[0]===a),bId:id,date:'',place:'',certainty:sous(preuve,'_FIABILITE')||sous(famc,'_FIABILITE')||'Référence indiquée',notes:sous(preuve,'NOTE')||sous(famc,'NOTE') };
        });
      }),
      // Fratries sans parents nommés : existent dans le GEDCOM, visible dans la fiche.
      ...(!couple.length ? index(f.enfants).flatMap((a,i,liste)=>liste.slice(i+1).map(b=>{
        const enfantId=f.enfants.find(id=>index([id])[0]===b);
        const preuve=enfants(parRef.get(enfantId),'FAMC').find(n=>valeur(n)===ref);
        return {type:'sibling',fam:ref,a,b,aId:f.enfants.find(id=>index([id])[0]===a),bId:enfantId,date:'',place:'',certainty:sous(preuve,'_FIABILITE')||'Référence indiquée',notes:sous(preuve,'NOTE')};
      })) : []),
    ];
  });
}

/** La médiathèque : les médias de l'arbre, et les dossiers, textes et fichiers du compte. */
export function mediatheque(etat, notes, classement, parRef, ids) {
  const place = new Map(ids.map((id, i) => [id, i]));
  const gens = liste => (liste ?? []).filter(id => place.has(id)).map(id => place.get(id));
  // « p:@I3@ » est le dossier d'une personne : la maquette le numérote
  const dossier = d => {
    const m = /^p:(@[^@]+@)(?::([a-z][a-z0-9_-]*))?$/.exec(d ?? '');
    return m ? (place.has(m[1]) ? (m[2]==='sources'? `sources-person-${m[1]}`: `person-${m[1]}${m[2] ? ':' + m[2] : ''}`) : null) : d;
  };
  const genres = Object.entries(TYPES);
  const dossiers = [
    { id: 'branches', parent: 'root', name: 'Documents' }, ...genres.map(([t, nom]) => ({ id: `type-${t}`, parent: 'branches', name: nom })),
    { id: 'research', parent: 'root', name: 'Notes de recherche' }, { id: 'people', parent: 'root', name: 'Personnes' }, { id: 'unclassified', parent: 'root', name: 'Non classés' },
  ];
  const dossierNote = n => dossier(classement[`n${n.id}`]?.dossier) || (n.parent_id ? `note-${n.parent_id}` : 'research');
  for (const n of notes.filter(x => Number(x.dossier) === 1)) dossiers.push({ id: `note-${n.id}`, parent: classement[`n${n.id}`]?.corbeille ? 'trash' : dossierNote(n), name: n.titre, note: n.id, version: n.version, dans: n.parent_id });
  const liaisons = new Map(), cites = new Set(), directs = new Map();
  const objets = n => n ? n.fils.flatMap(f=>[...(f.tag==='OBJE'&&valeur(f).startsWith('@')?[valeur(f)]:[]),...objets(f)]) : [];
  function associer(carte, media, personnes) {
    carte.set(media, [...new Set([...(carte.get(media)??[]),...personnes])]);
  }
  for (const [ref, r] of parRef) {
    if (r.tag === 'SOUR') for(const o of objets(r)) cites.add(o);
    if (!['INDI','FAM'].includes(r.tag)) continue;
    const famille = etat.arbre.familles.get(ref);
    const porteurs = r.tag==='INDI' ? [ref] : (famille?.conjoints??[]);
    for (const o of objets(r)) associer(liaisons,o,porteurs);
    if(r.tag==='INDI') for(const o of enfants(r,'OBJE')) associer(directs,valeur(o),[ref]);
    for (const c of citations(r)) {
      for (const o of objets(parRef.get(valeur(c)))) {
        associer(liaisons,o,porteurs);
        cites.add(o);
      }
    }
  }
  // Un intitulé générique (« scan », « recto ») hérite du type d'une source
  // identifiée par le même fichier, uniquement quand cette identification est unique.
  const actes = new Set(['naissance','mariage','deces','recensement','militaire']);
  const typesParPiece = new Map();
  for (const d of etat.documents ?? []) if (actes.has(d.type)) {
    for (const chemin of [...d.vues, ...d.manquants, ...d.liens]) {
      if (!typesParPiece.has(chemin)) typesParPiece.set(chemin, new Set());
      typesParPiece.get(chemin).add(d.type);
    }
  }
  const medias = [...parRef].filter(([, r]) => r.tag === 'OBJE').flatMap(([ref, r]) => {
    const files = enfants(r,'FILE'), c = classement[`o${ref}`];
    const pieces = files.flatMap(file=>{
      if ([sous(r,'TYPE'),sous(enfant(file,'FORM'),'TYPE')].includes('portrait')) return [];
      const chemin = valeur(file), web = /^https?:/i.test(chemin), memo = chemin.startsWith('memo:');
      const manquant = !web && !memo && (!chemin || (etat.presents && !etat.presents.has(chemin)));
      return [{ chemin, name:sous(file,'TITL')||sous(r,'TITL')||sous(file,'_JIGO_FILE_ORIGINAL')||chemin.split('/').pop()||'Sans titre',
        format:memo?'Texte':web?'Lien':(chemin.split('.').pop()||'').toUpperCase(),
        src:web||memo||manquant?'':adresseFichier(chemin), lien:web?chemin:'', manquant:Boolean(manquant) }];
    });
    if (files.length && !pieces.length) return [];
    if (!pieces.length) pieces.push({chemin:'',name:sous(r,'TITL')||'Document sans fichier',format:'Référence',src:'',lien:'',manquant:true});
    const premier = pieces[0], dit = typeDe(premier.name, sous(r,'_DOSSIER'), pieces.map(p=>p.chemin));
    const possibles = new Set(pieces.flatMap(p=>[...(typesParPiece.get(p.chemin) ?? [])]));
    const type = !actes.has(dit) && possibles.size === 1 ? [...possibles][0] : dit;
    const classe = liaisons.has(ref) || cites.has(ref) ? `type-${type}` : 'unclassified';
    return [{ id:`o${ref}`, obje:ref, folder:c?.corbeille?'trash':dossier(c?.dossier)||classe, name:premier.name, kind:'file',
      categorie:type, dossierOriginal:sous(r,'_DOSSIER'), format:premier.format, people:gens(liaisons.get(ref)), directPeople:gens(directs.get(ref)),
      src:premier.src, lien:premier.lien, pieces, description:c?.description||'', texteHtml:c?.texte_html??null, texte:sous(r,'NOTE'), classementExplicite:Boolean(c?.dossier), app:adresseDocument(ref) }];
  });
  // Une référence SOUR est un document unique. Les citations sont des
  // relations vers elle (et non des fichiers supplémentaires).
  const citationsSources=new Map();
  for(const [ref,r] of parRef){
    if(!['INDI','FAM'].includes(r.tag))continue;
    const porteurs=r.tag==='INDI'?[ref]:(etat.arbre.familles.get(ref)?.conjoints??[]);
    for(const c of citations(r))associer(citationsSources,valeur(c),porteurs);
  }
  const sources=[...parRef].filter(([,r])=>r.tag==='SOUR').map(([ref,r])=>{
    const c=classement['s'+ref],associes=[...new Set([...(citationsSources.get(ref)??[]),...(c?.personnes??[])])];
    return {id:'s'+ref,source:ref,kind:'source',name:sous(r,'TITL')||'Source sans titre',format:'Source',categorie:'source',people:gens(associes),directPeople:gens(c?.personnes),folder:c?.corbeille?'trash':dossier(c?.dossier)||'sources-catalogue',classementExplicite:Boolean(c?.dossier),description:sous(r,'NOTE'),texteHtml:c?.texte_html??null,texte:sous(r,'TEXT'),lien:sous(r,'_URL')};
  });
  const textes = notes.filter(n => Number(n.dossier) !== 1).map(n => {
    const c = classement[`n${n.id}`];
    const commun = { id: `n${n.id}`, note: n.id, dans: n.parent_id, version: n.version, folder: c?.corbeille ? 'trash' : dossierNote(n), name: n.titre, categorie: Number(n.dossier) === 2 ? typeDe(n.titre,'',[n.chemin || n.contenu || '']) : Number(n.dossier)===3?'lien':'memo', people: gens(c?.personnes), updated: n.updated_at, description:c?.description||'', texteHtml:c?.texte_html??null, texte:c?.texte||'', classementExplicite:Boolean(c?.dossier) };
    return Number(n.dossier) === 2
      ? { ...commun, kind: 'file', chemin: n.contenu, format: n.contenu.split('.').pop().toUpperCase(), src: adresseFichier(n.contenu) }
      : Number(n.dossier)===3 ? {...commun,kind:'file',format:'Lien',lien:n.contenu}
      : { ...commun, kind: 'note', format: 'Texte', body: depuisIci(n.contenu) };
  });
  return { dossiers, fichiers: [...medias, ...textes, ...sources] };
}

