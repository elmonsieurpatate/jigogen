/**
 * Lire et écrire un GEDCOM sans rien perdre.
 *
 * Chaque ligne devient un nœud { niveau, ref, tag, reste, fils } ; `reste` est
 * tout ce qui suit le tag, espace compris. Une ligne qu'on ne comprend pas est
 * gardée telle quelle ({ brut }). Rien n'est interprété ici : les balises
 * inconnues, l'ordre et les lignes de suite restent comme dans le fichier.
 */
const LIGNE = /^(0|[1-9]\d*) (?:(@[^@]+@) )?([A-Za-z0-9_]+)( .*)?$/;

/** Sans marque d'encodage, fins de ligne unifiées. */
export const normaliser = texte => String(texte).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').replace(/\n+$/, '');

export function lire(texte) {
  const racine = { niveau: -1, fils: [] }, pile = [racine];
  for (const ligne of normaliser(texte).split('\n')) {
    const m = LIGNE.exec(ligne);
    const noeud = m ? { niveau: Number(m[1]), ref: m[2], tag: m[3], reste: m[4], fils: [] } : { brut: ligne, fils: [] };
    // une ligne illisible reste sous la précédente, à sa place
    const niveau = m ? noeud.niveau : pile[pile.length - 1].niveau + 1;
    while (pile.length > 1 && pile[pile.length - 1].niveau >= niveau) pile.pop();
    pile[pile.length - 1].fils.push(noeud);
    if (m) pile.push(noeud);
  }
  return racine;
}

export function ecrire(racine) {
  const lignes = [];
  const visiter = n => {
    for (const f of n.fils) {
      lignes.push(f.brut ?? `${f.niveau} ${f.ref ? `${f.ref} ` : ''}${f.tag}${f.reste ?? ''}`);
      visiter(f);
    }
  };
  visiter(racine);
  return lignes.join('\n');
}

export const enfant = (noeud, tag) => noeud?.fils.find(f => f.tag === tag);
export const enfants = (noeud, tag) => noeud?.fils.filter(f => f.tag === tag) ?? [];
/** La valeur d'un nœud, lignes de suite (CONT, CONC) comprises. */
export function valeur(noeud) {
  if (!noeud) return '';
  const fin = n => n.reste?.slice(1) ?? '';
  return noeud.fils.reduce((t, f) => (f.tag === 'CONT' ? `${t}\n${fin(f)}` : f.tag === 'CONC' ? t + fin(f) : t), fin(noeud));
}

/** La preuve que rien ne se perd : on réécrit et on compare ligne à ligne. */
export function verifier(texte) {
  const avant = normaliser(texte).split('\n'), apres = ecrire(lire(texte)).split('\n');
  let differences = Math.abs(avant.length - apres.length);
  for (let i = 0; i < Math.min(avant.length, apres.length); i++) if (avant[i] !== apres[i]) differences++;
  return { lignes: avant.length, differences };
}
