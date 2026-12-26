/**
 * Choisir le père et la mère de quelqu'un. L'enfant passe dans la famille (au
 * sens GEDCOM) de ce couple précis, créée au besoin : un parent remarié ne fait
 * pas de son conjoint le parent de tous ses enfants. Aucune dépendance au DOM.
 */

const familleVide = id => ({ id, husb: null, wife: null, chil: [], marriages: [{ date: '', plac: '', types: [] }], div: false, divDate: '' });
const sansHistoire = f => !f.div && !(f.marriages || []).some(m => m.date || m.plac || m.types?.length) && !f.media?.length;

/** `pere` et `mere` : des ids, ou '' pour inconnu. `nouvelId` donne un id de famille libre. */
export function definirParents({ individuals, families }, enfant, pere, mere, nouvelId) {
  const p = individuals.get(enfant);
  const ancienne = families.get(p.famc[0]);
  const memes = f => (f.husb || '') === pere && (f.wife || '') === mere || (f.husb || '') === mere && (f.wife || '') === pere;
  if (ancienne ? memes(ancienne) : !pere && !mere) return;

  let cible = null;
  if (pere || mere) {
    cible = [...families.values()].find(f => f !== ancienne && memes(f));
    // des frères et sœurs sans parents connus : on les leur donne à tous
    if (!cible && ancienne && !ancienne.husb && !ancienne.wife) cible = ancienne;
    if (!cible) {
      cible = familleVide(nouvelId());
      families.set(cible.id, cible);
    }
    for (const [role, parent] of [['husb', pere], ['wife', mere]]) {
      if (!parent || cible[role] === parent) continue;
      if (cible.husb === parent || cible.wife === parent) continue;
      cible[role] = parent;
      const fams = individuals.get(parent).fams;
      if (!fams.includes(cible.id)) fams.push(cible.id);
    }
  }

  if (ancienne && ancienne !== cible) {
    ancienne.chil = ancienne.chil.filter(c => c !== enfant);
    p.famc = p.famc.filter(f => f !== ancienne.id);
    // une famille qui ne relie plus personne disparaît
    const conjoints = [ancienne.husb, ancienne.wife].filter(Boolean);
    if (!ancienne.chil.length && conjoints.length < 2 && sansHistoire(ancienne)) {
      for (const c of conjoints) {
        const i = individuals.get(c);
        if (i) i.fams = i.fams.filter(f => f !== ancienne.id);
      }
      families.delete(ancienne.id);
    }
  }
  if (cible) {
    if (!cible.chil.includes(enfant)) cible.chil.push(enfant);
    p.famc = [cible.id, ...p.famc.filter(f => f !== cible.id)];
  }
}
