/** Outils de la scène 3D : les étiquettes et le cadrage. */

/** La caméra de face, à la distance où tout le monde tient dans l'écran. */
export function cadrage(noeuds, camera) {
  const places = noeuds.filter(n => Number.isFinite(n.x));
  if (!places.length) return null;
  const [x, y, z] = ['x', 'y', 'z'].map(k => {
    const v = places.map(n => n[k] ?? 0), a = Math.min(...v), b = Math.max(...v);
    return { milieu: (a + b) / 2, demi: (b - a) / 2 + 30 };
  });
  const t = Math.tan((camera.fov || 50) * Math.PI / 360);
  const loin = Math.max(y.demi / t, x.demi / (t * (camera.aspect || 1))) + Math.min(z.demi, x.demi) / 2;
  const vise = { x: x.milieu, y: y.milieu, z: z.milieu };
  return { vise, position: { ...vise, z: z.milieu + loin } };
}

/** Une étiquette de la scène 3D, toujours face à la caméra. `haut` : hauteur d'une ligne. */
export function etiquette(THREE, lignes, clair, haut) {
  const dessin = document.createElement('canvas'), c = dessin.getContext('2d');
  const gras = '600 40px sans-serif', fin = '32px sans-serif';
  const largeur = lignes.map((t, i) => { c.font = i ? fin : gras; return c.measureText(t).width; });
  dessin.width = Math.ceil(Math.max(...largeur)) + 24;
  dessin.height = 50 * lignes.length;
  c.fillStyle = clair ? 'rgba(255,255,255,.88)' : 'rgba(12,18,40,.82)';      // pastille lisible sur les traits
  c.beginPath();
  c.roundRect?.(0, 0, dessin.width, dessin.height, 10);
  c.fill();
  lignes.forEach((t, i) => {
    Object.assign(c, { font: i ? fin : gras, fillStyle: clair ? '#1b212b' : '#eef1ff', textBaseline: 'middle', textAlign: 'center', globalAlpha: i ? 0.75 : 1 });
    c.fillText(t, dessin.width / 2, 25 + 50 * i);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(dessin), transparent: true, depthWrite: false }));
  sprite.scale.set(haut * dessin.width / 50, haut * lignes.length, 1);
  return sprite;
}
