/**
 * Les liens du dessin et leur mise en valeur. `bouts` dit à qui est chaque
 * trait : couples [personne, union], filiations [union, enfant].
 */
export function svgLiens({ couples, filiations, losanges, bouts }) {
  return `${filiations.map((t, i) => `<path class="filiation" data-u="${bouts.filiations[i][0]}" data-e="${bouts.filiations[i][1]}" d="${t}"/>`).join('')}${
    couples.map((t, i) => `<path class="mariage" data-p="${bouts.couples[i][0]}" data-u="${bouts.couples[i][1]}" d="${t}"/>`).join('')}${
    losanges.map(l => `<path class="losange${l.divorce ? ' divorce' : ''}" data-u="${l.id}" d="M${l.x} ${l.y - 6}l6 6-6 6-6-6z"/>`).join('')}`;
}

/**
 * Les unions et les traits de `id` : avec ses parents et ses enfants
 * (« directs »), ou de parent en parent jusqu'en haut (« ascendance »).
 */
export function proches(id, { couples, filiations }, mode = 'directs') {
  const origines = personne => filiations.filter(([, e]) => e === personne).map(([u]) => u);
  const siennes = new Set(mode === 'directs' ? couples.filter(([p]) => p === id).map(([, u]) => u) : []);
  const montees = new Set(), suite = new Set([id]), unions = new Set(siennes);
  for (const personne of suite) {            // l'ensemble grandit pendant qu'on remonte
    for (const u of origines(personne)) {
      unions.add(u);
      montees.add(`${u} ${personne}`);
      if (mode === 'ascendance') couples.filter(([, x]) => x === u).forEach(([p]) => suite.add(p));
    }
  }
  return { unions, filiation: (u, e) => siennes.has(u) || montees.has(`${u} ${e}`) };
}

/** Fait ressortir les fils de `id` ; sans personne, tout redevient égal. */
export function mettreEnValeur(plan, bouts, { id, mode }) {
  plan.querySelectorAll('.lie').forEach(n => n.classList.remove('lie'));
  if (!id) return;
  const p = proches(id, bouts, mode);
  for (const n of plan.querySelectorAll('.filiation')) if (p.filiation(n.dataset.u, n.dataset.e)) n.classList.add('lie');
  for (const n of plan.querySelectorAll('.mariage')) if (p.unions.has(n.dataset.u)) n.classList.add('lie');
  // les fils en valeur passent par-dessus les autres, mais sous les fiches
  plan.querySelector('[data-noeud]')?.before(...plan.querySelectorAll('path.lie'));
}

/** Au survol, et en les gardant depuis le menu de la fiche. `lier(id, mode)` ; sans rien, éteint. */
export function suivreLiens(plan, bouts, garde) {
  const montrer = choix => mettreEnValeur(plan, bouts, choix);
  const survol = e => e.pointerType === 'mouse' && e.target.closest('[data-noeud]');
  montrer(garde);
  plan.onpointerover = e => {
    const n = survol(e);
    if (n && n.dataset.noeud !== garde.id) montrer({ id: n.dataset.noeud });
  };
  plan.onpointerout = e => {
    const n = survol(e);
    if (n && !n.contains(e.relatedTarget)) montrer(garde);
  };
  return (id = '', mode = 'directs') => { Object.assign(garde, { id, mode }); montrer(garde); };
}
