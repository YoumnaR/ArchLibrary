/* Login page */
(function () {
  const next = new URLSearchParams(location.search).get('next');
  const form = document.getElementById('login-form');
  const error = document.getElementById('error');

  // The submit handler is attached at once, so a fast click can never send the form the old way.
  form.addEventListener('submit', async e => {
    e.preventDefault();
    error.textContent = '';
    const values = { email: form.elements.email.value, password: form.elements.password.value };

    // 1. client-side validation (JavaScript and regular expressions)
    const problems = OB.validateLogin(values);
    OB.showFieldErrors(form, problems);
    if (Object.keys(problems).length) return;

    // 2. send to the server, which validates again (PHP) and checks the password
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    const res = await OB.login({ email: values.email.trim(), password: values.password });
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
    // someone who is already logged in does not need this page
    if (OB.currentUser()) { location.replace(OB.safeNext(next)); return; }
    // keep the page the visitor wanted when they choose "Create an account"
    if (next) document.getElementById('signup-alt').href = 'signup.html?next=' + encodeURIComponent(next);
  });
})();
