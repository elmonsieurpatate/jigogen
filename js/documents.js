/**
 * Les documents se déduisent du GEDCOM, rien n'est stocké à part : les sources
 * citées par des personnes et les médias (scan, photo, lien, mémo). Un média ne
 * rejoint une source que si le fichier le dit, ou si la source donne exactement
 * la même adresse : jamais sur le titre.
 */
import { enfant, enfants, lire, valeur } from './gedcom.js';
import { plier } from './ui/html.js';

export const TYPES = { naissance: 'Naissance', mariage: 'Mariage', deces: 'Décès', recensement: 'Recensement', militaire: 'Militaire', photo: 'Photo', lien: 'Lien', memo: 'Mémo', autre: 'Autre' };
/** Ce qu'un document met réellement à disposition (plusieurs à la fois possible). */
export const CONTENUS = { fichier: 'Scan, photo, PDF', lien: 'Lien externe', texte: 'Texte', reference: 'Référence seule' };

const estImage = f => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(f);
const estPdf = f => /\.pdf(\?|$)/i.test(f);
const estWeb = f => /^https?:/i.test(f);
const estMemo = f => f.startsWith('memo:');
const pointeur = v => /^@[^@]+@$/.test(v);
const adresses = texte => (texte.match(/https?:\/\/\S+/g) ?? []).map(u => u.replace(/[).,;]+$/, ''));
/** Mots seuls, sans ponctuation : pour comparer titres et communes. */
export const nettoyer = s => plier(s).replace(/[^a-z0-9]+/g, ' ').trim();
const de = (noeud, tag) => valeur(enfant(noeud, tag));
const reunir = (ensemble, ajouts) => ajouts.forEach(x => ensemble.add(x));

/** Les étiquettes d'un document : [libellé, variante du composant .badge]. */
export const etiquettes = d => [
  d.vues.some(estImage) && ['Image', 'ok'], d.vues.some(estPdf) && ['PDF', 'ok'],
  d.contenus.includes('lien') && ['Lien', ''], d.contenus.includes('texte') && ['Texte', ''],
  d.contenus.includes('reference') && ['Référence seule', 'v1'], d.manquants.length && ['Fichier absent', 'v0'],
].filter(Boolean);

const INDICES = [['recensement', /recensement|liste nominative/], ['militaire', /militaire|matricule|conscription|poilu|livret/],
  ['mariage', /\bmariage/], ['deces', /\b(deces\b|sepulture|inhumation|obseques)/], ['naissance', /\b(naissance|bapteme)/]];

/** Le type d'après ce que disent le titre et le dossier ; sinon d'après le fichier. */
export function typeDe(titre, dossier, fichiers) {
  const t = nettoyer(`${titre} ${dossier}`);
  const dit = INDICES.find(([, motif]) => motif.test(t));
  if (dit) return dit[0];
  const f = fichiers[0] ?? '';
  if (estMemo(f)) return 'memo';
  if (estImage(f)) return 'photo';
  return estWeb(f) && !estPdf(f) ? 'lien' : 'autre';
}

/** Ce que le fichier contient, avant d'en faire des documents. */
function recenser(syntaxe) {
  const fiches = syntaxe.fils;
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
    const fichiers = enfants(noeud, 'FILE');
    const fichier = fichiers[0];
    const m = {
      cle, fichier: valeur(fichier), fichiers: fichiers.map(valeur).filter(Boolean), titre: de(noeud, 'TITL') || de(fichier, 'TITL'), note: noteDe(noeud), dossier: de(noeud, '_DOSSIER'),
      portrait: [de(noeud, 'TYPE'), de(enfant(fichier, 'FORM'), 'TYPE')].includes('portrait'), source: null, personnes: new Set(), familles: new Set(),
    };
    medias.set(cle, m);
    return m;
  };
  fiches.filter(f => f.tag === 'OBJE' && f.ref).forEach(media);
  return { fiches, parRef, noteDe, media };
}

