/** Famille entièrement inventée : les mêmes faits pour les trois prototypes. */
const P = (id, prenom, nom, sexe, n, nl, d, dl, metier, pere = '', mere = '') => ({ id, prenom, nom, sexe, n, nl, d, dl, metier, pere, mere, complet: `${prenom} ${nom}` });
export const personnes = [
  P('yves', 'Yves', 'Kerlann', 'M', 1838, 'Plouénec', 1902, 'Plouénec', 'Laboureur'),
  P('anne', 'Anne', 'Le Droff', 'F', 1842, 'Kergaduc', 1919, 'Plouénec', 'Fileuse'),
  P('jean', 'Jean', 'Kerlann', 'M', 1866, 'Plouénec', 1932, 'Port-Lanvern', 'Sabotier', 'yves', 'anne'),
  P('soizic', 'Françoise', 'Kerlann', 'F', 1869, 'Plouénec', 1944, 'Plouénec', 'Couturière', 'yves', 'anne'),
  P('marie', 'Marie', 'Tanguy', 'F', 1871, 'Kergaduc', 1950, 'Port-Lanvern', 'Ménagère'),
  P('louis', 'Louis', 'Kerlann', 'M', 1897, 'Plouénec', 1975, 'Port-Lanvern', 'Sabotier puis menuisier', 'jean', 'marie'),
  P('joseph', 'Joseph', 'Kerlann', 'M', 1900, 'Plouénec', 1917, 'Verdun', 'Apprenti', 'jean', 'marie'),
  P('perrine', 'Perrine', 'Kerlann', 'F', 1904, 'Port-Lanvern', 1988, 'Brest', 'Institutrice', 'jean', 'marie'),
  P('jeanne', 'Jeanne', 'Guéguen', 'F', 1899, 'Moëlan', 1981, 'Port-Lanvern', 'Ouvrière en conserverie'),
  P('rene', 'René', 'Kerlann', 'M', 1921, 'Port-Lanvern', 1993, 'Nantes', 'Marin', 'louis', 'jeanne'),
  P('henriette', 'Henriette', 'Kerlann', 'F', 1924, 'Port-Lanvern', 2011, 'Port-Lanvern', 'Commerçante', 'louis', 'jeanne'),
  P('odette', 'Odette', 'Morvan', 'F', 1926, 'Brest', 2014, 'Nantes', 'Infirmière'),
  P('alain', 'Alain', 'Kerlann', 'M', 1950, 'Nantes', 0, '', 'Géomètre', 'rene', 'odette'),
];
export const unions = [['yves', 'anne', 1864, 'Kergaduc'], ['jean', 'marie', 1895, 'Kergaduc'], ['louis', 'jeanne', 1920, 'Port-Lanvern'], ['rene', 'odette', 1948, 'Brest']];

export const sources = [
  { id: 's1', titre: 'Naissances de Plouénec, 1863-1872', depot: 'Archives départementales (fictives)', cote: '3 E 12/4' },
  { id: 's2', titre: 'Naissances et mariages, 1893-1902', depot: 'Archives départementales (fictives)', cote: '3 E 12/9' },
  { id: 's3', titre: 'Listes nominatives de recensement', depot: 'Archives départementales (fictives)', cote: '6 M 41' },
  { id: 's4', titre: 'Registres matricules militaires', depot: 'Archives départementales (fictives)', cote: '1 R 1204' },
  { id: 's5', titre: 'Papiers de famille', depot: 'Chez Henriette, boîte verte', cote: 'FAM-1' },
];

