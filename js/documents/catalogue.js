/**
 * Un document = un acte ou une source (fiche SOUR), avec ses fichiers, adresses,
 * transcriptions et personnes. Tout se lit dans le GEDCOM, sans rien réécrire :
 * un média que rien ne cite forme son propre document, et un média qui répète
 * l'adresse d'une source la rejoint.
 */
import { enfant, enfants, lire, valeur } from '../gedcom.js';
import { adresses, coteDe, dateDans, estCote, estImage, estMemo, estPdf, estWeb, nettoyer, typeDe } from './lecture.js';
import { etatsDe } from './types.js';

const pointeur = v => /^@[^@]+@$/.test(v);
const de = (noeud, tag) => valeur(enfant(noeud, tag));
const quay = v => (/^[0-3]$/.test(v) ? Number(v) : null);

const nouveau = (cle, ref, titre) => ({ cle, ref, titre, champs: {}, medias: new Set(), personnes: new Map(), familles: new Set(), pages: new Set(), releves: new Set(), niveau: null });
/** Une personne du document : ce que ses citations disent d'elle. */
const noter = (doc, id, plus = {}) => {
  const p = doc.personnes.get(id) ?? { role: '', page: '', niveau: null, evenement: '' };
  for (const [k, v] of Object.entries(plus)) if (v !== null && v !== '') p[k] = v;
  doc.personnes.set(id, p);
};

/** Ce que le fichier contient, avant d'en faire des documents. */
function recenser(texte) {
  const fiches = lire(texte).fils;
  const parRef = new Map(fiches.filter(f => f.ref).map(f => [f.ref, f]));
  const noteDe = n => enfants(n, 'NOTE').map(x => (pointeur(valeur(x)) ? valeur(parRef.get(valeur(x))) : valeur(x))).join('\n').trim();
  const medias = new Map();
  let anonymes = 0;
  /** Le média que désigne une ligne OBJE : une fiche à part, ou écrit sur place. */
  const media = n => {
    const cle = pointeur(valeur(n)) ? valeur(n) : n.ref || `media${++anonymes}`;
    if (medias.has(cle)) return medias.get(cle);
    const noeud = pointeur(valeur(n)) ? parRef.get(cle) : n;
    if (!noeud) return null;
    const fichier = enfant(noeud, 'FILE');
    const m = {
      id: cle, fichier: valeur(fichier), titre: de(noeud, 'TITL') || de(fichier, 'TITL'), note: noteDe(noeud), dossier: de(noeud, '_DOSSIER'),
      portrait: [de(noeud, 'TYPE'), de(enfant(fichier, 'FORM'), 'TYPE')].includes('portrait'), source: null, personnes: new Set(), familles: new Set(),
    };
    medias.set(cle, m);
    return m;
  };
  fiches.filter(f => f.tag === 'OBJE' && f.ref).forEach(media);
  return { fiches, parRef, noteDe, media };
}

/** Les sources, leurs citations et les médias de chaque personne et famille. */
function rassembler(texte) {
  const { fiches, parRef, noteDe, media } = recenser(texte);
  const sources = new Map(), medias = new Set();
  const source = (cle, ref, titre) => sources.get(cle) ?? sources.set(cle, nouveau(cle, ref, titre)).get(cle);
  const joindre = (doc, noeud) => {
    for (const m of enfants(noeud, 'OBJE').map(media)) {
      if (!m || m.portrait) continue;
      m.source ??= doc;
      doc.medias.add(m);
    }
  };
  for (const f of fiches) {
    if (f.tag === 'OBJE' && f.ref) medias.add(media(f));
    if (f.tag !== 'SOUR' || !f.ref) continue;
    const d = source(f.ref, 'source', de(f, 'TITL') || 'Source sans titre'), depot = de(f, 'REPO');
    d.titre = de(f, 'TITL') || 'Source sans titre';
    d.champs = {
      auteur: de(f, 'AUTH'), depot: pointeur(depot) ? de(parRef.get(depot), 'NAME') : depot, commentaire: noteDe(f), transcription: de(f, 'TEXT'),
      cote: de(f, '_COTE'), type: de(f, '_TYPE'), date: de(f, '_DATE'), lieu: de(f, '_PLAC'), certitude: quay(de(f, '_QUAY')),
      verifier: de(f, '_VERIFIER') === 'oui', dossier: de(f, '_DOSSIER'), anciens: enfants(f, '_ANCIEN').map(valeur),
    };
    joindre(d, f);
  }

  const citer = (n, qui, union, evenement) => {
    const v = valeur(n);
    const d = source(pointeur(v) ? v : `texte:${nettoyer(v)}`, pointeur(v) ? 'source' : 'texte', pointeur(v) ? 'Source' : v);
    const niveau = quay(de(n, 'QUAY'));
    for (const id of qui) noter(d, id, { role: de(n, '_ROLE'), page: de(n, 'PAGE'), niveau, evenement });
    union.forEach(x => d.familles.add(x));
    if (de(n, 'PAGE')) d.pages.add(de(n, 'PAGE'));
    for (const t of [de(n, 'TEXT'), de(enfant(n, 'DATA'), 'TEXT')]) if (t) d.releves.add(t);
    if (niveau !== null) d.niveau = Math.max(d.niveau ?? 0, niveau);
    joindre(d, n);
  };
  const parcourir = (noeud, qui, union, evenement) => {
    for (const f of noeud.fils) {
      if (f.tag === 'SOUR' && f.reste && valeur(f) !== 'Appréciation personnelle') citer(f, qui, union, evenement);
      else if (f.tag === 'OBJE') {
        const m = media(f);
        if (!m || m.portrait) continue;
        medias.add(m);
        qui.forEach(x => m.personnes.add(x));
        union.forEach(x => m.familles.add(x));
      } else parcourir(f, qui, union, noeud.niveau === 0 ? f.tag : evenement);
    }
  };
  for (const f of fiches) {
    if (f.tag === 'INDI') parcourir(f, [f.ref], [], '');
    if (f.tag === 'FAM') parcourir(f, [de(f, 'HUSB'), de(f, 'WIFE')].filter(Boolean), [f.ref], '');
  }
  return { sources: [...sources.values()], medias: [...medias].filter(m => !m.portrait) };
}

