import { bouton, carte, champ, esc, formulaireUI, liste as listeUI, zoneTexte } from './js/components/ui/composants.js';

document.getElementById('assistant').innerHTML = `
  ${carte(`
    ${formulaireUI(`
      ${champ('identifiant', `Identifiant`, '', `required autocomplete="username" autocapitalize="none"`)}
      ${champ('mot_de_passe', `Mot de passe`, '', `type="password" required autocomplete="current-password"`)}
      <p class="erreur" role="alert"></p>
      ${bouton(`Se connecter`, { genre: '', attrs: `type="submit"` })}
    `, 'id="connexion"')}
  `, { classe: 'carte-corps', attrs: 'id="porte" hidden' })}

  <div id="atelier" hidden>
    ${carte(`
      <h2>1. Chercher</h2>
      <p id="etat"></p>
      ${formulaireUI(`
        ${champ('q', `Nom, prénom, lieu ou année`, '', `autocomplete="off"`)}
        ${bouton(`Chercher`, { genre: 'doux', attrs: `type="submit"` })}
      `, 'id="recherche"')}
      <div class="resultats" id="resultats"></div>
      <pre id="fiche" hidden></pre>
      <p><a href="api/dot.php?action=export" download>Télécharger tout l'arbre (.ged)</a></p>
    `, { classe: 'carte-corps', attrs: '' })}

    ${carte(`
      <h2>2. Mettre à jour les fiches</h2>
      <p>Une liste d'opérations JSON (format : README_DOT.md). Vérifier n'enregistre rien.</p>
      ${formulaireUI(`
        ${zoneTexte('operations', `Opérations`, '', `rows="12" spellcheck="false" placeholder='[{"op":"personne.modifier","id":"@I1@","champs":{"profession":"Sabotier"}}]'`)}
        ${bouton(`Vérifier`, { genre: 'doux', attrs: `type="submit" value="verifier"` })}
        ${bouton(`Appliquer`, { genre: '', attrs: `type="submit" value="appliquer"` })}
      `, 'id="maj"')}
      <pre id="maj-resultat" role="status" hidden></pre>
    `, { classe: 'carte-corps', attrs: '' })}

    ${carte(`
      <h2>3. Envoyer un scan, une photo ou un PDF</h2>
      ${formulaireUI(`
        ${champ('cible', `Identifiant de la fiche (@I…@, @F…@), de l'acte (@S…@) ou d'une note (note:12)`, '', `required autocomplete="off"`)}
        ${champ('titre', `Titre`, '', `maxlength="250"`)}
        ${zoneTexte('description', `Description ou transcription`, '', `rows="3"`)}
        ${champ('file', `Fichier (10 Mo au plus)`, '', `type="file" accept="image/*,application/pdf" required`)}
        ${bouton(`Envoyer`, { genre: '', attrs: `type="submit"` })}
      `, 'id="depot"')}
      <pre id="depot-resultat" role="status" hidden></pre>
    `, { classe: 'carte-corps', attrs: '' })}

    ${carte(`
      <h2>4. Notes de recherche</h2>
      <pre id="notes-liste"></pre>
      ${formulaireUI(`
        ${listeUI('id', `Note ou dossier`, [])}
        ${listeUI('parent', `Ranger dans (à la création)`, [])}
        ${champ('titre', `Titre`, '', `maxlength="200"`)}
        ${zoneTexte('texte', `Texte`, '', `rows="8"`)}
        ${bouton(`Créer la note`, { genre: '', attrs: `type="submit" value="creer"` })}
        ${bouton(`Créer un dossier`, { genre: 'doux', attrs: `type="submit" value="dossier"` })}
        ${bouton(`Ajouter le texte à la note choisie`, { genre: 'doux', attrs: `type="submit" value="ajouter"` })}
      `, 'id="note"')}
      <pre id="note-resultat" role="status" hidden></pre>
    `, { classe: 'carte-corps', attrs: '' })}

    ${carte(`
      <h2>5. Historique</h2>
      <ul class="journal" id="journal"></ul>
      ${bouton(`Se déconnecter`, { genre: 'doux', attrs: `type="button" id="sortir"` })}
    `, { classe: 'carte-corps', attrs: '' })}
  </div>
`;