const D = (id, type, titre, an, date, lieu, qui, source, page, image, extra = {}) => ({ id, type, titre, an, date, lieu, qui, source, page, scan: image, lien: false, texte: '', ...extra });
export const actes = [
  D('a1', 'mariage', 'Mariage d’Yves Kerlann et Anne Le Droff', 1864, '14 février 1864', 'Kergaduc', ['yves', 'anne'], 's1', 'vue 12', true, { texte: 'L’an mil huit cent soixante-quatre, le quatorze février, ont comparu Yves Kerlann, laboureur, âgé de vingt-six ans, et demoiselle Anne Le Droff, fileuse, âgée de vingt-deux ans.', lien: true }),
  D('a2', 'naissance', 'Naissance de Jean Kerlann', 1866, '19 août 1866', 'Plouénec', ['jean', 'yves', 'anne'], 's1', 'vue 41', true, { texte: 'Le dix-neuf août mil huit cent soixante-six, à six heures du matin, est né au village de Kerlann un enfant de sexe masculin, fils d’Yves Kerlann et d’Anne Le Droff, auquel on a donné le prénom de Jean.', lien: true }),
  D('a3', 'naissance', 'Naissance de Françoise Kerlann', 1869, '2 mai 1869', 'Plouénec', ['soizic', 'yves', 'anne'], 's1', 'vue 88', false, { lien: true }),
  D('a4', 'militaire', 'Matricule de Jean Kerlann, classe 1886', 1886, '1886', 'Quimper', ['jean'], 's4', 'n° 1147', true, { texte: 'Cheveux châtains, yeux gris, taille 1 m 64. Exerce la profession de sabotier. Service accompli au 118e régiment d’infanterie.' }),
  D('a5', 'mariage', 'Mariage de Jean Kerlann et Marie Tanguy', 1895, '27 janvier 1895', 'Kergaduc', ['jean', 'marie', 'yves', 'anne'], 's2', 'vue 7', true, { texte: 'Ont comparu Jean Kerlann, sabotier, fils majeur d’Yves, et Marie Tanguy, ménagère, âgée de vingt-trois ans.' }),
  D('a6', 'naissance', 'Naissance de Louis Kerlann', 1897, '3 mars 1897', 'Plouénec', ['louis', 'jean', 'marie'], 's2', 'vue 33', true, { texte: 'Le trois mars mil huit cent quatre-vingt-dix-sept est né Louis, fils de Jean Kerlann, sabotier, et de Marie Tanguy.', lien: true }),
  D('a7', 'naissance', 'Naissance de Joseph Kerlann', 1900, '11 juin 1900', 'Plouénec', ['joseph', 'jean', 'marie'], 's2', 'vue 90', false),
  D('a8', 'deces', 'Décès d’Yves Kerlann', 1902, '8 janvier 1902', 'Plouénec', ['yves'], 's2', 'vue 101', false, { lien: true }),
  D('a9', 'recensement', 'Recensement de Port-Lanvern, 1906', 1906, '1906', 'Port-Lanvern', ['jean', 'marie', 'louis', 'joseph', 'perrine'], 's3', 'page 14', true, { texte: 'Kerlann Jean, 39 ans, chef de ménage, sabotier. Tanguy Marie, 35 ans, épouse. Louis, 9 ans. Joseph, 6 ans. Perrine, 2 ans.' }),
  D('a10', 'militaire', 'Matricule de Louis Kerlann, classe 1917', 1917, '1917', 'Quimper', ['louis'], 's4', 'n° 2203', true, { lien: true }),
  D('a11', 'deces', 'Mort pour la France de Joseph Kerlann', 1917, '6 avril 1917', 'Verdun', ['joseph'], 's4', 'fiche 88', true, { texte: 'Soldat au 19e régiment d’infanterie, tué à l’ennemi.' }),
  D('a12', 'mariage', 'Mariage de Louis Kerlann et Jeanne Guéguen', 1920, '12 septembre 1920', 'Port-Lanvern', ['louis', 'jeanne', 'jean', 'marie'], 's2', 'vue 140', false),
  D('a13', 'recensement', 'Recensement de Port-Lanvern, 1921', 1921, '1921', 'Port-Lanvern', ['louis', 'jeanne', 'jean', 'marie', 'perrine'], 's3', 'page 3', true),
  D('a14', 'photo', 'La noce devant l’église', 1920, '1920', 'Port-Lanvern', ['louis', 'jeanne'], 's5', 'n° 4', true),
  D('a15', 'recensement', 'Recensement de Port-Lanvern, 1931', 1931, '1931', 'Port-Lanvern', ['louis', 'jeanne', 'rene', 'henriette', 'marie'], 's3', 'page 22', true, { lien: true }),
  D('a16', 'deces', 'Décès de Jean Kerlann', 1932, '17 novembre 1932', 'Port-Lanvern', ['jean'], 's3', 'vue 5', false),
  D('a17', 'mariage', 'Mariage de René Kerlann et Odette Morvan', 1948, '5 juin 1948', 'Brest', ['rene', 'odette'], 's5', 'n° 9', true),
  D('a18', 'photo', 'Louis à l’atelier', 1955, 'vers 1955', 'Port-Lanvern', ['louis'], 's5', 'n° 17', true),
];