/** Chaque média va à sa source ; les autres font un document par fichier. */
function regrouper({ sources, medias }) {
  const parAdresse = new Map();           // une adresse que deux sources citent ne désigne personne
  for (const d of sources) for (const u of adresses(d.champs.commentaire ?? '')) parAdresse.set(u, parAdresse.has(u) ? null : d);
  const seuls = new Map();
  for (const m of medias) {
    const cle = m.fichier && !estMemo(m.fichier) ? m.fichier : m.id;
    let doc = m.source ?? parAdresse.get(m.fichier) ?? seuls.get(cle);
    if (!doc) {
      doc = nouveau(m.id, 'media', m.titre || m.fichier.split('/').pop() || 'Média');
      seuls.set(cle, doc);
    }
    doc.medias.add(m);
    for (const id of m.personnes) noter(doc, id);
    m.familles.forEach(x => doc.familles.add(x));
  }
  return [...sources, ...seuls.values()];
}

/** La forme finale : ce qui se voit, ce qui manque, les liens, le type, la date. */
function achever(d, communeDans, presents) {
  const c = d.champs, medias = [...d.medias], fichiers = medias.map(m => m.fichier).filter(Boolean);
  // un fichier à nous doit exister ; une adresse web reste un lien, image ou PDF compris
  const locaux = [...new Set(fichiers.filter(f => !estWeb(f) && !estMemo(f)))];
  const vues = locaux.filter(f => (estImage(f) || estPdf(f)) && (!presents || presents.has(f)));
  const commentaire = c.commentaire ?? '';
  const liens = [...new Set([...fichiers.filter(estWeb), ...adresses(commentaire), ...[...d.pages].flatMap(adresses), ...medias.flatMap(m => (estMemo(m.fichier) ? [] : adresses(m.note)))])];
  const memos = medias.filter(m => estMemo(m.fichier)).map(m => m.note);
  const transcription = [c.transcription, ...memos, ...d.releves].filter(Boolean);
  const date = c.date || dateDans(d.titre);
  const dossier = c.dossier || medias.map(m => m.dossier).find(Boolean) || '';
  const depot = c.depot ?? '', cote = c.cote || coteDe(depot, commentaire);
  const personnes = d.personnes.keys();
  const contenus = [vues.length && 'scan', liens.length && 'lien', transcription.length && 'texte'].filter(Boolean);
  const doc = {
    cle: d.cle, ref: d.ref, anciens: c.anciens ?? [], titre: d.titre, auteur: c.auteur ?? '', depot: estCote(depot) ? '' : depot, cote,
    type: c.type || typeDe(d.titre, dossier, fichiers.length ? fichiers : liens), date, annee: Number(/\d{3,4}$/.exec(date)?.[0]) || null,
    lieu: c.lieu || communeDans(d.titre) || communeDans(commentaire), niveau: c.certitude ?? d.niveau, verifier: Boolean(c.verifier), dossier,
    commentaire, texteSource: c.transcription ?? '', transcription: [...new Set(transcription)].join('\n\n'),
    medias: medias.map(m => ({ id: m.id, fichier: m.fichier, titre: m.titre, note: m.note, absent: locaux.includes(m.fichier) && !vues.includes(m.fichier) })),
    pages: [...d.pages], liens, vues, manquants: locaux.filter(f => !vues.includes(f)), contenus: contenus.length ? contenus : ['reference'],
    personnes: [...personnes], roles: Object.fromEntries(d.personnes), familles: [...d.familles],
  };
  return { ...doc, etats: etatsDe(doc) };
}

/**
 * Tous les documents du fichier. `communes` : les noms connus de l'arbre, pour
 * reconnaître celle que cite un titre ; `presents` : les fichiers du serveur.
 */
export function cataloguer(texte, communes = [], presents = null) {
  const noms = [...new Set(communes)].filter(c => nettoyer(c).length > 2).sort((a, b) => b.length - a.length);
  const communeDans = t => { const p = ` ${nettoyer(t)} `; return noms.find(c => p.includes(` ${nettoyer(c)} `)) ?? ''; };
  return regrouper(rassembler(texte)).map(d => achever(d, communeDans, presents));
}

/** Le document que désigne cette clé, même après un regroupement ou un premier enregistrement. */
export const trouver = (documents, cle) => documents.find(d => d.cle === cle)
  ?? documents.find(d => d.anciens.includes(cle) || d.medias.some(m => m.id === cle));
