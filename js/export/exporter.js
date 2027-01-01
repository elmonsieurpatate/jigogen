/** « Exporter » sur l'arbre : choisir PDF ou SVG, fabriquer, enregistrer. */
import { telecharger } from '../telecharger.js';
import { menu } from '../components/ui/menu.js';
import { dire } from '../ui/message.js';
import { FORMATS, versPDF } from './pdf.js';
import { scene } from './scene.js';
import { versSVG } from './svg.js';

const CHOIX = [
  { titre: 'PDF sur une feuille', ouvert: true, choix: Object.keys(FORMATS).map(f => ({ valeur: f, texte: f })) },
  { valeur: 'affiche', texte: 'PDF affiche', detail: 'des pages A4 à assembler' },
  { valeur: 'svg', texte: 'Image SVG', detail: 'nette à toute taille' },
];

export async function exporterArbre(plan, temps) {
  const format = await menu('Exporter ce qui est affiché', CHOIX);
  if (!format) return;
  dire('Préparation…');
  try {
    const s = await scene(plan, temps);
    if (format === 'svg') telecharger(new Blob([versSVG(s)], { type: 'image/svg+xml' }), 'arbre.svg');
    else telecharger(versPDF(s, format), `arbre-${format}.pdf`);
  } catch (e) { dire(e.message); }
}