// Page de l'assistant : la même API (api/dot.php) que l'accès direct.
(() => {
  const $ = id => document.getElementById(id);
  const API = 'api/dot.php';

  async function lire(params) {
    const res = await fetch(`${API}?${new URLSearchParams(params)}`);
    if (res.status === 401) porte(true);
    return res.json();
  }
  async function envoyer(corps) {
    const formulaire = corps instanceof FormData;
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'X-Requested-With': 'genea', ...(formulaire ? {} : { 'Content-Type': 'application/json' }) },
      body: formulaire ? corps : JSON.stringify(corps),
    });
    return { ok: res.ok, data: await res.json().catch(() => ({ message: `Erreur ${res.status}` })) };
  }

  function porte(fermee) {
    $('porte').hidden = !fermee;
    $('atelier').hidden = fermee;
  }

  async function ouvrir() {
    const res = await fetch(API);
    porte(res.status === 401);
    if (res.status === 401) return;
    const d = await res.json();
    $('etat').textContent = d.message || `${d.personnes} personnes · ${d.familles} familles · ${d.sources} sources`;
    historique();
    listerNotes();
  }

  async function listerNotes() {
    const notes = (await lire({ action: 'notes' })).notes || [];
    $('notes-liste').textContent = notes.map(n => `${n.dossier === 1 ? '📁' : n.dossier === 2 ? '📎' : '📝'} note:${n.id} · ${n.titre}${n.parent_id ? ` (dans note:${n.parent_id})` : ''}`).join('\n') || 'Aucune note.';
    const options = (liste, vide) => `<option value="">${vide}</option>` + liste.map(n => `<option value="${Number(n.id)}">${esc(n.titre)} (note:${Number(n.id)})</option>`).join('');
    const f = $('note').elements;
    f.id.innerHTML = options(notes.filter(n => n.dossier === 0), '—');
    f.parent.innerHTML = options(notes.filter(n => n.dossier === 1), 'Racine');
  }

  async function historique() {
    const d = await lire({ action: 'historique' });
    $('journal').innerHTML = (d.historique || []).map(j => `<li class="${j.annule_at ? 'annule' : ''}">
      <strong>n° ${Number(j.id)} · ${esc(j.created_at)}${j.annule_at ? ' · annulée' : ''}</strong>
      ${j.resume.map(l => `<span>${esc(l)}</span>`).join('')}</li>`).join('') || '<li>Aucune modification.</li>';
  }

  const afficher = (id, texte) => { $(id).hidden = false; $(id).textContent = texte; };

  $('connexion').onsubmit = async e => {
    e.preventDefault();
    const form = e.target;
    const res = await envoyer({ action: 'connexion', ...Object.fromEntries(new FormData(form)) });
    form.querySelector('.erreur').textContent = res.ok ? '' : res.data.message || 'Trop de tentatives : réessaie dans une heure.';
    if (res.ok) { form.reset(); ouvrir(); }
  };

  $('recherche').onsubmit = async e => {
    e.preventDefault();
    const d = await lire({ action: 'personnes', q: e.target.elements.q.value });
    $('fiche').hidden = true;
    $('resultats').innerHTML = `<p>${Number(d.total)} résultat(s)</p>` + (d.personnes || []).slice(0, 40).map(p =>
      bouton(`${esc(p.prenom)} ${esc(p.nom)} · ${esc(p['naissance.date'] || '?')} · ${esc(p.id)}`, { genre: 'doux', attrs: `type="button" data-id="${esc(p.id)}"` })).join('');
  };
  $('resultats').onclick = async e => {
    const id = e.target.dataset.id;
    if (!id) return;
    afficher('fiche', JSON.stringify(await lire({ action: 'fiche', id }), null, 2));
    $('depot').elements.cible.value = id;
  };

  $('maj').onsubmit = async e => {
    e.preventDefault();
    let operations;
    try {
      operations = JSON.parse(e.target.elements.operations.value);
    } catch (err) {
      return afficher('maj-resultat', `JSON illisible : ${err.message}`);
    }
    const essai = e.submitter.value === 'verifier';
    const res = await envoyer({ operations, verifier: essai });
    const d = res.data;
    afficher('maj-resultat', !res.ok ? `REFUSÉ, rien n’est enregistré.\n${d.message || d.error}`
      : `${d.enregistre ? `ENREGISTRÉ (historique n° ${d.journal})` : essai ? 'VÉRIFICATION : rien n’est enregistré' : 'Rien à changer'}\n${d.resume.join('\n')}${d.ids ? `\nIdentifiants : ${JSON.stringify(d.ids)}` : ''}`);
    if (d.enregistre) ouvrir();
  };

  $('note').elements.id.onchange = async e => {
    if (!e.target.value) return;
    const d = await lire({ action: 'note', id: e.target.value });
    afficher('note-resultat', `${d.note.titre}\n\n${d.note.contenu}`);
    $('depot').elements.cible.value = `note:${d.note.id}`;
  };
  $('note').onsubmit = async e => {
    e.preventDefault();
    const f = e.target.elements, quoi = e.submitter.value;
    const note = quoi === 'ajouter' ? { action: 'ajouter', id: f.id.value, texte: f.texte.value }
      : { action: 'creer', dossier: quoi === 'dossier', parent: f.parent.value || null, titre: f.titre.value, texte: f.texte.value };
    const res = await envoyer({ note });
    afficher('note-resultat', res.ok ? `ENREGISTRÉ : note:${res.data.note.id} · ${res.data.note.titre}` : `REFUSÉ\n${res.data.message || res.data.error}`);
    if (res.ok) { f.titre.value = f.texte.value = ''; listerNotes(); }
  };

  $('depot').onsubmit = async e => {
    e.preventDefault();
    const form = e.target;
    const res = await envoyer(new FormData(form));
    afficher('depot-resultat', res.ok ? (res.data.note ? `ENREGISTRÉ dans la note « ${res.data.note.titre} »` : `ENREGISTRÉ\n${res.data.resume.join('\n')}\nMédia ${res.data.media}`)
      : `REFUSÉ\n${res.data.message || res.data.error}`);
    if (res.ok) { form.reset(); ouvrir(); }
  };

  $('sortir').onclick = async () => { await envoyer({ action: 'deconnexion' }); porte(true); };

  ouvrir();
})();
