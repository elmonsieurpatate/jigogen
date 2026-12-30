/** Les trois applications dans des cadres, au même écran, au même format. */
const PROTOS = [
  ['revue', 'A · Revue', 'On lit la famille : index daté, biographie annotée de ses preuves, journal.', ['fonds', 'personne/jean', 'journal']],
  ['etabli', 'B · Établi', 'On travaille : tableaux, inspecteur, preuves manquantes visibles, Ctrl K.', ['actes', 'personne/jean', 'notes']],
  ['poche', 'C · Poche', 'On circule : de carte en carte, photothèque d’actes ; colonnes sur ordinateur.', ['actes', 'famille/p.jean', 'notes']],
];
const TAILLES = { tel: [390, 760], bureau: [1360, 820] };
const vu = { ecran: 0, format: 'tel', theme: document.documentElement.dataset.theme };
const main = document.querySelector('main');
const adresse = ([dossier, , , ecrans]) => `${dossier}/?theme=${vu.theme}#${ecrans[vu.ecran]}`;

function montrer() {
  main.className = vu.format;
  main.innerHTML = PROTOS.map(p => `<figure><figcaption><h2>${p[1]}</h2><p>${p[2]}</p><a href="${adresse(p)}" target="_blank">Ouvrir en plein écran</a></figcaption><div class="cadre"><iframe src="${adresse(p)}" title="${p[1]}" width="${TAILLES[vu.format][0]}" height="${TAILLES[vu.format][1]}"></iframe></div></figure>`).join('');
  ajuster();
}
function ajuster() {
  for (const c of main.querySelectorAll('.cadre')) {
    const [l, h] = TAILLES[vu.format], k = Math.min(1, c.parentElement.clientWidth / l);
    c.firstElementChild.style.scale = k;
    Object.assign(c.style, { width: `${l * k}px`, height: `${h * k}px` });
  }
}
document.querySelector('header').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const { ecran, format, themeChoix } = b.dataset;
  if (ecran) vu.ecran = Number(ecran);
  else if (format) vu.format = format;
  else { vu.theme = themeChoix; document.documentElement.dataset.theme = themeChoix; }
  b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  montrer();
});
document.querySelector(`[data-theme-choix="${vu.theme}"]`).parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.themeChoix === vu.theme)));
addEventListener('resize', ajuster);
montrer();
