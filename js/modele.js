/** Ce que le GEDCOM dit des personnes et des familles. */
import { enfant, enfants, lire, valeur } from './gedcom.js';

const MOIS = { JAN: 'janvier', FEB: 'février', MAR: 'mars', APR: 'avril', MAY: 'mai', JUN: 'juin', JUL: 'juillet', AUG: 'août', SEP: 'septembre', OCT: 'octobre', NOV: 'novembre', DEC: 'décembre' };
const PRECISIONS = { ABT: 'vers', CAL: 'vers', EST: 'vers', BEF: 'avant', AFT: 'après', BET: 'entre', AND: 'et', FROM: 'de', TO: 'à' };

export const dateEnClair = d => d.split(/\s+/)
  .map((m, i, t) => MOIS[m] ?? PRECISIONS[m] ?? (m === '1' && MOIS[t[i + 1]] ? '1er' : m)).join(' ');
const annee = d => /\b\d{3,4}\b/.exec(d)?.[0] ?? '';

function evenement(noeud, tag) {
  const e = enfant(noeud, tag);
  return e && !(tag === 'DEAT' && valeur(e).trim().toUpperCase() === 'N') ? { date: valeur(enfant(e, 'DATE')), lieu: valeur(enfant(e, 'PLAC')) } : undefined;
}

/** La photo de profil : un média marqué « portrait », dans la fiche ou à part. */
function portrait(fiche, medias) {
  for (const o of enfants(fiche, 'OBJE')) {
    const m = medias.get(valeur(o)) ?? o, f = enfant(m, 'FILE');
    if (f && [valeur(enfant(m, 'TYPE')), valeur(enfant(enfant(f, 'FORM'), 'TYPE'))].includes('portrait') && /\.(jpe?g|png|webp|gif)(\?|$)/i.test(valeur(f))) return valeur(f);
  }
  return '';
}

/** Les photos, documents, liens et mémos d'une fiche (la photo de profil à part). */
function pieces(fiche, medias) {
  return enfants(fiche, 'OBJE').flatMap(o => {
    const m = medias.get(valeur(o)), f = enfant(m, 'FILE');
    if (!f || [valeur(enfant(m, 'TYPE')), valeur(enfant(enfant(f, 'FORM'), 'TYPE'))].includes('portrait')) return [];
    return [{ id: valeur(o), fichier: valeur(f), titre: valeur(enfant(f, 'TITL')) || valeur(enfant(m, 'TITL')), note: valeur(enfant(m, 'NOTE')), dossier: valeur(enfant(m, '_DOSSIER')) }];
  });
}