const nouveau = (cle, titre) => ({ cle, titre, auteur: '', depot: '', note: '', niveau: null, medias: new Set(), personnes: new Set(), familles: new Set(), pages: new Set(), textes: new Set(), urls: new Set(), dates: new Set(), lieux: new Set(), types: new Set() });
const TYPES_EVENEMENT = { BIRT: 'naissance', BAPM: 'naissance', CHR: 'naissance', MARR: 'mariage', DEAT: 'deces', BURI: 'deces', CREM: 'deces', CENS: 'recensement' };
const TYPE_SOURCE = { naissance: 'naissance', bapteme: 'naissance', mariage: 'mariage', deces: 'deces', sepulture: 'deces', recensement: 'recensement', 'document militaire': 'militaire', militaire: 'militaire' };
const unique = values => values.size === 1 ? values.values().next().value : '';
const lireUrls = n => ['_URL','WWW','URL'].flatMap(tag => enfants(n,tag).flatMap(f => adresses(valeur(f))));

/** Les sources, leurs citations et les médias de chaque personne et famille. */
function rassembler(syntaxe) {
  const { fiches, parRef, noteDe, media } = recenser(syntaxe);
  const sources = new Map(), medias = new Set();
  const source = (cle, titre) => sources.get(cle) ?? sources.set(cle, nouveau(cle, titre)).get(cle);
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
    const d = source(f.ref, de(f, 'TITL') || 'Source sans titre'), depot = de(f, 'REPO');
    Object.assign(d, { auteur: de(f, 'AUTH'), depot: pointeur(depot) ? de(parRef.get(depot), 'NAME') : depot, note: noteDe(f) });
    if (de(f, 'TEXT')) d.textes.add(de(f, 'TEXT'));
    reunir(d.urls, lireUrls(f));
    if (de(f, '_DATE')) d.dateSource = de(f, '_DATE');
    if (de(f, '_PLACE') || de(f, 'PLAC')) d.lieuSource = de(f, '_PLACE') || de(f, 'PLAC');
    d.typeSource = TYPE_SOURCE[nettoyer(de(f, '_TYPE'))] ?? '';
    joindre(d, f);
  }

  const citer = (n, qui, union, evenement) => {
    const v = valeur(n);
    const d = source(pointeur(v) ? v : `texte:${nettoyer(v)}`, pointeur(v) ? 'Source' : v);
    reunir(d.personnes, qui);
    reunir(d.familles, union);
    if (de(n, 'PAGE')) d.pages.add(de(n, 'PAGE'));
    reunir(d.urls, lireUrls(n));
    const date = de(enfant(n,'DATA'),'DATE') || de(evenement,'DATE');
    const lieu = de(evenement,'PLAC');
    if (date) d.dates.add(date);
    if (lieu) d.lieux.add(lieu);
    if (TYPES_EVENEMENT[evenement?.tag]) d.types.add(TYPES_EVENEMENT[evenement.tag]);
    reunir(d.textes, [de(n, 'TEXT'), de(enfant(n, 'DATA'), 'TEXT')].filter(Boolean));
    if (/^[0-3]$/.test(de(n, 'QUAY'))) d.niveau = Math.max(d.niveau ?? 0, Number(de(n, 'QUAY')));
    joindre(d, n);
  };
  const parcourir = (noeud, qui, union, evenement = null) => {
    for (const f of noeud.fils) {
      if (f.tag === 'SOUR' && f.reste && valeur(f) !== 'Appréciation personnelle') citer(f, qui, union, evenement);
      else if (f.tag === 'OBJE') {
        const m = media(f);
        if (!m || m.portrait) continue;
        medias.add(m);
        reunir(m.personnes, qui);
        reunir(m.familles, union);
      } else parcourir(f, qui, union, TYPES_EVENEMENT[f.tag] || ['EVEN','RESI','OCCU'].includes(f.tag) ? f : evenement);
    }
  };
  for (const f of fiches) {
    if (f.tag === 'INDI') parcourir(f, [f.ref], []);
    if (f.tag === 'FAM') parcourir(f, [de(f, 'HUSB'), de(f, 'WIFE')].filter(Boolean), [f.ref]);
  }
  return { sources: [...sources.values()], medias: [...medias].filter(m => !m.portrait) };
}

