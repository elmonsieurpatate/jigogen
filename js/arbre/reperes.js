/**
 * Vue Temps : un trait tous les vingt ans. Posés sur l'écran et non sur le plan,
 * ils traversent toute la largeur et l'année reste lisible à tout zoom.
 */
import { deplacer } from '../components/ui/position.js';

const PAS = 20;

export function reperes(zone, temps, bas) {
  zone.innerHTML = '';
  if (!temps) return () => {};
  const annees = [];
  for (let an = Math.floor(temps.annee0 / PAS) * PAS; (an - temps.annee0) * temps.parAn < bas + 80; an += PAS) annees.push(an);
  zone.innerHTML = annees.map(an => `<div><span>${an}</span></div>`).join('');
  const traits = [...zone.children];
  return t => {
    // très dézoomé : une année sur deux ou sur quatre, pour qu'elles se lisent
    const ecart = PAS * temps.parAn * t.k;
    const pas = ecart >= 18 ? PAS : PAS * (ecart < 9 ? 4 : 2);
    annees.forEach((an, i) => {
      deplacer(traits[i], 0, t.y + (an - temps.annee0) * temps.parAn * t.k);
      traits[i].firstChild.hidden = an % pas !== 0;
    });
  };
}
