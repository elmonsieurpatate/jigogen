#!/usr/bin/env node
'use strict';
/** Les dossiers des médias d'une fiche : vides, emboîtés, renommés, dissous. */
const assert = require('assert');
const path = require('path');

(async () => {
  const m = await import(path.join(__dirname, '..', 'js', 'medias.js'));
  const p = { id: '@I1@', dossiers: ['Vide'], pieces: [{ id: '@O1@', dossier: 'Actes/1919' }, { id: '@O2@', dossier: '' }] };
  assert.deepStrictEqual(m.dossiersDe(p), ['Actes', 'Actes/1919', 'Vide']);
  assert.deepStrictEqual([m.contenu(p, '').dossiers, m.contenu(p, '').pieces.map(x => x.id), m.contenu(p, 'Actes').dossiers], [['Actes', 'Vide'], ['@O2@'], ['Actes/1919']]);
  assert.deepStrictEqual(m.changerDossier(p, 'Actes', 'Vide/Actes'), { op: 'dossiers.definir', personne: '@I1@', dossiers: ['Vide/Actes', 'Vide/Actes/1919', 'Vide'], places: { '@O1@': 'Vide/Actes/1919' } });
  assert.deepStrictEqual(m.changerDossier(p, 'Actes', '').places, { '@O1@': '' });
  assert.deepStrictEqual(m.ranger(p, '@O1@', '').dossiers, ['Actes', 'Actes/1919', 'Vide'], 'le dossier quitté reste');
  assert.deepStrictEqual(['memo:1', 'media/a.JPG', 'media/a.pdf', 'https://x.test/page'].map(fichier => m.genreDe({ fichier })), ['Mémo', 'Image', 'PDF', 'Lien']);
  console.log('  dossiers des médias — OK');
})().catch(e => { console.error(e); process.exit(1); });
