/** Proposer au navigateur d'enregistrer un fichier fabriqué ici. */
export function telecharger(blob, nom) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: nom });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
