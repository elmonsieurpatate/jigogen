/* Choisir une personne en tapant son nom : quelques lettres, puis une proposition.
   Le champ caché porte la valeur ; « change » est émis quand elle change. */
window.V4choix = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const simple = v => String(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const motsDe = v => simple(v).split(/[\s,'’-]+/).filter(Boolean);
  /** Tous les mots saisis sont-ils dans le texte, dans n'importe quel ordre ? Sert à toutes les recherches. */
  window.V4contient = (texte, saisie) => { const t = simple(texte); return motsDe(saisie).every(m => t.includes(m)); };
  const nom = p => `${p.first} ${p.last}`.trim();
  const annee = (p, type) => /\d{4}/.exec(p.events.find(e => e.type === type)?.date ?? '')?.[0];
  const dates = p => [annee(p, 'Naissance'), annee(p, 'Décès')].some(Boolean) ? `${annee(p, 'Naissance') ?? '?'} – ${annee(p, 'Décès') ?? ''}` : '';
  const MONTREES = 30;

  /** `valeurs` : ce que porte chaque personne (son rang, ou son identifiant). */
  function champ({ choisie = '', identifiant = false, attrs = '', placeholder = 'Chercher une personne…', desactive = false } = {}) {
    const i = choisie === '' || choisie === null ? -1 : identifiant ? V4.ids.indexOf(choisie) : Number(choisie);
    const p = V4.personnes[i];
    return `<span class="v4-choix" data-choix="${identifiant ? 'id' : 'rang'}">
      <input type="search" data-choix-texte value="${p ? esc(nom(p)) : ''}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" autocomplete="off" role="combobox" aria-expanded="false" ${desactive ? 'disabled' : ''}>
      <button type="button" class="v4-choix-vider" aria-label="Effacer la personne" ${p && !desactive ? '' : 'hidden'}>×</button>
      <input type="hidden" ${attrs} value="${p ? esc(choisie) : ''}">
      <span class="v4-choix-liste" role="listbox" hidden></span></span>`;
  }

  const parties = boite => ({ texte: boite.querySelector('[data-choix-texte]'), valeur: boite.querySelector('input[type=hidden]'), liste: boite.querySelector('.v4-choix-liste'), vider: boite.querySelector('.v4-choix-vider') });

  function proposer(boite) {
    const { texte, liste } = parties(boite);
    const trouvees = V4.personnes.map((p, i) => ({ p, i }))
      .filter(({ p }) => V4contient(`${nom(p)} ${p.alias ?? ''}`, texte.value))
      .sort((a, b) => nom(a.p).localeCompare(nom(b.p), 'fr'));
    liste.innerHTML = trouvees.slice(0, MONTREES).map(({ p, i }) => `<button type="button" role="option" data-choisir="${esc(boite.dataset.choix === 'id' ? V4.ids[i] : i)}" data-nom="${esc(nom(p))}"><b>${esc(nom(p))}</b><small>${esc(dates(p))}</small></button>`).join('')
      + (trouvees.length > MONTREES ? `<em>${trouvees.length - MONTREES} autres : précisez le nom.</em>` : '')
      + (trouvees.length ? '' : '<em>Personne de ce nom.</em>');
    liste.hidden = false;
    texte.setAttribute('aria-expanded', 'true');
  }
  function fermer(boite) {
    const { texte, liste } = parties(boite);
    liste.hidden = true;
    texte.setAttribute('aria-expanded', 'false');
  }
  function retenir(boite, v, libelle) {
    const { texte, valeur, vider } = parties(boite);
    texte.value = libelle;
    vider.hidden = !v;
    fermer(boite);
    if (valeur.value === v) return;
    valeur.value = v;
    valeur.dispatchEvent(new Event('change', { bubbles: true }));
  }

  document.addEventListener('input', e => { if (e.target.matches('[data-choix-texte]')) proposer(e.target.closest('.v4-choix')); });
  // toucher le champ montre tout : on sélectionne le nom déjà là pour le remplacer en tapant
  document.addEventListener('focusin', e => { if (e.target.matches('[data-choix-texte]')) { e.target.select(); proposer(e.target.closest('.v4-choix')); if (parties(e.target.closest('.v4-choix')).valeur.value) toutes(e.target.closest('.v4-choix')); } });
  function toutes(boite) {
    const { texte } = parties(boite), garde = texte.value;
    texte.value = '';
    proposer(boite);
    texte.value = garde;
    texte.select();
  }
  // « pointerdown » : avant que le champ ne perde la main
  document.addEventListener('pointerdown', e => { if (e.target.closest('.v4-choix-liste')) e.preventDefault(); });
  document.addEventListener('click', e => {
    const boite = e.target.closest('.v4-choix');
    for (const autre of document.querySelectorAll('.v4-choix')) if (autre !== boite) abandonner(autre);
    if (!boite) return;
    const option = e.target.closest('[data-choisir]');
    if (option) retenir(boite, option.dataset.choisir, option.dataset.nom);
    else if (e.target.closest('.v4-choix-vider')) retenir(boite, '', '');
  }, true);
  /** Quitter sans choisir : le champ reprend la personne retenue ; effacé, il la retire. */
  function abandonner(boite) {
    const { texte, valeur, liste } = parties(boite);
    if (liste.hidden) return;
    if (!texte.value.trim()) return retenir(boite, '', '');
    const i = valeur.value === '' ? -1 : boite.dataset.choix === 'id' ? V4.ids.indexOf(valeur.value) : Number(valeur.value);
    texte.value = V4.personnes[i] ? nom(V4.personnes[i]) : '';
    fermer(boite);
  }
  document.addEventListener('keydown', e => {
    const boite = e.target.closest?.('.v4-choix');
    if (!boite) return;
    if (e.key === 'Escape') abandonner(boite);
    if (e.key === 'Enter') { e.preventDefault(); const o = boite.querySelector('.v4-choix-liste:not([hidden]) [data-choisir]'); if (o) retenir(boite, o.dataset.choisir, o.dataset.nom); }
  });
  // dans la fenêtre « Associer » : filtrer les cases à cocher
  document.addEventListener('input', e => {
    if (!e.target.matches('[data-filtre-cases]')) return;
    for (const l of e.target.closest('form').querySelectorAll('.mx-check')) l.hidden = !V4contient(l.textContent, e.target.value);
  });

  return { champ };
})();
