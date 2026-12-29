/**
 * Le cadrage de l'arbre, avec les effets de la production : on part de près, puis
 * un dézoom progressif montre tout ; sur petit écran, on revient ensuite sur la
 * personne centrale. Un geste du doigt interrompt l'effet.
 */
import { CARTE } from './mesures.js';

const PETIT = 1000;                       // en dessous : téléphone ou tablette debout
const APERCU_MINI = 0.5;                 // sur petit écran, l'aperçu ne descend pas plus bas

/** `haut` : la hauteur prise au-dessus du dessin par un panneau. */
export function camera(d3, toile, plan, places, centre, depart, noter, haut = () => 0) {
  const petit = () => innerWidth < PETIT;
  const lisible = 1.4;
  let courant = depart ? d3.zoomIdentity.translate(depart.x, depart.y).scale(depart.k) : d3.zoomIdentity;
  const zoom = d3.zoom().scaleExtent([0.05, 4]).on('zoom', ({ transform: t }) => {
    courant = t;
    noter(t);
    plan.setAttribute('transform', `translate(${t.x},${t.y}) scale(${t.k})`);
    plan.classList.toggle('loin', t.k < 0.35);     // de loin, le détail ne se lit pas
  });
  const selection = d3.select(toile).call(zoom).on('dblclick.zoom', null);
  selection.call(zoom.transform, courant);

  const vers = (x, y, k) => {
    const { width, height } = toile.getBoundingClientRect();
    return d3.zoomIdentity.translate(width / 2 - x * k, (height + haut()) / 2 - y * k).scale(k);
  };
  const tout = (mini = 0) => {
    const cadre = toile.getBoundingClientRect(), width = cadre.width, height = cadre.height - haut();
    const xs = [...places.values()].map(p => p.x), ys = [...places.values()].map(p => p.y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const marge = Math.min(60, width * 0.08, height * 0.08);
    const k = Math.min(width / (x1 - x0 + CARTE.l + marge), height / (y1 - y0 + CARTE.h + marge), 1.4);
    return vers((x0 + x1) / 2, (y0 + y1) / 2, Math.max(k, mini));
  };
  const personne = (id, k = lisible) => vers(places.get(id).x, places.get(id).y, k);
  const aller = (t, duree = 350) => selection.transition().duration(duree).call(zoom.transform, t);

  return {
    /** L'ouverture de l'arbre, au chargement et au changement de vue. */
    ouvrir() {
      if (!petit()) { aller(tout(), 900); return; }
      aller(tout(APERCU_MINI), 900).transition().delay(900).duration(750).call(zoom.transform, personne(centre));
    },
    recadrer: () => aller(petit() ? personne(centre) : tout(), 750),
    toutVoir: () => aller(tout(), 750),
    surPersonne: (id, k) => aller(personne(id, k)),
    zoomer: facteur => selection.transition().duration(200).call(zoom.scaleBy, facteur),
    get echelle() { return courant.k; },
  };
}