export const notes = [
  { id: 'n1', titre: 'Retrouver l’acte de décès de Jean', date: '12 décembre', qui: ['jean'], actes: ['a16'], texte: 'La date vient d’une pierre tombale. L’acte n’est pas encore vu : les registres de Port-Lanvern de 1932 sont en mairie.', taches: [['Écrire à la mairie de Port-Lanvern', false], ['Vérifier les tables décennales 1923-1932', true]] },
  { id: 'n2', titre: 'Ce que raconte Henriette sur la saboterie', date: '3 décembre', qui: ['jean', 'louis', 'henriette'], actes: ['a14'], texte: 'Louis aurait repris l’atelier de son père en 1921, puis serait passé à la menuiserie quand les sabots ne se vendaient plus. L’atelier se trouvait rue du Port.', taches: [['Chercher la patente aux archives', false]] },
  { id: 'n3', titre: 'Frères et sœurs d’Yves', date: '21 novembre', qui: ['yves'], actes: ['a1'], texte: 'L’acte de mariage cite deux témoins du même nom. Ce sont peut-être ses frères.', taches: [['Dépouiller les naissances 1830-1845', false], ['Relire les témoins du mariage', true]] },
  { id: 'n4', titre: 'La photo de la noce', date: '9 novembre', qui: ['louis', 'jeanne'], actes: ['a14', 'a12'], texte: 'Au dos : « septembre 1920 ». L’homme à gauche pourrait être Jean.', taches: [['Faire identifier les invités par la famille', false]] },
];

