/* Les pages « Tâches » et « Dossiers & pistes », avec les composants de la maquette. */
window.V4suivi = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const I = n => `<span class="jg-icon"><i data-lucide="${n}" aria-hidden="true"></i></span>`;
  const STATUTS = { a_faire: 'À faire', en_cours: 'En cours', fait: 'Terminé' };
  const TEINTES = { a_faire: 'orange', en_cours: 'purple', fait: 'green' };
  const NOMS = { dossier: 'dossier de recherche', piste: 'piste', tache: 'tâche' };
  let fiche = null, erreur = '', faites = false, redessiner = () => {};

  const nom = i => `${V4.personnes[i].first} ${V4.personnes[i].last}`.trim();
  const place = id => V4.ids.indexOf(id);
  const personne = id => (place(id) >= 0 ? nom(place(id)) : '');
  const tous = genre => V4.suivi.filter(x => x.genre === genre);
  const un = id => V4.suivi.find(x => String(x.id) === String(id));
  const jour = d => new Date(`${d}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const bouton = (texte, icone, attrs, fort = false) => `<button type="button" class="${fort ? 'jg-primary' : 'jg-button'}" ${attrs}>${I(icone)}${texte}</button>`;
  const nouveau = (genre, texte, parent = '', fort = false) => (V4.ecriture ? bouton(texte, 'plus', `data-sv-nouveau="${genre}" data-parent="${parent}"`, fort) : '');
  const titre = (t, sous, actions) => `<div class="jg-titlebar"><div><div class="jg-pagetitle">${t}</div><div class="jg-caption">${sous}</div></div><div class="jg-toolbar-group">${actions}</div></div>`;
  const vide = t => `<div class="jg-empty">${t}</div>`;

  /** Une ligne : la coche d'une tâche ou d'une piste, son titre, ses repères et son état. */
  function ligne(x, avecDossier = true) {
    const retard = x.echeance && x.statut !== 'fait' && x.echeance < new Date().toISOString().slice(0, 10);
    const reperes = [avecDossier && x.parent_id && un(x.parent_id)?.titre, x.echeance && `${retard ? 'En retard · ' : ''}${jour(x.echeance)}`, x.details?.split('\n')[0]].filter(Boolean);
    const i = place(x.personne);
    return `<div class="sv-ligne ${x.statut === 'fait' ? 'faite' : ''}">
      <button type="button" class="sv-coche" role="checkbox" aria-checked="${x.statut === 'fait'}" aria-label="Terminé : ${esc(x.titre)}" data-sv-cocher="${x.id}" ${V4.ecriture ? '' : 'disabled'}>${x.statut === 'fait' ? I('check') : ''}</button>
      <button type="button" class="sv-texte" data-sv-ouvrir="${x.id}"><b>${esc(x.titre)}</b>${reperes.length ? `<small class="${retard ? 'retard' : ''}">${esc(reperes.join(' · '))}</small>` : ''}</button>
      ${i >= 0 ? `<button type="button" class="sv-personne" data-person="${i}">${I('user')}<span>${esc(nom(i))}</span></button>` : ''}
      <span class="jg-status ${TEINTES[x.statut]}">${x.genre === 'piste' ? 'Piste · ' : ''}${STATUTS[x.statut]}</span></div>`;
  }

  function taches() {
    const toutes = tous('tache'), ouvertes = toutes.filter(x => x.statut !== 'fait');
    const liste = (faites ? toutes.filter(x => x.statut === 'fait') : ouvertes)
      .sort((a, b) => (a.echeance || '9999').localeCompare(b.echeance || '9999') || a.id - b.id);
    const deja = new Set(toutes.map(x => `${x.titre}|${x.personne}`));
    const propositions = V4.propositions.filter(p => !deja.has(`${p.titre}|${p.personne}`));
    const onglet = (v, t, n) => `<button type="button" class="jg-button ${faites === v ? 'sv-actif' : ''}" aria-pressed="${faites === v}" data-sv-faites="${v ? 1 : ''}">${t} (${n})</button>`;
    return `${titre('Tâches', 'Ce qu’il reste à chercher et à vérifier.', nouveau('tache', 'Nouvelle tâche', '', true))}
      <div class="jg-panel"><div class="jg-toolbar"><div class="jg-toolbar-group">${onglet(false, 'À faire', ouvertes.length)}${onglet(true, 'Terminées', toutes.length - ouvertes.length)}</div></div>
      ${liste.map(x => ligne(x)).join('') || vide(faites ? 'Aucune tâche terminée.' : 'Aucune tâche. Créez-en une, ou reprenez une suggestion.')}</div>
      ${propositions.length ? `<div class="jg-panel sv-suite"><div class="jg-panel-title">Suggestions de l’arbre</div>${propositions.map(p => `<div class="sv-ligne">
        <button type="button" class="sv-texte" data-person="${place(p.personne)}"><b>${esc(p.titre)}</b><small>${esc(p.qui)}</small></button>
        ${V4.ecriture ? bouton('Ajouter', 'plus', `data-sv-reprendre="${V4.propositions.indexOf(p)}"`) : ''}</div>`).join('')}</div>` : ''}`;
  }

  function recherches() {
    const dossiers = tous('dossier'), seules = tous('piste').filter(x => !x.parent_id);
    const carte = d => {
      const dedans = V4.suivi.filter(x => String(x.parent_id) === String(d.id));
      const restent = dedans.filter(x => x.statut !== 'fait').length;
      return `<div class="jg-panel sv-suite"><div class="sv-tete">
        <button type="button" class="sv-texte" data-sv-ouvrir="${d.id}"><b>${I('folder-search')} ${esc(d.titre)}</b><small>${esc([personne(d.personne), `${restent} à faire sur ${dedans.length}`].filter(Boolean).join(' · '))}</small></button>
        <span class="jg-status ${TEINTES[d.statut]}">${STATUTS[d.statut]}</span></div>
        ${d.details ? `<p class="sv-details">${esc(d.details)}</p>` : ''}
        ${dedans.map(x => ligne(x, false)).join('')}
        ${V4.ecriture ? `<div class="sv-pied">${nouveau('piste', 'Piste', d.id)}${nouveau('tache', 'Tâche', d.id)}</div>` : ''}</div>`;
    };
    return `${titre('Dossiers & pistes', 'Une question de recherche par dossier, ses pistes et ses tâches.', nouveau('piste', 'Piste') + nouveau('dossier', 'Nouveau dossier', '', true))}
      ${dossiers.map(carte).join('')}
      ${seules.length ? `<div class="jg-panel sv-suite"><div class="jg-panel-title">Pistes sans dossier</div>${seules.map(x => ligne(x)).join('')}</div>` : ''}
      ${dossiers.length || seules.length ? '' : `<div class="jg-panel">${vide('Aucun dossier. Créez-en un pour chaque question à résoudre.')}</div>`}`;
  }

  function fenetre() {
    if (!fiche) return '';
    const x = fiche, neuf = !x.id, champ = V4.ecriture ? '' : 'disabled';
    const choix = (liste, choisi) => liste.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(choisi ?? '') ? 'selected' : ''}>${esc(t)}</option>`).join('');
    const gens = V4.ids.map((id, i) => [id, nom(i)]).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
    const titreFenetre = neuf ? `${x.genre === 'dossier' ? 'Nouveau' : 'Nouvelle'} ${NOMS[x.genre]}` : NOMS[x.genre].replace(/^./, c => c.toUpperCase());
    return `<div class="jg-modal-back sv-voile"><form class="jg-modal" data-sv-form><h3>${titreFenetre}</h3>
      <label>Intitulé<input name="titre" maxlength="200" required value="${esc(x.titre)}" ${champ}></label>
      <label>Notes<textarea name="details" rows="4" maxlength="5000" ${champ}>${esc(x.details)}</textarea></label>
      ${x.genre === 'dossier' ? '' : `<label>Dossier<select name="parent" ${champ}>${choix([['', 'Sans dossier'], ...tous('dossier').map(d => [d.id, d.titre])], x.parent_id)}</select></label>`}
      <label>Personne concernée<select name="personne" ${champ}>${choix([['', 'Aucune'], ...gens], x.personne)}</select></label>
      <label>État<select name="statut" ${champ}>${choix(Object.entries(STATUTS), x.statut)}</select></label>
      ${x.genre === 'tache' ? `<label>Échéance<input type="date" name="echeance" value="${esc(x.echeance)}" ${champ}></label>` : ''}
      ${erreur ? `<p class="pf-erreur" role="alert">${esc(erreur)}</p>` : ''}
      <div class="jg-modal-actions">${!neuf && V4.ecriture ? bouton('Supprimer', 'trash-2', 'data-sv-supprimer') : ''}<span class="sv-espace"></span>${bouton('Fermer', 'x', 'data-sv-fermer')}${V4.ecriture ? `<button type="submit" class="jg-primary">${I('check')}Enregistrer</button>` : ''}</div></form></div>`;
  }

  async function ecrire(element) {
    const { erreur: e } = await V4api.suivi(element);
    erreur = e ?? '';
    if (!e) fiche = null;
    redessiner();
  }
  const ouvrir = x => { fiche = x; erreur = ''; redessiner(); };

  return {
    page: nomPage => (nomPage === 'tasks' ? taches() : recherches()),
    fenetre,
    fermer() { fiche = null; erreur = ''; },
    brancher(app, rendre, aller) {
      redessiner = rendre;
      app.addEventListener('click', e => {
        const b = e.target.closest('button'), d = b?.dataset;
        if (!b) return;
        if (d.svNouveau) {
          if (d.svPage) aller(d.svPage);                  // depuis le menu « Nouveau »
          ouvrir({ genre: d.svNouveau, titre: '', details: '', statut: 'a_faire', parent_id: d.parent || null, personne: null, echeance: null });
        } else if (d.svOuvrir) ouvrir({ ...un(d.svOuvrir) });
        else if (d.svCocher) { const x = un(d.svCocher); ecrire({ action: 'modifier', id: x.id, statut: x.statut === 'fait' ? 'a_faire' : 'fait' }); }
        else if (d.svReprendre) { const p = V4.propositions[d.svReprendre]; ecrire({ action: 'creer', genre: 'tache', titre: p.titre, personne: p.personne }); }
        else if (d.svFaites !== undefined) { faites = Boolean(d.svFaites); redessiner(); }
        else if (b.hasAttribute('data-sv-fermer')) { fiche = null; redessiner(); }
        else if (b.hasAttribute('data-sv-supprimer') && confirm('Mettre à la corbeille ?')) ecrire({ action: 'supprimer', id: fiche.id });
      });
      app.addEventListener('submit', e => {
        if (!e.target.matches('[data-sv-form]')) return;
        e.preventDefault();
        const valeurs = Object.fromEntries(new FormData(e.target));
        Object.assign(fiche, valeurs, { parent_id: valeurs.parent || null });   // gardé si le serveur refuse
        ecrire({ action: fiche.id ? 'modifier' : 'creer', id: fiche.id, genre: fiche.genre, ...valeurs });
      });
    },
  };
})();
