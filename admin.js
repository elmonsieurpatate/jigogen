// Administration : changer le mot d'accès.
(() => {
  const GENERIC = 'Le serveur ne répond pas. Réessaie dans un instant.';
  const form = document.querySelector('#code-form');
  const input = form.elements.access_code;
  const error = form.querySelector('.error');
  const done = form.querySelector('.done');
  const message = document.querySelector('#message');

  async function api(body) {
    const res = await fetch('api/admin.php', body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'genea' },
      body: JSON.stringify(body),
    });
    if (res.status === 401) location.replace('compte.html');
    return { ok: res.ok, status: res.status, data: await res.json() };
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    error.textContent = done.textContent = '';
    try {
      const res = await api({ access_code: input.value });
      if (!res.ok) {
        error.textContent = res.data.error === 'invalid_code' ? '6 caractères minimum.' : GENERIC;
        return;
      }
      input.value = res.data.access_code;
      done.textContent = input.value ? 'Enregistré.' : 'Inscriptions fermées.';
    } catch {
      error.textContent = GENERIC;
    }
  });

  api().then(res => {
    if (res.ok) { input.value = res.data.access_code; form.hidden = false; }
    else message.textContent = res.status === 403 ? "Réservé à l'administrateur." : GENERIC;
  }).catch(() => { message.textContent = GENERIC; });
})();

// Accès de Dot : créer, couper, relire et annuler ses modifications.
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let acces = null;

  async function api(body) {
    const res = await fetch('api/dot-admin.php', body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'genea' },
      body: JSON.stringify(body),
    });
    return { ok: res.ok, data: await res.json() };
  }

  function montrer(d) {
    acces = d.acces;
    $('dot').hidden = false;
    $('dot-etat').textContent = !acces ? 'Aucun accès pour l’instant.'
      : `${acces.enabled ? 'Accès actif' : 'Accès coupé'} · dernière utilisation : ${acces.last_used_at || 'jamais'}`;
    $('dot-generer').textContent = acces ? 'Nouveau mot de passe et nouvelle clé' : 'Créer l’accès';
    $('dot-bascule').hidden = !acces;
    $('dot-bascule').textContent = acces?.enabled ? 'Couper l’accès' : 'Réactiver l’accès';
    if (d.secrets) {
      $('dot-secrets').hidden = false;
      $('dot-secrets').innerHTML = '<p><strong>Copie-les maintenant : ils ne seront plus affichés.</strong></p>' +
        Object.entries({ Adresse: new URL('dot.html', location.href).href, Identifiant: d.secrets.identifiant,
          'Mot de passe': d.secrets.mot_de_passe, 'Clé d’API': d.secrets.cle })
          .map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    }
    $('dot-journal').innerHTML = d.journal.length ? d.journal.map(j => `<li class="${j.annule_at ? 'annule' : ''}">
      <strong>${esc(j.created_at)}${j.annule_at ? ' · annulée' : ''}</strong>
      ${j.resume.split('\n').map(l => `<span>${esc(l)}</span>`).join('')}
      ${j.annule_at ? '' : `<button type="button" class="secondary" data-annuler="${Number(j.id)}">Annuler cette mise à jour</button>`}</li>`).join('')
      : '<li>Aucune.</li>';
  }

  async function agir(body) {
    $('dot-erreur').textContent = '';
    const res = await api(body).catch(() => null);
    if (res?.ok) return montrer(res.data);
    $('dot-erreur').textContent = res?.data.error === 'changed_since'
      ? 'L’arbre a changé depuis : annule d’abord les mises à jour plus récentes, ou restaure la sauvegarde « avant-dot » (menu GEDCOM).'
      : 'Impossible. Réessaie.';
  }

  $('dot-generer').onclick = () => {
    if (!acces || confirm('L’ancien mot de passe et l’ancienne clé ne marcheront plus. Continuer ?')) agir({ action: 'generer' });
  };
  $('dot-bascule').onclick = () => agir({ action: acces.enabled ? 'desactiver' : 'activer' });
  $('dot-journal').onclick = e => {
    const id = e.target.dataset.annuler;
    if (id && confirm('Annuler cette mise à jour de Dot ?')) agir({ action: 'annuler', id: Number(id) });
  };
  api().then(res => res.ok && montrer(res.data)).catch(() => {});
})();
