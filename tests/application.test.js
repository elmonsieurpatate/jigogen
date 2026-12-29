// Le moteur /rien de perdu à la relecture, et les bons liens de famille.
const assert = require('assert');
(async () => {
  const { verifier, lire, ecrire, valeur, enfant } = await import('../js/gedcom.js');
  const { modele, proches, dateEnClair } = await import('../js/modele.js');
  const ged = ['0 HEAD', '0 @I1@ INDI', '1 NAME Alice /Exemple/', '1 _PERSO  espaces gardés  ', '1 BIRT', '2 DATE 1 JAN 1900',
    '1 NOTE début', '2 CONC  suite', '2 CONT ligne', 'ligne cassée', '1 FAMS @F1@', '0 @I2@ INDI', '1 NAME Bob /Exemple/', '1 FAMC @F1@',
    '0 @F1@ FAM', '1 WIFE @I1@', '1 CHIL @I2@', '0 TRLR'].join('\r\n');
  assert.deepStrictEqual(verifier('\uFEFF' + ged + '\r\n'), { lignes: 18, differences: 0 });
  assert.strictEqual(ecrire(lire(ged)), ged.replace(/\r\n/g, '\n'));
  assert.strictEqual(valeur(enfant(lire(ged).fils[1], 'NOTE')), 'début suite\nligne');
  const m = modele(ged);
  assert.deepStrictEqual(proches(m, m.personnes.get('@I1@'))[3][1].map(p => p.id), ['@I2@']);
  assert.deepStrictEqual(proches(m, m.personnes.get('@I2@'))[0][1].map(p => p.id), ['@I1@']);
  assert.strictEqual(dateEnClair('ABT 1 JAN 1900'), 'vers 1er janvier 1900');
  const { rang, enVie, chronologie } = await import('../js/modele.js');
  assert.deepStrictEqual([rang('1 JAN 1900'), rang('ABT 1900'), rang('MAR 1900'), rang('')], [19000101, 19000000, 19000300, 0]);
  assert.strictEqual(enVie({ naissance: { date: '1990' } }, 2026), true);
  assert.strictEqual(enVie({ naissance: { date: '1800' } }, 2026), false);
  const vies = modele(['0 @I1@ INDI', '1 NAME A /X/', '1 BIRT', '2 DATE 1900', '1 DEAT', '2 DATE 1970', '1 FAMS @F1@',
    '0 @I2@ INDI', '1 NAME B /X/', '1 DEAT', '2 DATE 1990', '1 FAMS @F1@',
    '0 @I3@ INDI', '1 NAME C /X/', '1 BIRT', '2 DATE 1930', '1 FAMC @F1@',
    '0 @F1@ FAM', '1 HUSB @I1@', '1 WIFE @I2@', '1 CHIL @I3@', '1 MARR', '2 DATE 1925'].join('\n'));
  assert.deepStrictEqual(chronologie(vies, vies.personnes.get('@I1@')).map(e => [e.titre, e.age]),
    [['Naissance', null], ['Mariage avec B X', 25], ['Naissance de C X', 30], ['Décès', 70]], 'pas le décès survenu après la sienne');
  const { dateGedcom, dateSaisie, modification, ajout } = await import('../js/saisie.js');
  assert.deepStrictEqual(['31/07/1980', '07/1980', '1980', 'vers 1900', 'avant 2/1901', 'ABT 1900'].map(dateGedcom), ['31 JUL 1980', 'JUL 1980', '1980', 'ABT 1900', 'BEF FEB 1901', 'ABT 1900']);
  for (const d of ['31 JUL 1980', 'JUL 1980', '1980', 'ABT 1900', 'BET 1900 AND 1910']) assert.strictEqual(dateGedcom(dateSaisie(d)), d);
  const a = vies.personnes.get('@I1@');
  assert.deepStrictEqual(modification(a, { prenom: 'A', nom: 'Y' }, ''), [{ op: 'personne.modifier', id: '@I1@', champs: { nom: 'Y' }, ancien: { nom: 'X' } }]);
  const { filiation, modifierUnion, champsUnion, sources } = await import('../js/saisie.js');
  assert.deepStrictEqual(filiation('n', { pere: '@I1@', mere: '*' }), [{ op: 'personne.creer', ref: 'mere', champs: { prenom: 'Inconnu', sexe: 'F' } }, { op: 'parents.definir', id: 'n', pere: '@I1@', mere: 'mere' }]);
  const f1 = vies.familles.get('@F1@');
  assert.deepStrictEqual(modifierUnion('@F1@', f1, champsUnion(f1)), [], 'rien de changé, rien d’envoyé');
  assert.deepStrictEqual(modifierUnion('@F1@', f1, { ...champsUnion(f1), 'mariage.date': '' })[0].champs, { 'mariage.date': '' });
  assert.deepStrictEqual([sources('@I1@', '', null, ''), sources('@I1@', '2', 2, ''), sources('@I1@', '2', null, '')[0].op, sources('@I1@', '', null, 'Livret')[0].op], [[], [], 'fiabilite.definir', 'source.noter']);
  assert.deepStrictEqual(ajout(vies, { prenom: 'E', sexe: 'F' }, '', a, 'parent')[1], { op: 'famille.creer', femme: 'n', enfants: ['@I1@'] });
  const { disposition } = await import('../js/arbre/disposition.js');
  const { COL, RANG } = await import('../js/arbre/mesures.js');
  const dessin = disposition(vies, '@I3@');
  const [pere, mere, petit] = ['@I1@', '@I2@', '@I3@'].map(id => dessin.noeuds.get(id));
  assert.strictEqual(dessin.noeuds.size, vies.personnes.size, 'tout le monde est dessiné');
  assert.deepStrictEqual([pere.y, petit.y - pere.y], [mere.y, RANG]);
  assert.ok(Math.abs(mere.x - pere.x - COL) < 1, 'le couple côte à côte');
  assert.ok(Math.abs((pere.x + mere.x) / 2 - petit.x) < 1, 'enfant centré sous ses parents');
  const { epurer } = await import('../js/arbre/epure.js');
  const { famille: familleDe, plusReliee } = await import('../js/arbre/famille.js');
  const { arbre3 } = await import('../js/arbre/arbre3.js');
  const remarie = modele(['0 @H@ INDI', '1 FAMS @A@', '1 FAMS @B@', '0 @F@ INDI', '1 FAMS @A@', '0 @G@ INDI', '1 FAMS @B@',
    '0 @X@ INDI', '1 FAMC @A@', '0 @Y@ INDI', '1 FAMC @B@', '0 @A@ FAM', '1 HUSB @H@', '1 WIFE @F@', '1 CHIL @X@',
    '0 @B@ FAM', '1 HUSB @H@', '1 WIFE @G@', '1 CHIL @Y@'].join('\n'));
  const trois = arbre3(remarie, familleDe(remarie, plusReliee(remarie)));
  assert.deepStrictEqual([trois.noeuds.size, trois.losanges.length, trois.defauts], [5, 2, 0], '« Arbre 3 » : une fiche par personne, rien sur les fiches');
  // trois générations de chaque côté : aucune fiche d'une branche au-delà de la frontière
  const fiche = (id, chez, couple) => [`0 @${id}@ INDI`, ...(chez ? [`1 FAMC @${chez}@`] : []), ...(couple ? [`1 FAMS @${couple}@`] : [])];
  const union = (id, h, w, c) => [`0 @${id}@ FAM`, `1 HUSB @${h}@`, `1 WIFE @${w}@`, ...c.map(e => `1 CHIL @${e}@`)];
  const deux = modele([...fiche('S', 'N'), ...fiche('P', 'NP', 'N'), ...fiche('M', 'NM', 'N'), ...fiche('PP', null, 'NP'), ...fiche('PM', null, 'NP'),
    ...fiche('MP', null, 'NM'), ...fiche('MM', null, 'NM'), ...fiche('OP', 'NP'), ...fiche('OM', 'NM'),
    ...union('N', 'P', 'M', ['S']), ...union('NP', 'PP', 'PM', ['P', 'OP']), ...union('NM', 'MP', 'MM', ['M', 'OM'])].join('\n'));
  const zones = arbre3(deux, familleDe(deux, '@S@'));
  const xs = liste => liste.map(id => zones.noeuds.get(`@${id}@`).x);
  assert.ok(Math.max(...xs(['PP', 'PM', 'OP'])) < Math.min(...xs(['S', 'P', 'M'])) && Math.max(...xs(['S', 'P', 'M'])) < Math.min(...xs(['MP', 'MM', 'OM'])), '« Arbre 3 » : paternels, centre, maternels sans mélange');
  const { proches: fils } = await import('../js/arbre/liaisons.js');
  const de = fils('@H@', trois.bouts), enfantX = fils('@X@', trois.bouts);
  assert.deepStrictEqual([...de.unions].sort(), ['@A@', '@B@'], 'remarié : les deux unions');
  assert.deepStrictEqual([[...enfantX.unions], enfantX.filiation('@A@', '@X@'), enfantX.filiation('@B@', '@Y@')], [['@A@'], true, false], 'vers ses parents, sans les demi-frères');
  const lignee = { couples: [['gp', 'A'], ['gm', 'A'], ['p', 'B'], ['m', 'B'], ['moi', 'C']], filiations: [['A', 'p'], ['A', 'oncle'], ['B', 'moi'], ['C', 'fils']] };
  const haut = fils('moi', lignee, 'ascendance');
  assert.deepStrictEqual([[...haut.unions].sort(), haut.filiation('A', 'p'), haut.filiation('A', 'oncle'), haut.filiation('C', 'fils')], [['A', 'B'], true, false, false], 'jusqu’en haut : les ancêtres seuls');
  const { vueProposee, vuesReglees } = await import('../js/vues.js');
  assert.deepStrictEqual(vuesReglees().slice(0, 3).map(v => [v.id, v.nom]), [['epure', 'Arbre 1'], ['arbre', 'Arbre 2'], ['arbre3', 'Arbre 3']]);
  assert.deepStrictEqual([vueProposee(null, {}), vueProposee('force', { force: { actif: false } }), vueProposee('arbre', { arbre: { actif: false } })], ['arbre', 'arbre', 'epure']);
  const { adresse, rendre } = await import('../js/ui/texte-riche.js');
  assert.deepStrictEqual(['www.exemple.fr/a', 'https://x.fr', 'bonjour', 'javascript:alert(1)'].map(adresse), ['https://www.exemple.fr/a', 'https://x.fr', '', '']);
  assert.strictEqual(rendre('## Acte\n**Né** *ici* à *1676 <b>\n- un'), '<h3>Acte</h3><p><b>Né</b> <i>ici</i> à *1676 &#60;b&#62;</p><ul><li>un</li></ul>', 'la note : mise en forme, « * né » intact, aucun HTML injecté');
  assert.ok(!rendre('[x](javascript:alert(1))').includes('href'), 'seuls les vrais liens');
  const { compterCroisements } = await import('../js/arbre/croisements.js');
  const p = (x, y) => ({ x, y });
  assert.strictEqual(compterCroisements([[p(0, 0), p(10, 10)], [p(10, 0), p(0, 10)], [p(20, 0), p(20, 10)]]), 1);
  const epure = epurer(vies, familleDe(vies, plusReliee(vies)));
  assert.strictEqual(epure.noeuds.size, vies.personnes.size, '« Arbre 2 » dessine tout le monde');
  assert.ok(Math.abs(epure.noeuds.get('@I1@').x - epure.noeuds.get('@I2@').x) === COL, 'le couple y reste côte à côte');
  assert.ok(dessin.filiations.length && dessin.losanges.length && !JSON.stringify([dessin.filiations, dessin.couples]).includes('NaN'));
  const temps = epurer(vies, familleDe(vies, plusReliee(vies)), [], { temps: true });
  assert.ok(temps.noeuds.get('@I3@').y > temps.noeuds.get('@I1@').y && temps.temps.estimes.includes('@I2@'), 'hauteur selon l’année, estimée au besoin');
  assert.deepStrictEqual([...temps.noeuds].map(([id, p]) => [id, p.x]), [...epure.noeuds].map(([id, p]) => [id, p.x]), '« Temps » garde les places de « Arbre 1 »');
  // deux branches : celle du père à gauche, celle de la mère à droite, sans croisement
  const lignees = modele([...['A M', 'B F', 'C M', 'D F', 'P M', 'M F', 'Moi M'].flatMap((n, i) => [`0 @I${i}@ INDI`, `1 NAME ${n.split(' ')[0]} /X/`, `1 SEX ${n.split(' ')[1]}`,
    ...(i === 4 ? ['1 FAMC @F1@', '1 FAMS @F3@'] : i === 5 ? ['1 FAMC @F2@', '1 FAMS @F3@'] : i === 6 ? ['1 FAMC @F3@'] : [`1 FAMS @F${i < 2 ? 1 : 2}@`])]),
    '0 @F1@ FAM', '1 HUSB @I0@', '1 WIFE @I1@', '1 CHIL @I4@', '0 @F2@ FAM', '1 HUSB @I2@', '1 WIFE @I3@', '1 CHIL @I5@',
    '0 @F3@ FAM', '1 HUSB @I4@', '1 WIFE @I5@', '1 CHIL @I6@'].join('\n'));
  const places = disposition(lignees, '@I6@', 'arbre').noeuds, gauche = id => places.get(`@I${id}@`).x;
  assert.ok(Math.max(gauche(0), gauche(1)) < Math.min(gauche(2), gauche(3)) && gauche(4) < gauche(5), 'paternel à gauche, maternel à droite');
  // parenté : deux cousins germains, par les deux grands-parents
  const { parente, parCouples, degre } = await import('../js/arbre/parente.js');
  const cousins = modele(['0 @G1@ INDI', '1 FAMS @F1@', '0 @G2@ INDI', '1 FAMS @F1@', '0 @P1@ INDI', '1 FAMC @F1@', '1 FAMS @F2@',
    '0 @P2@ INDI', '1 FAMC @F1@', '1 FAMS @F3@', '0 @A@ INDI', '1 FAMC @F2@', '0 @B@ INDI', '1 FAMC @F3@',
    '0 @F1@ FAM', '1 HUSB @G1@', '1 WIFE @G2@', '1 CHIL @P1@', '1 CHIL @P2@', '0 @F2@ FAM', '1 HUSB @P1@', '1 CHIL @A@',
    '0 @F3@ FAM', '1 HUSB @P2@', '1 CHIL @B@'].join('\n'));
  const lien = parente(cousins, '@A@', '@B@');
  assert.deepStrictEqual(parCouples(cousins, lien.ancetres).map(g => [g.ids, degre(g.na, g.nb, g.ids.length === 1)]),
    [[['@G1@', '@G2@'], 'Cousins germains · 4ᵉ degré civil']]);
  assert.deepStrictEqual(parente(cousins, '@A@', '@P1@').ancetres.map(a => a.id), ['@P1@'], 'ascendance directe : pas les grands-parents en plus');
  const { relief } = await import('../js/arbre/relief.js');
  assert.ok(relief(cousins).noeuds.every(n => Number.isFinite(n.fy)), 'sans aucune date, la 3D garde des hauteurs');
  const { fusionner } = await import('../js/fusion.js');
  const mienne = '0 HEAD\n0 @I1@ INDI\n1 NAME Anne /Essai/\n1 SEX F\n1 BIRT\n2 DATE 1980\n1 _PERSO gardé\n0 TRLR';
  const sienne = '0 HEAD\n0 @I1@ INDI\n1 NAME Anne /Essai/\n1 SEX F\n1 BIRT\n2 DATE 1980\n2 PLAC Ville\n1 FAMC @F1@\n0 @I2@ INDI\n1 NAME Mère /Essai/\n1 SEX F\n1 OBJE @M1@\n1 FAMS @F1@\n0 @F1@ FAM\n1 WIFE @I2@\n1 CHIL @I1@\n0 TRLR';
  const f = fusionner(mienne, sienne, '@I1@', '@I1@');
  assert.deepStrictEqual([f.ajoutes, f.communs, f.completes, f.conflits], [['Mère Essai'], ['Anne Essai'], ['Anne Essai'], []]);
  assert.ok(f.texte.includes('2 PLAC Ville') && f.texte.includes('1 _PERSO gardé') && f.texte.includes('1 FAMC @RF1@') && !f.texte.includes('OBJE'));
  assert.ok(f.texte.endsWith('0 TRLR'));
  const relu = modele(f.texte);
  assert.deepStrictEqual(relu.familles.get('@RF1@').enfants, ['@I1@']);
  assert.strictEqual(fusionner(f.texte, sienne, '@I1@', '@I1@').ajoutes.length, 0, 'deux fois de suite : rien de plus');

  const { contexte, chercher, rattachement } = await import('../js/biblio.js');
  const { cataloguer } = await import('../js/documents.js');
  const famille = '0 HEAD\n0 @P@ INDI\n1 NAME Paul /Essai/\n1 FAMS @F@\n0 @M@ INDI\n1 NAME Marie /Essai/\n1 FAMS @F@\n0 @E@ INDI\n1 NAME Louis /Essai/\n1 NAME Lewis /Esay/\n1 BIRT\n2 DATE 1721\n2 PLAC Ville\n2 SOUR @S2@\n1 FAMC @F@\n0 @H@ INDI\n1 NAME Louis /Essai/\n0 @F@ FAM\n1 HUSB @P@\n1 WIFE @M@\n1 CHIL @E@\n1 MARR\n2 SOUR @S1@\n0 @S1@ SOUR\n1 TITL Acte de mariage, 1719\n0 @S2@ SOUR\n1 TITL Acte de naissance, 1721\n0 TRLR';
  const ctx = contexte(modele(famille), '@E@'), docs = cataloguer(famille);
  const vierge = { q: '', type: '', contenu: '', personne: '@E@', nom: '', branche: '', commune: '', de: '', a: '', niveau: '' };
  const seul = chercher(docs, ctx, vierge, {});
  assert.deepStrictEqual(seul.liste.map(d => d.titre), ['Acte de naissance, 1721'], 'le mariage des parents n’est pas à lui');
  assert.strictEqual(rattachement(seul.liste[0], ctx, '@E@', seul.proches), 'Louis Essai · acte personnel');
  const large = chercher(docs, ctx, vierge, { parents: true });
  assert.strictEqual(large.liste.length, 2);
  assert.strictEqual(rattachement(large.liste.find(d => d.type === 'mariage'), ctx, '@E@', large.proches), 'Paul Essai et Marie Essai · mariage de ses parents');
  assert.strictEqual(chercher(docs, ctx, { ...vierge, q: 'esay' }, {}).liste.length, 1, 'autre graphie du nom');
  assert.strictEqual(chercher(docs, ctx, { ...vierge, de: '1700', a: '1720' }, { parents: true }).liste.length, 1, 'avant 1800');
  const { chercherPersonnes } = await import('../js/recherche.js');
  assert.deepStrictEqual(chercherPersonnes(ctx.proposes, 'louis').map(p => p.detail), ['1721 – ? · Ville', ''], 'les homonymes se distinguent');

  const { paginer } = await import('../js/pages.js');
  const cent = Array.from({ length: 100 }, (_, i) => i);
  assert.deepStrictEqual([paginer(cent, 1).pages, paginer(cent, 5).tranche, paginer(cent, 99).page, paginer([], 3).page], [5, [96, 97, 98, 99], 5, 1]);

  const { lieuxDe } = await import('../js/lieux.js');
  assert.deepStrictEqual(lieuxDe(relu).map(l => [l.lieu, l.naissances]), [['Ville', 1]]);

  const { destinations } = await import('../js/notes.js');
  const rangement = [{ id: 1, dossier: 1, parent_id: null }, { id: 2, dossier: 1, parent_id: 1 }, { id: 3, dossier: 1, parent_id: null }];
  assert.deepStrictEqual(destinations(rangement, 1).map(n => n.id), [3], 'un dossier ne se range pas en lui-même');
  const { dateDe, devoiler, elements, rangement: lireRangement } = await import('../js/biblio/elements.js');
  const range = lireRangement('0 @S1@ SOUR\n1 TITL Acte\n1 OBJE @O1@\n0 @O1@ OBJE\n1 FILE media/a.jpg\n1 _BIBLIO Scaër/1866\n0 @CL1@ _CLASSEMENT\n1 _DOSSIER Vide\n0 TRLR');
  const fait = elements([{ cle: '@S1@', titre: 'Acte n. 7', type: 'naissance', vues: ['media/a.jpg'], liens: [] },
    { cle: '@S2@', titre: 'Acte n. 7', type: 'deces', vues: [], liens: [] }, { cle: '@S3@', titre: 'Acte n. 7', type: 'deces', vues: [], liens: [] }], range);
  assert.deepStrictEqual(fait.elements.filter(x => x.type === 'folder').map(x => x.id), ['/Décès', '/Scaër', '/Scaër/1866', '/Vide'], 'dossiers choisis, par type, ou vides');
  assert.deepStrictEqual([...fait.documents.keys()].map(devoiler), ['/Scaër/1866/Acte n. 7', '/Décès/Acte n. 7', '/Décès/Acte n. 7 (2)']);
  assert.ok([...fait.documents.keys()].every(k => !k.includes('.')), 'pas d’extension inventée par un point du titre');
  assert.deepStrictEqual([dateDe('Né le 1er août 1866')?.getDate(), dateDe('Recensement 1872')], [1, undefined]);
  console.log('  relecture sans perte et famille — OK');
})().catch(e => { console.error(e); process.exit(1); });
