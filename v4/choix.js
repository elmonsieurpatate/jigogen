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
  let numero=0;

  /** `valeurs` : ce que porte chaque personne (son rang, ou son identifiant). */
  function champ({ choisie = '', identifiant = false, attrs = '', placeholder = 'Chercher une personne…', desactive = false } = {}) {
    const i = choisie === '' || choisie === null ? -1 : identifiant ? V4.ids.indexOf(choisie) : Number(choisie);
    const p = window.V4?.personnes[i], listeId='v4-choix-'+(++numero);
    return `<span class="v4-choix" data-choix="${identifiant ? 'id' : 'rang'}">
      <input type="search" data-choix-texte value="${p ? esc(nom(p)) : ''}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}" name="q" enterkeyhint="search" autocomplete="off" role="combobox" aria-autocomplete="list" aria-controls="${listeId}" aria-expanded="false" ${desactive ? 'disabled' : ''}>
      <button type="button" class="v4-choix-vider" aria-label="Effacer la personne" ${p && !desactive ? '' : 'hidden'}>×</button>
      <input type="hidden" ${attrs} value="${p ? esc(choisie) : ''}">
      <span class="v4-choix-liste" id="${listeId}" role="listbox" hidden></span><span class="mx-sr-only" data-choix-annonce role="status" aria-live="polite"></span></span>`;
  }

  /** Plusieurs personnes : des pastilles que l'on retire, et le même champ pour en ajouter. */
  const pastille = (i, champNom) => `<span class="v4-pastille">${esc(nom(V4.personnes[i]))}<button type="button" data-retirer aria-label="Retirer">×</button><input type="hidden" name="${champNom}" value="${i}"></span>`;
  const plusieurs = (rangs, champNom) => `<div class="v4-plusieurs" data-nom="${champNom}"><div class="v4-pastilles">${rangs.map(i => pastille(i, champNom)).join('')}</div>${champ({ attrs: 'data-ajouter', placeholder: 'Ajouter une personne…' })}</div>`;

  /** Un <select> de personnes déjà en place devient le même champ de recherche. */
  const SELECTS = 'select[name="target"], select[data-moi-choix], select[aria-label="Première personne"], select[aria-label="Deuxième personne"], select[aria-label="Choisir un couple"]';
  function habiller(select) {
    if (select.dataset.habille) return;
    select.dataset.habille = '1';
    const choisi = select.selectedOptions[0];
    select.insertAdjacentHTML('afterend', champ({ placeholder: select.options[0]?.value === '' ? select.options[0].textContent : 'Chercher une personne…' }));
    const boite = select.nextElementSibling;
    boite.dataset.choix = 'select';
    parties(boite).texte.value = choisi?.value ? choisi.textContent : '';
    parties(boite).valeur.value = choisi?.value ?? '';
    parties(boite).vider.hidden = !choisi?.value;
    select.hidden = true;
    parties(boite).valeur.addEventListener('change', e => { e.stopPropagation(); select.value = e.target.value; select.dispatchEvent(new Event('change', { bubbles: true })); });
  }
  const habillerTout = () => document.querySelectorAll(SELECTS).forEach(habiller);
  new MutationObserver(habillerTout).observe(document.documentElement, { childList: true, subtree: true });

  const parties = boite => ({ texte: boite.querySelector('[data-choix-texte]'), valeur: boite.querySelector('input[type=hidden]'), liste: boite.querySelector('.v4-choix-liste'), vider: boite.querySelector('.v4-choix-vider') });

  function proposer(boite) {
    const { texte, liste } = parties(boite);
    const gens = boite.dataset.choix === 'select'
      ? [...boite.previousElementSibling.options].filter(o => o.value).map(o => {
        const p = boite.previousElementSibling.name === 'target' ? V4.personnes[Number(o.value)] : V4.personnes[V4.ids.indexOf(o.value)];
        const detail = p ? [dates(p), p.events.find(e => e.type === 'Naissance')?.place, p.birthName,p.alias,p.variants].filter(Boolean).join(' · ') : '';
        return { valeur: o.value, libelle: o.textContent, detail, foin: [o.textContent,detail].join(' ') };
      })
      : V4.personnes.map((p, i) => ({ valeur: String(boite.dataset.choix === 'id' ? V4.ids[i] : i), libelle: nom(p), detail: [dates(p),p.events.find(e=>e.type==='Naissance')?.place,p.birthName,p.alias,p.variants].filter(Boolean).join(' · '), foin: `${nom(p)} ${p.birthName??''} ${p.alias ?? ''} ${p.variants??''} ${dates(p)} ${p.events.find(e=>e.type==='Naissance')?.place??''}` }))
        .sort((a, b) => a.libelle.localeCompare(b.libelle, 'fr'));
    const trouvees = gens.filter(g => V4contient(g.foin, texte.value));
    liste.innerHTML = trouvees.slice(0, MONTREES).map((g,i) => `<button type="button" role="option" tabindex="-1" aria-selected="false" id="${liste.id}-${i}" data-choisir="${esc(g.valeur)}" data-nom="${esc(g.libelle)}"><b>${esc(g.libelle)}</b><small>${esc(g.detail)}</small></button>`).join('')
      + (trouvees.length > MONTREES ? `<em>${trouvees.length - MONTREES} autres : précisez le nom.</em>` : '')
      + (trouvees.length ? '' : '<em>Personne de ce nom.</em>');
    liste.hidden = false;
    texte.setAttribute('aria-expanded','true');
    texte.removeAttribute('aria-activedescendant');
    boite.querySelector('[data-choix-annonce]').textContent=trouvees.length?`${trouvees.length} proposition${trouvees.length===1?'':'s'}`:'Aucune personne trouvée';
  }
  function fermer(boite) {
    const { texte, liste } = parties(boite);
    liste.hidden = true;
    texte.setAttribute('aria-expanded','false');
    texte.removeAttribute('aria-activedescendant');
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
    if (boite.dataset.choix === 'select') texte.value = boite.previousElementSibling.value ? boite.previousElementSibling.selectedOptions[0].textContent : '';
    else {
      const i = valeur.value === '' ? -1 : boite.dataset.choix === 'id' ? V4.ids.indexOf(valeur.value) : Number(valeur.value);
      texte.value = V4.personnes[i] ? nom(V4.personnes[i]) : '';
    }
    fermer(boite);
  }
  document.addEventListener('keydown',e=>{
    const boite=e.target.closest?.('.v4-choix');
    if(!boite||!e.target.matches('[data-choix-texte]'))return;
    const {texte,liste}=parties(boite);
    if(e.key==='Escape'&&!liste.hidden){e.preventDefault();e.stopPropagation();abandonner(boite);return;}
    if(e.key==='Tab'){abandonner(boite);return;}
    if(!['ArrowDown','ArrowUp','Home','End','Enter'].includes(e.key))return;
    if(liste.hidden&&e.key!=='Enter')proposer(boite);
    if(liste.hidden)return;
    const options=[...liste.querySelectorAll('[data-choisir]')];
    if(!options.length){if(e.key==='Enter')e.preventDefault();return;}
    const actif=options.findIndex(o=>o.getAttribute('aria-selected')==='true');
    e.preventDefault();e.stopPropagation();
    if(e.key==='Enter'){
      const o=options[actif]??(options.length===1?options[0]:null);
      if(o)retenir(boite,o.dataset.choisir,o.dataset.nom);
      else boite.querySelector('[data-choix-annonce]').textContent='Choisissez explicitement une personne avec les flèches ou au toucher.';
      return;
    }
    const i=e.key==='Home'?0:e.key==='End'?options.length-1:e.key==='ArrowDown'?Math.min(options.length-1,actif+1):actif<0?options.length-1:Math.max(0,actif-1);
    options.forEach((o,j)=>o.setAttribute('aria-selected',String(j===i)));
    texte.setAttribute('aria-activedescendant',options[i].id);options[i].scrollIntoView({block:'nearest'});
  });
  document.addEventListener('change', e => {
    if (!e.target.matches('[data-ajouter]') || !e.target.value) return;
    const zone = e.target.closest('.v4-plusieurs'), i = e.target.value, champNom = zone.dataset.nom;
    if (![...zone.querySelectorAll(`input[name="${champNom}"]`)].some(x => x.value === i)) zone.querySelector('.v4-pastilles').insertAdjacentHTML('beforeend', pastille(i, champNom));
    retenir(e.target.closest('.v4-choix'), '', '');
  });
  document.addEventListener('click', e => e.target.closest('[data-retirer]')?.closest('.v4-pastille').remove());

  return { champ, plusieurs };
})();
