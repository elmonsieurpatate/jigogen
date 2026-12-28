/** Toutes les notes dans un .zip : une page par note, les pièces à côté. */
import { DOSSIER, FICHIER } from './notes.js';
import { adresseFichier, lire } from './serveur.js';
import { esc } from './ui/html.js';
import { makeZip } from './zip.js';

const nomSur = s => s.replace(/[\\/:*?"<>|\x00-\x1f]+/g, '-').slice(0, 80) || 'note';

export async function archiveDesNotes() {
  const notes = (await lire('notes.php?tout=1')).notes;
  if (!notes.length) return null;
  const parId = new Map(notes.map(n => [n.id, n]));
  const dossiers = n => {
    const trajet = [];
    for (let p = parId.get(n.parent_id); p && trajet.length < 30; p = parId.get(p.parent_id)) trajet.unshift(nomSur(p.titre));
    return trajet;
  };
  const entrees = [], joints = new Set(), pris = new Set();
  const libre = (nom, ext, id) => {
    const complet = pris.has(nom + ext) ? `${nom} (${id})${ext}` : nom + ext;
    pris.add(complet);
    return complet;
  };
  const ajouter = async (nom, source) => {
    const r = await fetch(adresseFichier(source)).catch(() => null);
    if (r?.ok) entrees.push({ name: nom, data: await r.blob(), compress: false });
  };
  for (const n of notes.filter(x => x.dossier !== DOSSIER)) {
    const trajet = dossiers(n), nom = [...trajet, nomSur(n.titre)].join('/');
    if (n.dossier === FICHIER) {
      await ajouter(libre(nom, n.contenu.match(/\.[A-Za-z0-9]+$/)?.[0] ?? '', n.id), n.contenu);
      continue;
    }
    const texte = n.contenu.replace(/api\/media\.php\?p=media(?:%2F|\/)([A-Za-z0-9._-]+)/g, (_, f) => {
      joints.add(f);
      return `${'../'.repeat(trajet.length)}fichiers/${f}`;
    });
    entrees.push({ name: libre(nom, '.html', n.id), data: `<!doctype html><meta charset="utf-8"><title>${esc(n.titre)}</title><h1>${esc(n.titre)}</h1>${texte}`, compress: true });
  }
  for (const f of joints) await ajouter(`fichiers/${f}`, `media/${f}`);
  return makeZip(entrees);
}
