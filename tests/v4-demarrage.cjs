/** Démarrage réel sur réseau à latence simulée. Données exclusivement fictives. */
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { lancer, contexte, nom } = require('./navigateur.cjs');

const racine = path.resolve(__dirname, '..');
const gedcom = '0 HEAD\n1 GEDC\n2 VERS 5.5.1\n0 @I1@ INDI\n1 NAME Marie /EXEMPLE/\n1 SEX F\n0 TRLR\n';
const api = {
  'me.php': { id: 1, email: 'exemple@example.invalid', admin: true },
  'tree.php': { user: 1, gedcom, version: 1, filename: 'test.ged', marque: {}, centre: '@I1@' },
  'vues.php': { vues: {} },
  'media.php': { chemins: [] },
  'notes.php': { notes: [] },
  'classement.php': { classement: {} },
  'suivi.php': { suivi: [] },
  'entourage.php': { entourage: [] }
};
const modules = new Set(['ui.js', 'icones.js', 'espaces.js', 'coque.js', 'recherche-globale.js', 'historique.js', 'cadres.js', 'vignettes.js', 'choix.js', 'nav.js', 'liens.js', 'galerie.js', 'accueil.js', 'listes.js', 'entourage.js', 'suivi.js', 'media-util.js', 'media-classement.js', 'media.js', 'person.js', 'app.js']);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
let actifs = 0, pic = 0, requetes = 0;
const vus = new Set();
const serveur = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const nomFichier = path.basename(url.pathname);
  if (url.pathname.startsWith('/api/')) {
    if (req.method !== 'GET') { res.writeHead(403); res.end(); return; }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(api[nomFichier] ?? {}));
    return;
  }
  const fichier = path.resolve(racine, '.' + (url.pathname === '/' ? '/index.html' : url.pathname));
  if (!fichier.startsWith(racine + '/') || !fs.existsSync(fichier) || !fs.statSync(fichier).isFile()) {
    res.writeHead(404); res.end(); return;
  }
  const repondre = () => {
    res.writeHead(200, { 'Content-Type': types[path.extname(fichier)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(fs.readFileSync(fichier));
  };
  if (url.pathname.startsWith('/v4/') && modules.has(nomFichier)) {
    vus.add(nomFichier); requetes++; actifs++; pic = Math.max(pic, actifs);
    setTimeout(() => { actifs--; repondre(); }, 150);
  } else repondre();
});
(async () => {
  await new Promise(resolve => serveur.listen(0, '127.0.0.1', resolve));
  const navigateur = await lancer();
  try {
    const base = 'http://127.0.0.1:' + serveur.address().port;
    for (const largeur of [390, 1280]) {
      actifs = pic = requetes = 0; vus.clear();
      const ctx = await contexte(navigateur, largeur);
      try {
        const page = await ctx.newPage();
        const erreurs = [];
        page.on('pageerror', e => erreurs.push(e.message));
        const debut = Date.now();
        await page.goto(base + '/#p=home');
        await page.locator('.jg-shell').waitFor();
        const duree = Date.now() - debut;
        assert.equal(vus.size, modules.size, 'Tous les modules sont téléchargés');
        assert.equal(requetes, modules.size, 'Aucun module téléchargé deux fois');
        assert.deepEqual(erreurs, [], 'L’ordre d’exécution reste compatible');
        assert(pic > 1, 'Les téléchargements doivent se chevaucher');
        console.log(`Démarrage ${nom}, ${largeur}px : ${duree} ms ; ${requetes} scripts ; pic ${pic} simultanés`);
      } finally { await ctx.close(); }
    }
  } finally { await navigateur.close(); serveur.close(); }
})().catch(err => { console.error(err); serveur.close(); process.exitCode = 1; });
