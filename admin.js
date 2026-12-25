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
