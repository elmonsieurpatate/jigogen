/** Déplacement géométrique continu (glissement, zoom, menu). Une seule
 * transformation par élément, sans modifier la feuille de style ni le DOM. */
const mouvements = new WeakMap();
export function deplacer(element, x, y) {
  const position = { translate: `${x}px ${y}px` };
  const animation = mouvements.get(element);
  if (animation) animation.effect.setKeyframes([position, position]);
  else {
    const mouvement = element.animate([position, position], { fill: 'both' });
    mouvement.pause();
    mouvements.set(element, mouvement);
  }
}
