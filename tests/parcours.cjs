// Le serveur et le compte sont créés par droits.php dans la base jetable.
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { chromium } = require('playwright-core');

async function parcours(port) {
  assert.match(port, /^\d+$/);
  const executablePath = process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined);
  const navigateur = await chromium.launch({ executablePath });
  try {
    const page = await navigateur.newPage();
    page.setDefaultTimeout(15000);
    const erreurs = [];
    page.on('pageerror', e => { console.error(e); erreurs.push(e.message); });
    const base = `http://127.0.0.1:${port}/`;
    await page.goto(base + '#arbre');
    const login = page.locator('[data-form="login"]');
    await login.locator('[name=email]').fill('admin@exemple.fr');
    await login.locator('[name=password]').fill('motdepasse123');
    await login.locator('button').click();
    const noeud = page.locator('.arbre-plan [data-noeud="@I1@"]');
    await noeud.waitFor();
    assert.match(await noeud.textContent(), /Zoé/);
    await page.locator('#theme').click();
    const menu = page.locator('dialog.menu');
    await menu.waitFor();
    const cadre = await menu.boundingBox();
    assert.ok(cadre.x >= 8 && cadre.y >= 8);
    await page.keyboard.press('Escape');

    await page.locator('#ajouter').click();
    const fiche = page.locator('#tiroir');
    await fiche.locator('[name=prenom]').fill('Léa');
    await fiche.locator('[name=nom]').fill('Martin');
    await fiche.locator('[type=submit]').click();
    await fiche.locator('h1').filter({ hasText: 'Léa' }).waitFor();
    await fiche.locator('[data-modifier]').click();
    await fiche.locator('[name=prenom]').fill('Léonie');
    await fiche.locator('[type=submit]').click();
    const titre = fiche.locator('h1').filter({ hasText: 'Léonie' });
    await titre.waitFor();
    await page.reload();
    await titre.waitFor();
    assert.match(await titre.innerText(), /Martin/i);
    const arbre = await (await page.request.get(base + 'api/tree.php')).json();
    assert.match(arbre.gedcom, /Léonie \/Martin\//i);
    assert.doesNotMatch(arbre.gedcom, /Léa/);
    assert.equal(arbre.gedcom.match(/ INDI/g).length, 2);
    await page.goto(base + 'dot.html');
    await page.locator('#connexion button').waitFor();
    assert.deepEqual(erreurs, []);
    console.log('Chromium — arbre, création, modification, relecture et assistant OK');
  } finally {
    await navigateur.close();
  }
}
parcours(process.argv[2]).catch(e => { console.error(e); process.exitCode = 1; });
