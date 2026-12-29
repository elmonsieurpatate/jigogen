/**
 * Les liens du dessin et leur mise en valeur. `bouts` dit à qui est chaque
 * trait : couples [personne, union], filiations [union, enfant].
 */
export function svgLiens({ couples, filiations, losanges, bouts }) {
  return `${filiations.map((t, i) => `<path class="filiation" data-u="${bouts.filiations[i][0]}" data-e="${bouts.filiations[i][1]}" d="${t}"/>`).join('')}${
    couples.map((t, i) => `<path class="mariage" data-p="${bouts.couples[i][0]}" data-u="${bouts.couples[i][1]}" d="${t}"/>`).join('')}${
    losanges.map(l => `<path class="losange${l.divorce ? ' divorce' : ''}" data-u="${l.id}" d="M${l.x} ${l.y - 6}l6 6-6 6-6-6z"/>`).join('')}`;
}

/** Les unions, les personnes et les traits qui rattachent `id` à ses parents et à ses enfants. */
export function proches(id, { couples, filiations }) {
  const siennes = new Set(couples.filter(([p]) => p === id).map(([, u]) => u));
  const origines = new Set(filiations.filter(([, e]) => e === id).map(([u]) => u));
  return {
    unions: new Set([...siennes, ...origines]),
    filiation: (u, e) => siennes.has(u) || (origines.has(u) && e === id),
    personnes: new Set([id, ...couples.filter(([, u]) => origines.has(u)).map(([p]) => p), ...filiations.filter(([u]) => siennes.has(u)).map(([, e]) => e)]),
  };
}

/** Fait ressortir les fils de `id` ; sans personne, tout redevient égal. */
export function mettreEnValeur(plan, id, bouts) {
  plan.querySelectorAll('.lie').forEach(n => n.classList.remove('lie'));
  plan.classList.toggle('en-valeur', Boolean(id));
  if (!id) return;
  const p = proches(id, bouts);
  for (const n of plan.querySelectorAll('.filiation')) if (p.filiation(n.dataset.u, n.dataset.e)) n.classList.add('lie');
  for (const n of plan.querySelectorAll('.mariage, .losange')) if (p.unions.has(n.dataset.u)) n.classList.add('lie');
  for (const n of plan.querySelectorAll('[data-noeud]')) if (p.personnes.has(n.dataset.noeud)) n.classList.add('lie');
  // les fils en valeur passent par-dessus les autres, mais sous les fiches
  plan.querySelector('[data-noeud]')?.before(...plan.querySelectorAll('path.lie'));
}

/** Au survol, et en la gardant depuis le menu de la fiche. `lier(id)` bascule. */
export function suivreLiens(plan, bouts, garde) {
  const montrer = id => mettreEnValeur(plan, id, bouts);
  montrer(garde.id);
  plan.onpointerover = e => {
    const n = e.pointerType === 'mouse' && e.target.closest('[data-noeud]');
    if (n) montrer(n.dataset.noeud);
  };
  plan.onpointerout = e => {
    const n = e.pointerType === 'mouse' && e.target.closest('[data-noeud]');
    if (n && !n.contains(e.relatedTarget)) montrer(garde.id);
  };
  return id => { garde.id = garde.id === id ? '' : id; montrer(garde.id); };
}
