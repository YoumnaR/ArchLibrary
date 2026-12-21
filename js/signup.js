/* Sign up page */
(function () {
  const next = new URLSearchParams(location.search).get('next');
  const form = document.getElementById('signup-form');
  const error = document.getElementById('error');

  // The submit handler is attached at once, so a fast click can never send the form the old way.
  form.addEventListener('submit', async e => {
    e.preventDefault();
    error.textContent = '';
    const values = {
      name: form.elements.name.value,
      email: form.elements.email.value,
      password: form.elements.password.value
    };

    // 1. client-side validation (JavaScript and regular expressions)
    const problems = OB.validateSignup(values);
    OB.showFieldErrors(form, problems);
    if (Object.keys(problems).length) return;

    // 2. send to the server, which validates again (PHP) and creates the account
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    const res = await OB.signUp({ name: values.name.trim(), email: values.email.trim(), password: values.password });
    if (res.ok) {
      location.href = OB.safeNext(next);
    } else {
      OB.showFieldErrors(form, res.fields);
      if (!Object.keys(res.fields).length) error.textContent = res.error;
      submit.disabled = false;
    }
  });

  OB.init().then(() => {
    OB.initTopbar();
    if (OB.currentUser()) { location.replace(OB.safeNext(next)); return; }
    if (next) document.getElementById('login-alt').href = 'login.html?next=' + encodeURIComponent(next);
  });
})();
