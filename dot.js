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
    form.querySelector('.error').textContent = res.ok ? '' : res.data.message || 'Trop de tentatives : réessaie dans une heure.';
    if (res.ok) { form.reset(); ouvrir(); }
  };

  $('recherche').onsubmit = async e => {
    e.preventDefault();
    const d = await lire({ action: 'personnes', q: e.target.elements.q.value });
    $('fiche').hidden = true;
    $('resultats').innerHTML = `<p>${Number(d.total)} résultat(s)</p>` + (d.personnes || []).slice(0, 40).map(p =>
      `<button type="button" class="secondary" data-id="${esc(p.id)}">${esc(p.prenom)} ${esc(p.nom)} · ${esc(p['naissance.date'] || '?')} · ${esc(p.id)}</button>`).join('');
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

  $('depot').onsubmit = async e => {
    e.preventDefault();
    const form = e.target;
    const res = await envoyer(new FormData(form));
    afficher('depot-resultat', res.ok ? `ENREGISTRÉ\n${res.data.resume.join('\n')}\nMédia ${res.data.media}`
      : `REFUSÉ\n${res.data.message || res.data.error}`);
    if (res.ok) { form.reset(); ouvrir(); }
  };

  $('sortir').onclick = async () => { await envoyer({ action: 'deconnexion' }); porte(true); };

  ouvrir();
})();
