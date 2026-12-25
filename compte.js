// Écran de compte : connexion, inscription, déconnexion, suppression.
(() => {
  const MESSAGES = {
    bad_credentials:   'E-mail ou mot de passe incorrect.',
    bad_access_code:   "Le mot d'accès n'est pas le bon.",
    email_taken:       'Un compte existe déjà avec cette adresse.',
    invalid_email:     "Cette adresse e-mail n'est pas valide.",
    invalid_password:  'Mot de passe : 10 caractères minimum (72 maximum).',
    bad_password:      'Mot de passe incorrect.',
    too_many_attempts: 'Trop de tentatives. Réessaie dans une heure.',
  };
  const GENERIC = 'Le serveur ne répond pas. Réessaie dans un instant.';

  const $ = sel => document.querySelector(sel);
  const form = $('#auth-form');
  let registering = false;

  // Réponse de l'API : { ok, status, data }. Sans corps = GET, sinon POST.
  async function api(endpoint, body) {
    const res = await fetch(`api/${endpoint}.php`, body === undefined ? {} : {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'genea' },
      body: JSON.stringify(body),
    });
    return { ok: res.ok, status: res.status, data: await res.json() };
  }

  function show(email, admin) {
    $('#admin-link').hidden = !(email && admin);
    $('#guest').hidden = !!email;
    $('#member').hidden = !email;
    $('#email').textContent = email || '';
  }

  function setMode(register) {
    registering = register;
    $('#tab-login').setAttribute('aria-pressed', String(!register));
    $('#tab-register').setAttribute('aria-pressed', String(register));
    for (const el of document.querySelectorAll('.register-only')) el.hidden = !register;
    form.elements.access_code.required = register;
    form.elements.password.autocomplete = register ? 'new-password' : 'current-password';
    form.querySelector('[type=submit]').textContent = register ? 'Créer mon compte' : 'Se connecter';
    form.querySelector('.error').textContent = '';
  }

  // Envoie un formulaire ; le bouton reste grisé le temps de la réponse.
  function onSubmit(target, endpoint, done) {
    target.addEventListener('submit', async e => {
      e.preventDefault();
      const button = target.querySelector('[type=submit]');
      const error = target.querySelector('.error');
      button.disabled = true;
      error.textContent = '';
      try {
        const res = await api(endpoint(), Object.fromEntries(new FormData(target)));
        if (res.ok) { target.reset(); done(res.data); }
        else if (res.data.error === 'not_logged_in') show(null);
        else error.textContent = MESSAGES[res.data.error] || GENERIC;
      } catch {
        error.textContent = GENERIC;
      }
      button.disabled = false;
    });
  }

  $('#tab-login').onclick = () => setMode(false);
  $('#tab-register').onclick = () => setMode(true);

  $('.reveal').onclick = e => {
    const input = form.elements.password;
    const hidden = input.type === 'password';
    input.type = hidden ? 'text' : 'password';
    e.target.textContent = hidden ? 'Cacher' : 'Voir';
  };

  onSubmit(form, () => registering ? 'register' : 'login', data => show(data.email, data.admin));
  onSubmit($('#delete-form'), () => 'delete-account', () => {
    $('details').open = false;
    setMode(false);
    show(null);
  });

  $('#logout').onclick = async () => {
    try { if ((await api('logout', {})).ok) show(null); } catch { /* on reste connecté */ }
  };

  api('me')
    .then(res => {
      if (res.ok) show(res.data.email, res.data.admin);
      else if (res.status === 401) show(null);
      else throw new Error(res.data.error);
    })
    .catch(() => { $('#offline').textContent = GENERIC; $('#offline').hidden = false; });
})();