export const TYPES = { naissance: 'Naissance', mariage: 'Mariage', deces: 'Décès', recensement: 'Recensement', militaire: 'Militaire', photo: 'Photo' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const plier = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const qui = id => personnes.find(p => p.id === id);
export const acte = id => actes.find(a => a.id === id);
export const source = id => sources.find(s => s.id === id);
export const vie = p => `${p.n || '?'} – ${p.d || (p.n > 1930 ? '' : '?')}`;
export const initiales = p => p.prenom[0] + p.nom.split(' ').pop()[0];
export const actesDe = id => actes.filter(a => a.qui.includes(id)).sort((a, b) => a.an - b.an);
export const notesDe = id => notes.filter(n => n.qui.includes(id));
export const parents = p => [qui(p.pere), qui(p.mere)].filter(Boolean);
export const enfants = p => personnes.filter(x => x.pere === p.id || x.mere === p.id);
export const fratrie = p => personnes.filter(x => x.id !== p.id && p.pere && x.pere === p.pere);
export const couples = p => unions.filter(u => u[0] === p.id || u[1] === p.id).map(([a, b, an, lieu]) => ({ avec: qui(a === p.id ? b : a), an, lieu }));

/** Les faits d'une vie et ce qui les prouve : « prouve » (image vue), « indice » (référence seule), « manque ». */
export function preuves(p) {
  const trouve = (type, filtre = () => true) => actesDe(p.id).filter(a => a.type === type && filtre(a));
  const fait = (nom, an, lieu, l) => ({ nom, an, lieu, actes: l, etat: l.some(a => a.scan) ? 'prouve' : l.length ? 'indice' : 'manque' });
  return [
    fait('Naissance', p.n, p.nl, trouve('naissance', a => a.qui[0] === p.id)),
    ...couples(p).map(c => fait(`Mariage avec ${c.avec.prenom}`, c.an, c.lieu, trouve('mariage', a => a.qui.includes(c.avec.id) && a.an === c.an))),
    ...(p.d ? [fait('Décès', p.d, p.dl, trouve('deces', a => a.qui[0] === p.id))] : []),
    ...trouve('recensement').map(a => fait('Recensement', a.an, a.lieu, [a])),
    ...trouve('militaire').map(a => fait('Service militaire', a.an, a.lieu, [a])),
  ].sort((a, b) => a.an - b.an);
}

/** Une page de registre dessinée : papier, réglure, écriture. Aucune vraie archive. */
export function scan(a) {
  if (a.type === 'photo') {
    return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(a.titre)}"><rect width="400" height="300" fill="#9b8b72"/><rect y="200" width="400" height="100" fill="#6e604c"/><path d="M130 200V90l70-55 70 55v110z" fill="#c2b398"/><path d="M180 200v-50a20 20 0 0 1 40 0v50z" fill="#4d4233"/>${[60, 105, 150, 250, 295, 340].map((x, i) => `<g fill="${i % 2 ? '#2f291f' : '#463d2e'}"><circle cx="${x}" cy="${178 + (i % 3) * 6}" r="11"/><path d="M${x - 16} 262v-40q16-30 32 0v40z"/></g>`).join('')}<rect width="400" height="300" fill="none" stroke="#e9dfca" stroke-width="18"/></svg>`;
  }
  const texte = `${a.texte || a.titre} ${'Fait en présence des témoins qui ont signé avec nous après lecture faite. '.repeat(3)}`.split(' ');
  const lignes = [];
  for (const mot of texte) {
    if (!lignes.length || (lignes.at(-1) + mot).length > 46) lignes.push(mot); else lignes[lignes.length - 1] += ` ${mot}`;
    if (lignes.length > 13) break;
  }
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(a.titre)}"><rect width="400" height="300" fill="#efe4c8"/><path d="M62 0v300" stroke="#a5473a" stroke-opacity=".35"/><text x="12" y="44" font-family="Ecriture" font-size="15" fill="#5a4530">N° ${a.id.slice(1)}</text><text x="10" y="64" font-family="Ecriture" font-size="12" fill="#5a4530">${a.an}</text><text x="74" y="26" font-family="Ecriture" font-size="17" fill="#2e2113">${esc(a.titre.slice(0, 40))}</text>${lignes.slice(0, 13).map((l, i) => `<path d="M70 ${52 + i * 19}H388" stroke="#8b7a58" stroke-opacity=".25"/><text x="${74 + (i % 3) * 2}" y="${49 + i * 19}" font-family="Ecriture" font-size="13.5" fill="#35281a" textLength="${l.length > 30 ? 308 : l.length * 7}" lengthAdjust="spacingAndGlyphs">${esc(l)}</text>`).join('')}</svg>`;
}