export function modele(texte, syntaxe = lire(texte)) {
  const personnes = new Map(), familles = new Map(), sources = new Map(), notes = new Map(), medias = new Map();
  const fiches = syntaxe.fils;
  for (const f of fiches) {
    if (f.tag === 'SOUR') sources.set(f.ref, valeur(enfant(f, 'TITL')) || f.ref);
    if (f.tag === 'NOTE') notes.set(f.ref, valeur(f));
    if (f.tag === 'OBJE') medias.set(f.ref, f);
  }
  const note = n => notes.get(valeur(n)) ?? valeur(n);
  for (const f of fiches) {
    if (f.tag === 'INDI') {
      // nom d'usage (« married ») et nom de naissance, comme le fait le serveur
      const noms = enfants(f, 'NAME');
      const type = n => valeur(enfant(n, 'TYPE')).toLowerCase();
      const marie = noms.find(n => type(n) === 'married');
      const jeune = marie && noms.find(n => ['birth', 'maiden'].includes(type(n)));
      const [prenom = '', patronyme = ''] = valeur(marie ?? noms[0]).split('/').map(s => s.trim());
      const cause = valeur(enfant(enfant(f, 'DEAT'), 'CAUS'));
      const naissance = evenement(f, 'BIRT'), deces = evenement(f, 'DEAT');
      const citees = [f, ...f.fils].flatMap(n => enfants(n, 'SOUR')).map(s => sources.get(valeur(s)) ?? valeur(s));
      // les citations de la fiche elle-même, et la meilleure fiabilité (QUAY 0 à 3)
      const fiche = enfants(f, 'SOUR');
      const quays = fiche.map(s => valeur(enfant(s, 'QUAY'))).filter(q => /^[0-3]$/.test(q)).map(Number);
      personnes.set(f.ref, {
        medias: enfants(f, 'OBJE').length, citations: fiche.length, niveau: quays.length ? Math.max(...quays) : null,
        id: f.ref, prenom, patronyme, nomNaissance: valeur(jeune).split('/')[1]?.trim() ?? '', variantes: noms.map(n => valeur(n).replace(/\//g, ' ').trim()).join(' · '), cause, nom: `${prenom} ${patronyme}`.trim() || 'Sans nom', sexe: valeur(enfant(f, 'SEX')),
        entourage: enfants(f, '_JIGO_ENTOURAGE').some(n=>valeur(n).trim()==='Y'),
        naissance, deces, vivant: valeur(enfant(f, '_VIVANT')),
        citees: fiche.map(s => ({ titre: sources.get(valeur(s)) ?? valeur(s), niveau: valeur(enfant(s, 'QUAY')) })),
        pieces: pieces(f, medias), dossiers: enfants(f, '_DOSSIER').map(valeur),
        // la fiabilité notée sur le lien lui-même, quand le fichier la donne
        filiations: Object.fromEntries(enfants(f, 'FAMC').filter(n => enfant(n, 'QUAY')).map(n => [valeur(n), Number(valeur(enfant(n, 'QUAY')))])), photo: portrait(f, medias), metier: enfants(f, 'OCCU').map(valeur).join(', '),
        dates: [annee(naissance?.date ?? ''), annee(deces?.date ?? '')],
        notes: enfants(f, 'NOTE').map(note).filter(Boolean), sources: [...new Set(citees.filter(Boolean))],
        chezParents: enfants(f, 'FAMC').map(valeur), enCouple: enfants(f, 'FAMS').map(valeur),
      });
    }
    if (f.tag === 'FAM') {
      familles.set(f.ref, { maris: enfants(f, 'HUSB').map(valeur), conjoints: [...enfants(f, 'HUSB'), ...enfants(f, 'WIFE')].map(valeur), enfants: enfants(f, 'CHIL').map(valeur), mariage: evenement(f, 'MARR'), divorce: Boolean(enfant(f, 'DIV')), divorceDate: valeur(enfant(enfant(f, 'DIV'), 'DATE')) });
    }
  }
  const lieux = [...personnes.values()].flatMap(p => [p.naissance?.lieu, p.deces?.lieu]);
  // l'auteur du fichier (SUBM) : le point de départ à défaut de réglage
  const auteur = valeur(enfant(fiches.find(f => f.tag === 'SUBM'), 'NAME')).replace(/\//g, '').replace(/\s+/g, ' ').trim();
  return { personnes, familles, auteur, communes: [...new Set(lieux.filter(Boolean).map(l => l.split(',').map(x => x.trim()).filter(Boolean)[0]))] };
}

/** Entrée des vues familiales, sans modifier le modèle complet ni le moteur de placement. */
export function arbreFamilial(arbre) {
  if (!arbre || ![...arbre.personnes.values()].some(p => p.entourage)) return arbre;
  const personnes = new Map([...arbre.personnes].filter(([,p])=>!p.entourage));
  // Défense supplémentaire pour un éventuel fichier ancien incohérent : ne jamais transmettre de référence hors arbre au moteur.
  const familles = new Map([...arbre.familles].filter(([,f])=>[...f.conjoints,...f.enfants].every(id=>!arbre.personnes.get(id)?.entourage)));
  return {...arbre,personnes,familles};
}

/** Les proches d'une personne : [libellé, liste de personnes]. */
export function proches({ personnes, familles }, p) {
  const de = (refs, champ) => [...new Set(refs.flatMap(r => familles.get(r)?.[champ] ?? []))]
    .filter(id => id !== p.id && personnes.has(id)).map(id => personnes.get(id));
  return [
    ['Parents', de(p.chezParents, 'conjoints')], ['Frères et sœurs', de(p.chezParents, 'enfants')],
    ['Conjoints', de(p.enCouple, 'conjoints')], ['Enfants', de(p.enCouple, 'enfants')],
  ];
}

/** Une date GEDCOM en nombre pour trier : AAAAMMJJ, 0 pour ce qui manque. */
export function rang(date = '') {
  const m = /(?:\b(\d{1,2}) )?(?:\b([A-Z]{3}) )?\b(\d{3,4})\b/.exec(date);
  if (!m) return 0;
  const mois = Object.keys(MOIS).indexOf(m[2]) + 1;
  return Number(m[3]) * 10000 + mois * 100 + Number(m[1] ?? 0);
}

/** Sans décès enregistré et née il y a moins de 105 ans. Sans date : on ne sait pas. */
export const enVie = (p, cetteAnnee = new Date().getFullYear()) => !p.deces && Boolean(rang(p.naissance?.date)) && cetteAnnee - Math.floor(rang(p.naissance.date) / 10000) < 105;

/** Les événements datés d'une vie et de ses proches directs, dans l'ordre. */
export function chronologie(arbre, p) {
  const { personnes, familles } = arbre;
  const liste = [];
  const debut = rang(p.naissance?.date), fin = rang(p.deces?.date);
  const ajouter = (e, titre, qui) => {
    const r = rang(e?.date);
    if (r) liste.push({ rang: r, date: e.date, lieu: e.lieu, titre, qui: qui?.id, age: debut && r > debut ? Math.floor((r - debut) / 10000) : null });
  };
  // ce qui arrive aux proches ne compte que de son vivant
  const vecu = e => { const r = rang(e?.date); return r && (!debut || r >= debut) && (!fin || r <= fin); };
  ajouter(p.naissance, 'Naissance');
  for (const ref of p.enCouple) {
    const f = familles.get(ref);
    if (!f) continue;
    const conjoint = personnes.get(f.conjoints.find(id => id !== p.id));
    ajouter(f.mariage, conjoint ? `Mariage avec ${conjoint.nom}` : 'Mariage', conjoint);
    for (const petit of f.enfants.map(id => personnes.get(id)).filter(Boolean)) ajouter(petit.naissance, `Naissance de ${petit.nom}`, petit);
    if (vecu(conjoint?.deces)) ajouter(conjoint.deces, `Décès de ${conjoint.nom}`, conjoint);
  }
  for (const [, l] of proches(arbre, p).slice(0, 1)) for (const parent of l) if (vecu(parent.deces)) ajouter(parent.deces, `Décès de ${parent.nom}`, parent);
  ajouter(p.deces, 'Décès');
  return liste.sort((a, b) => a.rang - b.rang);
}