/** Chaque média va à sa source ; les autres font un document par fichier. */
function regrouper({ sources, medias }) {
  const parAdresse = new Map();           // une adresse que deux sources citent ne désigne personne
  for (const d of sources) for (const u of new Set([...adresses(d.note),...d.urls])) parAdresse.set(u, parAdresse.has(u) ? null : d);
  const seuls = new Map();
  for (const m of medias) {
    const cle = m.fichiers?.length===1 && m.fichier && !estMemo(m.fichier) ? m.fichier : m.cle;
    let doc = m.source ?? parAdresse.get(m.fichier) ?? seuls.get(cle);
    if (!doc) {
      doc = { ...nouveau(m.cle, m.titre || m.fichier.split('/').pop() || 'Média'), note: m.note };
      seuls.set(cle, doc);
    }
    doc.medias.add(m);
    reunir(doc.personnes, [...m.personnes]);
    reunir(doc.familles, [...m.familles]);
  }
  return [...sources, ...seuls.values()];
}

/** La forme finale : ce qui se voit, ce qui manque, les liens, le type, l'année. */
function achever(d, communeDans, presents) {
  const medias = [...d.medias], fichiers = medias.flatMap(m => m.fichiers ?? [m.fichier]).filter(Boolean);
  // un fichier à nous doit exister ; une adresse web reste un lien, image ou PDF compris
  const locaux = [...new Set(fichiers.filter(f => !estWeb(f) && !estMemo(f)))];
  const vues = locaux.filter(f => (estImage(f) || estPdf(f)) && (!presents || presents.has(f)));
  const liens = [...new Set([...d.urls, ...fichiers.filter(estWeb), ...adresses(d.note), ...[...d.pages].flatMap(adresses)])];
  const transcription = [...new Set([...d.textes, ...medias.filter(m => estMemo(m.fichier)).map(m => m.note)].filter(Boolean))].join('\n\n');
  const contenus = [vues.length && 'fichier', liens.length && 'lien', transcription && 'texte'].filter(Boolean);
  const date = d.dateSource || unique(d.dates);
  const anneeExplicite = /^\d{4}$/.test(date) ? date : /^(?:\d{1,2} )?(?:[A-Z]{3} )?(\d{4})$/.exec(date)?.[1] || /^(\d{4})-\d{2}(?:-\d{2})?$/.exec(date)?.[1];
  const anneeTitre = !d.dates.size && !d.dateSource ? /\b(1[5-9]\d\d|20[0-4]\d)\b/.exec(d.titre)?.[1] : '';
  const annee = anneeExplicite || anneeTitre;
  const lieu = d.lieuSource || unique(d.lieux);
  return {
    cle: d.cle, titre: d.titre, auteur: d.auteur, depot: d.depot, niveau: d.niveau, pages: [...d.pages], personnes: [...d.personnes], familles: [...d.familles],
    description: [...new Set([d.note, ...medias.filter(m => !estMemo(m.fichier)).map(m => m.note)].filter(Boolean))].join('\n\n'),
    transcription, liens, vues, manquants: locaux.filter(f => !vues.includes(f)), contenus: contenus.length ? contenus : ['reference'],
    annee: annee ? Number(annee) : null, date, dates: [...d.dates], anneeOrigine: anneeExplicite ? 'date' : anneeTitre ? 'titre' : null,
    commune: lieu || (!d.lieux.size ? communeDans(d.titre) || communeDans(d.note) : ''), lieux: [...d.lieux],
    type: d.typeSource || unique(d.types) || typeDe(d.titre, medias.map(m => m.dossier).join(' '), fichiers.length ? fichiers : liens),
  };
}

/**
 * Tous les documents du fichier. `communes` : les noms connus de l'arbre, pour
 * reconnaître celle que cite un titre ; `presents` : les fichiers du serveur.
 */
export function cataloguer(texte, communes = [], presents = null, syntaxe = lire(texte)) {
  const noms = [...new Set(communes)].filter(c => nettoyer(c).length > 2).sort((a, b) => b.length - a.length);
  const communeDans = t => { const p = ` ${nettoyer(t)} `; return noms.find(c => p.includes(` ${nettoyer(c)} `)) ?? ''; };
  return regrouper(rassembler(syntaxe)).map(d => achever(d, communeDans, presents));
}