/** Lieux de la famille : les villages inventés sont placés en Bretagne pour la carte. */
export const lieux = { Plouénec: [48.12, -3.62], Kergaduc: [48.07, -3.55], 'Port-Lanvern': [47.83, -3.86], Moëlan: [47.81, -3.63], Quimper: [47.99, -4.1], Brest: [48.39, -4.49], Nantes: [47.22, -1.55], Verdun: [49.16, 5.38] };
export const taches = [
  ...notes.flatMap(n => n.taches.map(([titre, faite], i) => ({ id: `${n.id}-${i}`, titre, faite, note: n.id, qui: n.qui[0], echeance: faite ? '' : ['15 janvier', '1er février', ''][i % 3] }))),
  { id: 't9', titre: 'Scanner la boîte verte d’Henriette', faite: false, note: '', qui: 'henriette', echeance: '20 janvier' },
];
export const pistes = [
  { id: 'p1', titre: 'Le second témoin de 1864 serait un frère d’Yves', qui: 'yves', etat: 'En cours', confiance: 'Faible', suite: 'Naissances 1830-1845 de Plouénec' },
  { id: 'p2', titre: 'Jean serait mort à Port-Lanvern et non à Plouénec', qui: 'jean', etat: 'En cours', confiance: 'Moyenne', suite: 'Courrier à la mairie' },
  { id: 'p3', titre: 'Jeanne aurait travaillé à la conserverie Le Bris', qui: 'jeanne', etat: 'À ouvrir', confiance: 'Moyenne', suite: 'Listes de paie, archives d’entreprise' },
  { id: 'p4', titre: 'Joseph figure au monument aux morts de Plouénec', qui: 'joseph', etat: 'Confirmée', confiance: 'Forte', suite: 'Photo du monument jointe' },
];
export const membres = [
  { id: 1, nom: 'Vous', email: 'admin@exemple.fr', role: 'Administrateur', etat: 'Actif', depuis: '2 mars 2026', contenu: '13 personnes · 18 pièces' },
  { id: 2, nom: 'Lucie K.', email: 'lucie@exemple.fr', role: 'Membre', etat: 'Actif', depuis: '14 juin 2026', contenu: '42 personnes · 7 pièces' },
  { id: 3, nom: 'Marc T.', email: 'marc@exemple.fr', role: 'Membre', etat: 'Suspendu', depuis: '3 juillet 2026', contenu: 'Aucun arbre' },
  { id: 4, nom: 'Nadia G.', email: 'nadia@exemple.fr', role: 'Membre', etat: 'En attente', depuis: '28 décembre 2026', contenu: 'Aucun arbre' },
  { id: 5, nom: 'Paul M.', email: 'paul@exemple.fr', role: 'Membre', etat: 'En attente', depuis: '29 décembre 2026', contenu: 'Aucun arbre' },
];
export const sauvegardes = [
  { id: 'b1', date: '29 décembre 2026, 18:02', motif: 'Manuelle', personnes: 13 },
  { id: 'b2', date: '21 décembre 2026, 09:40', motif: 'Avant import', personnes: 12 },
  { id: 'b3', date: '2 décembre 2026, 22:15', motif: 'Avant assistant', personnes: 12 },
];
export const journal = [
  { id: 'j1', date: '28 décembre, 00:30', resume: 'Ajout de la naissance de Louis Kerlann (3 E 12/9, vue 33)', annulee: false },
  { id: 'j2', date: '22 décembre, 21:12', resume: 'Profession de Jeanne Guéguen complétée', annulee: false },
];

/** Le GEDCOM de la famille inventée, pour les moteurs d'arbre existants. */
export function gedcom() {
  const ref = id => `@${id.toUpperCase()}@`;
  const ev = (tag, an, lieu) => (an ? [`1 ${tag}`, `2 DATE ${an}`, ...(lieu ? [`2 PLAC ${lieu}`] : [])] : []);
  const fam = i => `@F${i}@`;
  const lignes = ['0 HEAD', '1 GEDC', '2 VERS 5.5.1', '1 CHAR UTF-8'];
  for (const p of personnes) {
    const enfantDe = unions.findIndex(([a, b]) => a === p.pere && b === p.mere);
    lignes.push(`0 ${ref(p.id)} INDI`, `1 NAME ${p.prenom} /${p.nom}/`, `1 SEX ${p.sexe}`, ...ev('BIRT', p.n, p.nl), ...ev('DEAT', p.d, p.dl), `1 OCCU ${p.metier}`);
    if (enfantDe >= 0) lignes.push(`1 FAMC ${fam(enfantDe)}`);
    unions.forEach((u, i) => { if (u.slice(0, 2).includes(p.id)) lignes.push(`1 FAMS ${fam(i)}`); });
  }
  unions.forEach(([h, f, an, lieu], i) => {
    lignes.push(`0 ${fam(i)} FAM`, `1 HUSB ${ref(h)}`, `1 WIFE ${ref(f)}`, ...ev('MARR', an, lieu));
    personnes.filter(p => p.pere === h && p.mere === f).forEach(p => lignes.push(`1 CHIL ${ref(p.id)}`));
  });
  return [...lignes, '0 TRLR', ''].join('\n');
}
