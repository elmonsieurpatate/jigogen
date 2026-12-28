// Tri et filtres de la v2, et ce que l'annuaire sait d'une personne.
const assert = require('assert');
(async () => {
  const { filtrer, trier } = await import('../js/filtres.js');
  const { annuaire } = await import('../js/annuaire.js');
  const { modele } = await import('../js/modele.js');
  const arbre = modele(['0 @I1@ INDI', '1 NAME Élise /Martin/', '1 SEX F', '1 BIRT', '2 DATE 3 MAY 1900', '2 PLAC Brest, France', '1 DEAT', '2 DATE 1 JAN 1980', '1 FAMS @F1@',
    '0 @I2@ INDI', '1 NAME Paul /Martin/', '1 SEX M', '1 BIRT', '2 DATE 1930', '1 OCCU Potier', '1 SOUR x', '2 QUAY 3', '1 FAMC @F1@',
    '0 @I3@ INDI', '1 NAME Zoé /Abel/', '1 SEX F', '0 @F1@ FAM', '1 WIFE @I1@', '1 CHIL @I2@'].join('\n'));
  const gens = annuaire(arbre, '@I2@', new Date(2026, 0, 1));
  const [elise, paul, zoe] = gens;
  assert.deepStrictEqual([elise.age, paul.age, zoe.age], [79, 96, null]);
  assert.deepStrictEqual([elise.generation, paul.generation, elise.enfants, paul.parents, paul.surete, elise.surete], [1, 0, 1, 1, 3, -1]);
  const noms = l => l.map(g => g.prenom);
  assert.deepStrictEqual(noms(trier(gens, [{ champ: 'naissance', desc: true }])), ['Paul', 'Élise', 'Zoé'], 'sans date : à la fin, même à l’envers');
  assert.deepStrictEqual(noms(trier(gens, [{ champ: 'nom' }, { champ: 'prenom' }])), ['Zoé', 'Élise', 'Paul']);
  const f = (champ, op, v, v2) => ({ champ, op, v, v2 });
  assert.deepStrictEqual(noms(filtrer(gens, [f('prenom', 'contient', 'elise')])), ['Élise'], 'sans accents');
  assert.deepStrictEqual(noms(filtrer(gens, [f('naissance', 'entre', '1899', '1901')])), ['Élise']);
  assert.deepStrictEqual(noms(filtrer(gens, [f('vie', 'est', '1')])), ['Paul', 'Zoé']);
  assert.deepStrictEqual(noms(filtrer(gens, [f('metier', 'vide'), f('sexe', 'est', 'F')])), ['Élise', 'Zoé']);
  assert.deepStrictEqual(noms(filtrer(gens, [f('metier', 'rempli'), f('lieuNaissance', 'contient', 'brest')], true)), ['Élise', 'Paul']);
  assert.strictEqual(filtrer(gens, [f('age', 'min', '')]).length, 3, 'condition incomplète : ignorée');
  console.log('  tri, filtres et annuaire de la v2 — OK');
})().catch(e => { console.error(e); process.exit(1); });
