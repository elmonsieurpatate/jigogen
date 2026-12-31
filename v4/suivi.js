/* Les pages « Tâches » et « Dossiers & pistes », avec les composants de la maquette. */
window.V4suivi = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = V4ui.I;
  const STATUTS = { a_faire: 'À faire', en_cours: 'En cours', fait: 'Terminé' };
  const TEINTES = { a_faire: 'orange', en_cours: 'purple', fait: 'green' };
  const NOMS = { dossier: 'dossier de recherche', piste: 'piste', tache: 'tâche' };
  let fiche = null, erreur = '', faites = false, menu = null, traine = null, redessiner = () => {}, vueCourante = 'tasks';
  const memoires = new Map();
  const cleMemoire = vue => `jigo-suivi-ouvert-${V4.compteId ?? V4.compte ?? 'visiteur'}-${vue}`;
  function memoire(vue = vueCourante) {
    const cle = cleMemoire(vue);
    if (!memoires.has(cle)) {
      let val = {};
      try { val = JSON.parse(sessionStorage.getItem(cle) || '{}') ?? {}; } catch { /* sans stockage */ }
      memoires.set(cle, typeof val === 'object' && !Array.isArray(val) ? val : {});
    }
    return memoires.get(cle);
  }
  function memoriser(cle, ouvert, vue = vueCourante) {
    const val = memoire(vue); val[cle] = ouvert;
    try { sessionStorage.setItem(cleMemoire(vue), JSON.stringify(val)); } catch { /* sans stockage */ }
  }
  const cleDossier = id => `d-${id}`;
  const ouvert = (cle, defaut = false) => Object.hasOwn(memoire(), cle) ? memoire()[cle] === true : defaut;
  const ouvrirDossier = id => { if (!id) return; for (const vue of ['tasks','research']) memoriser(cleDossier(id), true, vue); };


  const nom = i => `${V4.personnes[i].first} ${V4.personnes[i].last}`.trim();
  const place = id => V4.ids.indexOf(id);
  const personne = id => (place(id) >= 0 ? nom(place(id)) : '');
  const tous = genre => V4.suivi.filter(x => x.genre === genre);
  const un = id => V4.suivi.find(x => String(x.id) === String(id));
  const jour = d => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const bouton = V4ui.bouton;
  const nouveau = (genre, texte, parent = '', fort = false) => (V4.ecriture ? bouton(texte, 'plus', `data-sv-nouveau="${genre}" data-parent="${parent}"`, fort) : '');
  const titre = (t, sous, actions) => `<div class="jg-titlebar"><div><div class="jg-pagetitle">${t}</div><div class="jg-caption">${sous}</div></div><div class="jg-toolbar-group">${actions}</div></div>`;
  const vide = t => `<div class="jg-empty">${t}</div>`;

  // ── Les lignes : des tâches, des pistes, et les suggestions tirées de l'arbre ──
  const cle = x => (x.id ? String(x.id) : `s${x.rang}`);
  /** Une suggestion se manie comme une tâche ; elle n'est enregistrée qu'au premier geste. */
  const suggestion = (p, rang) => ({ rang, genre: 'tache', titre: p.titre, details: '', statut: 'a_faire', parent_id: null, personne: p.personne, echeance: null, source: p });
  const suggestions = () => {
    const deja = new Set(tous('tache').map(x => `${x.titre}|${x.personne}`));
    return V4.propositions.map(suggestion).filter(x => !deja.has(`${x.titre}|${x.personne}`));
  };
  const trouver = k => (k[0] === 's' ? suggestion(V4.propositions[k.slice(1)], Number(k.slice(1))) : un(k));
  const dossierDe = x => (x.parent_id && un(x.parent_id)?.genre === 'dossier' ? un(x.parent_id) : null);
  const action = (texte, icone, attrs, danger = false) => `<button type="button" role="menuitem" class="${danger ? 'danger' : ''}" ${attrs}>${I(icone)}<span>${esc(texte)}</span></button>`;
  function points(x) {
    if (!V4.ecriture) return '';
    const k = cle(x);
    const vers = x.genre === 'dossier' ? [] : [...tous('dossier').filter(d => d !== dossierDe(x)).map(d => [d.id, d.titre]), ...(dossierDe(x) ? [['', 'Sans dossier']] : [])];
    return `<span class="sv-actions"><button type="button" class="mx-points" data-sv-menu="${k}" aria-label="Actions pour ${esc(x.titre)}" aria-haspopup="menu" aria-expanded="${menu === k}">${I('more')}</button>${menu === k ? `<div class="mx-pop" role="menu">
      ${action('Modifier', 'pencil', `data-sv-ouvrir="${k}"`)}
      ${vers.map(([id, t]) => action(id ? `Ranger dans « ${t} »` : 'Sortir du dossier', 'folder-input', `data-sv-ranger="${k}" data-vers="${id}"`)).join('')}
      ${action('Supprimer', 'trash-2', `data-sv-jeter="${k}"`, true)}</div>` : ''}</span>`;
  }

  /** La coche, le titre (qui ouvre la modification), les repères, la personne et « ⋯ ». */
  function ligne(x) {
    const k = cle(x), retard = x.echeance && x.statut !== 'fait' && x.echeance < new Date().toISOString().slice(0, 10);
    const reperes = [x.source ? `Suggestion · ${x.source.qui}` : '', x.echeance && `${retard ? 'En retard · ' : ''}${jour(x.echeance)}`, x.details?.split('\n')[0]].filter(Boolean);
    const i = place(x.personne);
    return `<div class="sv-ligne ${x.statut === 'fait' ? 'faite' : ''}" ${V4.ecriture ? `draggable="true" data-sv-glisser="${k}"` : ''}>
      <button type="button" class="sv-coche" role="checkbox" aria-checked="${x.statut === 'fait'}" aria-label="Terminé : ${esc(x.titre)}" data-sv-cocher="${k}" ${V4.ecriture ? '' : 'disabled'}>${x.statut === 'fait' ? I('check') : ''}</button>
      <button type="button" class="sv-texte" data-sv-ouvrir="${k}"><b>${esc(x.titre)}</b>${reperes.length ? `<small class="${retard ? 'retard' : ''}">${esc(reperes.join(' · '))}</small>` : ''}</button>
      ${i >= 0 ? `<button type="button" class="sv-personne" data-person="${i}" title="Ouvrir sa fiche">${I('user')}<span>${esc(nom(i))}</span></button>` : ''}
      ${x.genre === 'piste' || x.statut === 'en_cours' ? `<span class="jg-status ${TEINTES[x.statut]}">${x.genre === 'piste' ? 'Piste · ' : ''}${STATUTS[x.statut]}</span>` : ''}${points(x)}</div>`;
  }

  /** Arborescence accessible : chaque branche a sa propre commande, son compteur
   * et un état indépendant. La modification reste dans le menu « ⋯ ». */
  const compte = (n, singulier, pluriel) => `${n} ${n === 1 ? singulier : pluriel}`;
  function toggle(cle, nom, detail, isOpen, classe = '', icone = 'folder') {
    return `<button type="button" class="sv-branche ${classe}" data-sv-toggle="${esc(cle)}" aria-controls="sv-contenu-${esc(cle)}" aria-expanded="${isOpen}">
      <span class="sv-chevron">${I('chevron-right')}</span><span class="sv-branche-icone">${I(icone)}</span>
      <span class="sv-branche-texte"><b>${esc(nom)}</b>${detail ? `<small>${esc(detail)}</small>` : ''}</span></button>`;
  }
  function groupe(d, genre, titre, lignes) {
    const k = `g-${d.id}-${genre}`, o = ouvert(k,true);
    return `<section class="sv-groupe">${toggle(k,titre,compte(lignes.length,'élément','éléments'),o,'sv-sous-branche',genre==='piste'?'folder-search':'list-todo')}
      <div id="sv-contenu-${k}" class="sv-sous-liste" ${o?'':'hidden'}>${lignes.map(ligne).join('') || vide('Aucun élément.')}</div></section>`;
  }
  function dossier(d, lignes, ajouts) {
    const k = cleDossier(d.id), o = ouvert(k,String(tous('dossier')[0]?.id)===String(d.id));
    const pistes=lignes.filter(x=>x.genre==='piste'), taches=lignes.filter(x=>x.genre==='tache');
    const nombres=[...(vueCourante==='research'?[compte(pistes.length,'piste','pistes')]:[]),compte(taches.length,'tâche','tâches')].join(' · ');
    const detail=[personne(d.personne),STATUTS[d.statut],nombres].filter(Boolean).join(' · ');
    const contenu=vueCourante==='research'
      ? groupe(d,'piste','Pistes',pistes)+groupe(d,'tache','Tâches',taches)
      : lignes.map(ligne).join('')||vide('Aucune tâche dans ce dossier.');
    return `<section class="jg-panel sv-suite sv-dossier" data-sv-depot="${d.id}"><header class="sv-tete sv-dossier-tete">${toggle(k,d.titre,detail,o)}${points(d)}</header>
      <div id="sv-contenu-${k}" class="sv-enfants" ${o?'':'hidden'}>
        ${d.details ? `<p class="sv-details">${esc(d.details)}</p>` : ''}
        ${contenu}
        ${V4.ecriture ? `<div class="sv-pied">${ajouts.map(([g, t]) => nouveau(g,t,d.id)).join('')}</div>` : ''}
      </div></section>`;
  }

  function sansDossier(k, nom, lignes, message, depot = false) {
    if(!lignes.length&&!depot)return '';
    const o=ouvert(k,!tous('dossier').length);
    return `<section class="jg-panel sv-suite sv-dossier" ${depot?'data-sv-depot=""':''}><header class="sv-tete sv-dossier-tete">${toggle(k,nom,compte(lignes.length,'élément','éléments'),o,'',k==='suggestions'?'folder-search':'folder')}</header>
      <div id="sv-contenu-${k}" class="sv-enfants" ${o?'':'hidden'}>${message?`<p class="sv-details">${esc(message)}</p>`:''}${lignes.map(ligne).join('') || vide('Aucun élément.')}</div></section>`;
  }
  const outilsArborescence = () => `<div class="sv-outils-arbre" aria-label="Affichage des dossiers">
    ${bouton('Tout déplier','chevron-down','data-sv-tout="1"')}${bouton('Tout replier','chevron-right','data-sv-tout="0"')}
  </div>`;

  function taches() {
    const toutes = tous('tache').filter(x => x.statut !== 'ignore');
    const ouvertes = toutes.filter(x => x.statut !== 'fait'), proposees = suggestions();
    const liste = (faites ? toutes.filter(x => x.statut === 'fait') : ouvertes)
      .sort((a, b) => (a.echeance || '9999').localeCompare(b.echeance || '9999'));
    const libres = liste.filter(x => !dossierDe(x));
    const onglet = (v, t, n) => `<button type="button" class="jg-button ${faites === v ? 'sv-actif' : ''}" aria-pressed="${faites === v}" data-sv-faites="${v ? 1 : ''}">${t} (${n})</button>`;
    return `${titre('Tâches', 'Ce qu’il reste à chercher et à vérifier.', nouveau('dossier', 'Nouveau dossier') + nouveau('tache', 'Nouvelle tâche', '', true))}
      <div class="sv-barre-arbre"><div class="jg-toolbar-group">${onglet(false, 'À faire', ouvertes.length)}${onglet(true, 'Terminées', toutes.filter(x => x.statut === 'fait').length)}</div>${outilsArborescence()}</div>
      <div class="sv-arbre">
        ${tous('dossier').map(d => [d, liste.filter(x => dossierDe(x) === d)]).filter(([, l]) => l.length || !faites)
        .map(([d, l]) => dossier(d, l, [['tache', 'Tâche']])).join('')}
        ${sansDossier('libres','Sans dossier',libres,'',true)}
        ${!faites?sansDossier('suggestions','Suggestions de l’arbre',proposees,'Suggestions automatiques : elles deviennent des tâches seulement lorsque vous les reprenez.'):''}
        ${faites&&!liste.length?vide('Aucune tâche terminée.'):''}
      </div>`;
  }

  function recherches() {
    const dedans = d => V4.suivi.filter(x => dossierDe(x) === d && x.statut !== 'ignore');
    const dossiers = tous('dossier'), seules = tous('piste').filter(x => !dossierDe(x)&&x.statut!=='ignore');
    return `${titre('Dossiers & pistes', 'Une question de recherche par dossier, ses pistes et ses tâches.', nouveau('piste', 'Piste') + nouveau('dossier', 'Nouveau dossier', '', true))}
      <div class="sv-barre-arbre">${outilsArborescence()}</div><div class="sv-arbre">
      ${dossiers.map(d => dossier(d, dedans(d), [['piste', 'Piste'], ['tache', 'Tâche']])).join('')}
      ${sansDossier('libres','Pistes sans dossier',seules,'',true)}
      ${dossiers.length || seules.length ? '' : `<div class="jg-panel sv-suite">${vide('Aucun dossier. Créez-en un pour chaque question à résoudre.')}</div>`}</div>`;
  }

  function fenetre() {
    if (!fiche) return '';
    const x = fiche, neuf = !x.id && !x.source, champ = V4.ecriture ? '' : 'disabled';
    const choix = (liste, choisi) => liste.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(choisi ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('');
    const titreFenetre = neuf ? `${x.genre === 'dossier' ? 'Nouveau' : 'Nouvelle'} ${NOMS[x.genre]}` : NOMS[x.genre].replace(/^./, c => c.toUpperCase());
    return V4ui.fenetre({ titre: titreFenetre, fermer: 'data-sv-fermer', formulaire: 'data-sv-form', corps: `
      <label>Intitulé<input name="titre" maxlength="200" required value="${esc(x.titre)}" ${champ}></label>
      <label>Notes<textarea name="details" rows="4" maxlength="5000" ${champ}>${esc(x.details)}</textarea></label>
      ${x.genre === 'dossier' ? '' : `<label>Dossier<select name="parent" ${champ}>${choix([['', 'Sans dossier'], ...tous('dossier').map(d => [d.id, d.titre])], x.parent_id)}</select></label>`}
      <div class="sv-champ">Personne concernée${V4choix.champ({ choisie: x.personne, identifiant: true, attrs: 'name="personne"', desactive: !V4.ecriture })}</div>
      <label>État<select name="statut" ${champ}>${choix(Object.entries(STATUTS), x.statut)}</select></label>
      ${x.genre === 'tache' ? `<label>Échéance<input type="date" name="echeance" value="${esc(x.echeance)}" ${champ}></label>` : ''}
      ${erreur ? `<p class="pf-erreur" role="alert">${esc(erreur)}</p>` : ''}`,
      actions: `${!neuf && V4.ecriture ? bouton('Supprimer', 'trash-2', 'data-sv-supprimer', 'danger') : ''}${bouton('Fermer', 'x', 'data-sv-fermer')}${V4.ecriture ? bouton('Enregistrer', 'check', 'type="submit"', true) : ''}` });
  }

  /** Une ou plusieurs écritures ; la fenêtre reste ouverte si le serveur refuse. */
  async function ecrire(...elements) {
    menu = null;
    const anciens = new Set(tous('dossier').map(x=>String(x.id)));
    const {erreur:e,avertissement}=await V4api.suivi(elements.length===1?elements[0]:elements);
    erreur=e??avertissement??'';
    if (!e&&!avertissement) {
      for(const d of tous('dossier'))if(!anciens.has(String(d.id)))ouvrirDossier(d.id);
      for(const x of elements) {
        if(x.parent){ouvrirDossier(x.parent);for(const vue of ['tasks','research'])for(const genre of ['piste','tache'])memoriser(`g-${x.parent}-${genre}`,true,vue);}
        else if((x.action==='creer'&&x.genre!=='dossier')||('parent' in x&&x.parent==null))for(const vue of ['tasks','research'])memoriser('libres',true,vue);
      }
      fiche = null;
    }
    redessiner();
  }
  /** La trace qui empêche une suggestion reprise ou supprimée de revenir. */
  const ecarter = p => ({ action: 'creer', genre: 'tache', titre: p.titre, personne: p.personne, statut: 'ignore' });
  /** Change une ligne ; une suggestion devient alors une vraie tâche. */
  function changer(x, valeurs) {
    if (x.id) return ecrire({ action: 'modifier', id: x.id, ...valeurs });
    const { titre: t, personne: p, details, statut } = x;
    return ecrire(ecarter(x.source), { action: 'creer', genre: 'tache', titre: t, personne: p, details, statut, ...valeurs });
  }
  const jeter = x => {
    if (!confirm(`Supprimer « ${x.titre} » ?`)) { menu = null; return redessiner(); }
    return ecrire(x.id ? { action: 'supprimer', id: x.id } : ecarter(x.source));
  };
  const ouvrir = x => { fiche = x; erreur = ''; menu = null; redessiner(); };

  return {
    page: nomPage => { vueCourante = nomPage; return nomPage === 'tasks' ? taches() : recherches(); },
    fenetre,
    ouvrirTache(id){const x=V4.suivi.find(v=>String(v.id)===String(id)&&v.genre==='tache');if(x)ouvrir({...x});},
    fermer() { fiche = null; erreur = ''; menu = null; },
    brancher(app, rendre, aller) {
      redessiner = rendre;
      const basculer = (b, o) => {
        memoriser(b.dataset.svToggle,o); b.setAttribute('aria-expanded',String(o));
        const zone=document.getElementById(b.getAttribute('aria-controls')); if(zone)zone.hidden=!o;
      };
      app.addEventListener('click', e => {
        const b = e.target.closest('button'), d = b?.dataset;
        if (menu && !d?.svMenu && !e.target.closest('.sv-actions')) { menu = null; if (!b) redessiner(); else if(d.svToggle||d.svTout!==undefined){app.querySelector('.sv-actions .mx-pop')?.remove();app.querySelector('.sv-actions [aria-expanded="true"]')?.setAttribute('aria-expanded','false');} }
        if (!b) return;
        if (d.svToggle) { basculer(b,b.getAttribute('aria-expanded')!=='true'); }
        else if (d.svTout !== undefined) { for(const branche of app.querySelectorAll('[data-sv-toggle]'))basculer(branche,d.svTout==='1'); }
        else if (d.svNouveau) {
          if (d.svPage) aller(d.svPage);                  // depuis le menu « Nouveau »
          ouvrir({ genre: d.svNouveau, titre: '', details: '', statut: 'a_faire', parent_id: d.parent || null, personne: null, echeance: null });
        } else if (d.svMenu) { menu = menu === d.svMenu ? null : d.svMenu; redessiner(); }
        else if (d.svOuvrir) ouvrir({ ...trouver(d.svOuvrir) });
        else if (d.svCocher) { const x = trouver(d.svCocher); changer(x, { statut: x.statut === 'fait' ? 'a_faire' : 'fait' }); }
        else if (d.svRanger) changer(trouver(d.svRanger), { parent: d.vers || null });
        else if (d.svJeter) jeter(trouver(d.svJeter));
        else if (d.svFaites !== undefined) { faites = Boolean(d.svFaites); redessiner(); }
        else if (b.hasAttribute('data-sv-fermer')) { fiche = null; redessiner(); }
        else if (b.hasAttribute('data-sv-supprimer')) jeter(fiche);
      });
      app.addEventListener('dragstart', e => { const n = e.target.closest?.('[data-sv-glisser]'); if (!n) return; traine = n.dataset.svGlisser; e.dataTransfer.setData('text/plain', trouver(traine).titre); e.dataTransfer.effectAllowed = 'move'; });
      app.addEventListener('dragend', () => { traine = null; });
      app.addEventListener('dragover', e => { const z = e.target.closest?.('[data-sv-depot]'); if (z && traine) { e.preventDefault(); z.classList.add('mx-survol'); } });
      app.addEventListener('dragleave', e => { const z = e.target.closest?.('[data-sv-depot]'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('mx-survol'); });
      app.addEventListener('drop', e => {
        const z = e.target.closest?.('[data-sv-depot]');
        if (!z || !traine) return;
        e.preventDefault();
        z.classList.remove('mx-survol');
        const x = trouver(traine), vers = z.dataset.svDepot;
        traine = null;
        if (String(dossierDe(x)?.id ?? '') !== vers) { ouvrirDossier(vers); changer(x, { parent: vers || null }); }
      });
      app.addEventListener('submit', e => {
        if (!e.target.matches('[data-sv-form]')) return;
        e.preventDefault();
        const valeurs = Object.fromEntries(new FormData(e.target));
        Object.assign(fiche, valeurs, { parent_id: valeurs.parent || null });   // gardé si le serveur refuse
        const element = { action: fiche.id ? 'modifier' : 'creer', id: fiche.id, genre: fiche.genre, ...valeurs };
        ecrire(...(fiche.source && !fiche.id ? [ecarter(fiche.source), element] : [element]));
      });
    },
  };
})();
