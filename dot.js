// Page de l'assistant : la même API (api/dot.php) que l'accès direct.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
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
      JigoUI.button(`type="button" class="bouton doux" data-id="${esc(p.id)}"`,`${esc(p.prenom)} ${esc(p.nom)} · ${esc(p['naissance.date'] || '?')} · ${esc(p.id)}`)).join('');
  };
  $('resultats').onclick = async e => {
    const id = e.target.dataset.id;
    if (!id) return;
    afficher('fiche', JSON.stringify(await lire({ action: 'fiche', id }), null, 2));
    $('depot').elements.cible.value = id;
  };

  let verification=null;
  const mutationId=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
  $('maj').onsubmit = async e => {
    e.preventDefault();
    let operations;
    try {
      operations = JSON.parse(e.target.elements.operations.value);
    } catch (err) {
      return afficher('maj-resultat', `JSON illisible : ${err.message}`);
    }
    const essai = e.submitter.value === 'verifier';
    const empreinte=JSON.stringify(operations);
    if(!essai&&(!verification||verification.empreinte!==empreinte))return afficher('maj-resultat','Vérifiez d’abord cette liste exacte avant de l’appliquer.');
    const res = await envoyer({ operations, verifier:essai, ...(essai?{}:{version:verification.version,mutation:verification.mutation}) });
    const d = res.data;
    if(essai)verification=res.ok?{empreinte,version:d.version,mutation:mutationId()}:null;
    else if(res.ok)verification=null;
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
