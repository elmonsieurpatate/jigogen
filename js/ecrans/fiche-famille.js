/**
 * L'onglet « Famille » : les parents au-dessus, les conjoints à côté, les enfants
 * sous leur couple. On passe de l'un à l'autre en touchant sa carte.
 */
import { adresseFichier } from '../serveur.js';
import { esc } from '../ui/composants.js';
import { vie } from '../ui/personne.js';

/** `serre` : dans le tiroir, qui est étroit même sur un grand écran. */
export function famille(arbre, p, serre = false) {
  const etroit = serre || innerWidth < 600;
  const L = etroit ? 108 : 170, H = etroit ? 58 : 70, E = etroit ? 8 : 22, V = 46;
  const gens = ids => ids.map(i => arbre.personnes.get(i)).filter(Boolean);
  const unions = p.enCouple.map(r => arbre.familles.get(r)).filter(Boolean)
    .map(f => ({ conjoint: arbre.personnes.get(f.conjoints.find(c => c !== p.id)), enfants: gens(f.enfants) }));
  const parents = gens(arbre.familles.get(p.chezParents[0])?.conjoints ?? []);
  const conjoints = unions.filter(u => u.conjoint);
  const cartes = [], traits = [];
  const poser = (qui, cx, y) => cartes.push({ qui, cx, y });
  const rangee = (n, milieu, k) => milieu + (k - (n - 1) / 2) * (L + E);

  const haut = parents.length ? H + V : 0;
  poser(p, 0, haut);
  conjoints.forEach((u, k) => poser(u.conjoint, (k + 1) * (L + E), haut));
  parents.forEach((x, k) => poser(x, rangee(parents.length, 0, k), 0));
  if (parents.length) {
    const barre = H + V / 2;
    parents.forEach((_, k) => traits.push(`M${rangee(parents.length, 0, k)} ${H}V${barre}H0`));
    traits.push(`M0 ${barre}V${haut}`);
  }
  if (conjoints.length) traits.push(`M0 ${haut + H / 2}H${conjoints.length * (L + E)}`);

  // les enfants, union par union, chacun sous son couple
  const groupes = unions.filter(u => u.enfants.length).map(u => {
    const k = conjoints.indexOf(u);
    return { x: k < 0 ? 0 : (k + 1) * (L + E) - (L + E) / 2, depart: haut + (k < 0 ? H : H / 2), enfants: u.enfants };
  });
  const total = groupes.reduce((n, g) => n + g.enfants.length, 0), bas = haut + H + V;
  let k = 0;
  groupes.forEach((g, i) => {
    const barre = haut + H + V / 2 - (groupes.length - 1) * 5 + i * 10;
    for (const x of g.enfants) {
      const cx = rangee(total, (conjoints.length * (L + E)) / 2, k++);
      poser(x, cx, bas);
      traits.push(`M${g.x} ${g.depart}V${barre}H${cx}V${bas}`);
    }
  });

  const gauche = Math.min(...cartes.map(c => c.cx)) - L / 2;
  const large = Math.max(...cartes.map(c => c.cx)) + L / 2 - gauche;
  const hauteur = Math.max(...cartes.map(c => c.y)) + H;
  return `<div class="arbre-proche"><div style="width:${large}px;height:${hauteur}px">
    <svg width="${large}" height="${hauteur}" viewBox="${gauche} 0 ${large} ${hauteur}">${traits.map(d => `<path d="${d}"/>`).join('')}</svg>${
    cartes.map(({ qui, cx, y }) => `<a class="carte-proche ${qui.sexe === 'F' ? 'F' : ''}${qui.id === p.id ? ' ici' : ''}" ${qui.id === p.id ? 'aria-current="true"' : `href="#" data-fiche="${esc(qui.id)}"`} style="left:${cx - gauche - L / 2}px;top:${y}px;width:${L}px;height:${H}px">${
      qui.photo && !etroit ? `<img src="${esc(adresseFichier(qui.photo))}" alt="">` : ''}<span><strong>${esc(qui.nom)}</strong><small>${esc(vie(qui))}</small></span></a>`).join('')}</div></div>`;
}
