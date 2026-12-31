const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname,'..');
(async()=>{
  const {dateGedcom}=await import('data:text/javascript;base64,'+fs.readFileSync(path.join(root,'v4/date.js')).toString('base64'));
  for(const d of ['2026-02-31','31/02/2026','2026-13-15','2026-00-15','0 janvier 1866','29/02/2025','BET 1900 AND 1800'])assert.throws(()=>dateGedcom(d),Error,d);
  for(const [d,attendu] of [['1840-02-29','29 FEB 1840'],['6 janvier 1838','6 JAN 1838'],['vers 1700','ABT 1700'],['1900-02','FEB 1900'],['BET JAN 1800 AND 1800','BET JAN 1800 AND 1800'],['FROM 1900','FROM 1900']])assert.equal(dateGedcom(d),attendu);
  console.log('  V4 : 13 cas dates OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
