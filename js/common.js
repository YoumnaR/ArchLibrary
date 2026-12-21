/*
  ArchLibrary: shared code, loaded by every page.
  It creates one object, OB, with the tools the page scripts use:
    - AJAX calls to the PHP API (api/*.php) that exchange JSON
    - the logged-in user and the saved buildings (kept in memory after OB.init())
    - client-side validation (regular expressions that match the PHP rules)
    - search and filters, cards and the topbar
*/
const OB = (() => {
  'use strict';

  const FACETS = ['country', 'century', 'architect', 'style', 'theory'];
  const API = {
    buildings: 'api/buildings.php',
    architects: 'api/architects.php',
    me: 'api/me.php',
    register: 'api/register.php',
    login: 'api/login.php',
    logout: 'api/logout.php',
    saved: 'api/saved.php'
  };

  /* ---------- text helpers ---------- */

  // Makes text safe to put inside HTML (stops data from being read as code).
  const esc = s => String(s).replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

  // 1 -> 1st, 2 -> 2nd, 12 -> 12th
  function ordinal(n) {
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  // 12 -> "12th century"; -5 -> "5th century BC"
  function centuryLabel(c) {
    return c < 0 ? `${ordinal(-c)} century BC` : `${ordinal(c)} century`;
  }

  // "Rome, Italy" (or just "Vatican City")
  const placeOf = b => (b.city === b.country ? b.city : `${b.city}, ${b.country}`);

  /* ---------- AJAX: one function for every call to the PHP API ---------- */

  // Sends a request, reads the JSON answer, and throws an Error if the server answered with a failure.
  // err.status is the HTTP status and err.fields holds per-field messages from server-side validation.
  async function api(path, { method = 'GET', body } = {}) {
    const options = {
      method,
      credentials: 'same-origin',
      headers: { 'Accept': 'application/json', 'X-Requested-With': 'fetch' }
    };
    if (body !== undefined) {
      options.headers['Content-Type'] = 'application/json';
      options.body = JSON.stringify(body);   // serialize the JavaScript object to JSON text
    }
    const res = await fetch(path, options);
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }   // parse the JSON answer
    if (!res.ok) {
      const err = new Error((data && data.error) || 'The server could not complete the request.');
      err.status = res.status;
      err.fields = (data && data.errors) || {};
      throw err;
    }
    return data;
  }

  /* ---------- data from the server (loaded once, then remembered) ---------- */
  let buildingsCache = null;
  let architectsCache = null;

  async function loadBuildings() {
    if (!buildingsCache) buildingsCache = await api(API.buildings);
    return buildingsCache;
  }
  async function loadArchitects() {
    if (!architectsCache) architectsCache = await api(API.architects);
    return architectsCache;
  }
  // These two work after loadArchitects() has finished.
  const architectByName = name => (architectsCache || []).find(a => a.name === name) || null;
  const architectById = id => (architectsCache || []).find(a => a.id === id) || null;

  /* ---------- filters and search ---------- */

  // Always returns a list of text values for a filter, whatever the field type.
  function facetOf(b, key) {
    if (key === 'architect') return b.architects.map(String);
    if (key === 'century') return [String(b.century)];
    return [String(b[key])];
  }

  // The options of one dropdown, built from the buildings.
  function facetOptions(buildings, key) {
    const set = new Set();
    buildings.forEach(b => facetOf(b, key).forEach(v => set.add(v)));
    const values = [...set];
    if (key === 'century') values.sort((a, b) => a - b);
    else values.sort((a, b) => a.localeCompare(b));
    return values.map(v => ({ value: v, label: key === 'century' ? centuryLabel(Number(v)) : v }));
  }

  // Should this building be shown for the current search and filters (f)?
  function matches(b, f) {
    for (const key of FACETS) {
      if (f[key] && !facetOf(b, key).includes(f[key])) return false;
    }
    if (f.q) {
      const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const hay = plain([b.name, b.city, b.country, b.architects.join(' '), b.style, b.theory, b.summary, centuryLabel(b.century)].join(' '));
      return plain(f.q).split(/\s+/).every(term => hay.includes(term));
    }
    return true;
  }

  /* ---------- client-side validation (same rules as api/validation.php) ---------- */
  const RULES = {
    name: /^[\p{L}][\p{L} .'\-]{1,59}$/u,          // 2-60 characters, starts with a letter
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,        // text @ text . at least two letters
    password: /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/    // 8-64 characters, one letter and one number
  };

  function checkName(v) {
    if (!v) return 'Enter your name.';
    return RULES.name.test(v) ? '' : 'Use 2 to 60 letters. Spaces, dots, apostrophes and hyphens are allowed.';
  }
  function checkEmail(v) {
    if (!v) return 'Enter your email address.';
    return (v.length <= 120 && RULES.email.test(v)) ? '' : 'Enter a valid email address, for example name@example.com.';
  }
  function checkPassword(v) {
    if (!v) return 'Enter a password.';
    return RULES.password.test(v) ? '' : 'Use 8 to 64 characters with at least one letter and one number.';
  }

  // Each returns an object with one message per wrong field ({} when everything is fine).
  function validateSignup(values) {
    const errors = {};
    const name = checkName(values.name.trim());
    const email = checkEmail(values.email.trim());
    const password = checkPassword(values.password);
    if (name) errors.name = name;
    if (email) errors.email = email;
    if (password) errors.password = password;
    return errors;
  }
  function validateLogin(values) {
    const errors = {};
    const email = checkEmail(values.email.trim());
    if (email) errors.email = email;
    if (!values.password) errors.password = 'Enter your password.';
    return errors;
  }

  // Shows (or clears) the message under each field of a form.
  function showFieldErrors(form, errors) {
    ['name', 'email', 'password'].forEach(field => {
      const input = form.elements[field];
      const msg = document.getElementById(field + '-error');
      if (!input || !msg) return;
      const text = errors[field] || '';
      msg.textContent = text;
      if (text) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    });
  }

  /* ---------- the logged-in user and saved buildings ---------- */
  let user = null;
  let savedList = [];
  let ready = null;

  // Asks the server who is logged in. Every page script calls this first and waits for it.
  function init() {
    if (!ready) {
      ready = api(API.me)
        .then(d => { user = d.user; savedList = d.saved || []; })
        .catch(() => { user = null; savedList = []; });
    }
    return ready;
  }

  const currentUser = () => user;
  const savedIds = () => savedList.slice();
  const isSaved = id => savedList.includes(id);

  // Turns a failed request into the { ok, error, fields } shape the forms use.
  const failure = err => ({ ok: false, error: err.message, fields: err.fields || {} });

  async function signUp(values) {
    try {
      const d = await api(API.register, { method: 'POST', body: values });
      user = d.user; savedList = d.saved || [];
      return { ok: true };
    } catch (err) { return failure(err); }
  }

  async function login(values) {
    try {
      const d = await api(API.login, { method: 'POST', body: values });
      user = d.user; savedList = d.saved || [];
      return { ok: true };
    } catch (err) { return failure(err); }
  }

  async function logout() {
    try { await api(API.logout, { method: 'POST' }); } catch (err) { /* already logged out */ }
    user = null; savedList = [];
  }

  // Saves a building, or removes it if it was saved.
  // Returns true (now saved), false (now removed) or null (nobody is logged in).
  async function toggleSave(id) {
    if (!user) return null;
    try {
      const d = await api(API.saved, { method: 'POST', body: { building_id: id } });
      savedList = d.ids;
      return d.saved;
    } catch (err) {
      if (err.status === 401) { user = null; savedList = []; return null; }
      throw err;
    }
  }

  // Only plain page names are allowed as the "next" page after logging in.
  function safeNext(next) {
    return /^[a-z0-9-]+\.html(\?[^#\s]*)?$/i.test(next || '') ? next : 'account.html';
  }
  // Sends the visitor to the login page and remembers where they were.
  function goLogin() {
    const here = location.pathname.split('/').pop() + location.search;
    location.href = 'login.html?next=' + encodeURIComponent(here);
  }

  /* ---------- pictures ---------- */
  const TINTS = ['#E4D6BF', '#DCCFB6', '#E8D9C3', '#D8D2BC', '#E1D3C4'];
  // One parchment shade per style, used as the background behind a picture.
  function tintFor(style) {
    let h = 0;
    for (const ch of String(style)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return TINTS[h % TINTS.length];
  }

  // Puts the building's photo (the "image" field) in a container.
  // If there is no photo, or the file is missing, the container stays empty.
  function renderArt(el, b, label) {
    el.replaceChildren();
    if (!b.image) return;
    const img = new Image();
    img.alt = label ? 'Photo of ' + label : '';
    img.decoding = 'async';
    img.addEventListener('error', () => img.remove(), { once: true });
    img.src = b.image;
    el.appendChild(img);
  }

  /* ---------- cards ---------- */

  // Makes one card by copying <template id="card-template"> and filling it in.
  function createCard(b, { onToggle } = {}) {
    const node = document.getElementById('card-template').content.firstElementChild.cloneNode(true);
    node.querySelector('.card-link').href = 'building.html?id=' + encodeURIComponent(b.id);
    const art = node.querySelector('.card-art');
    art.style.setProperty('--tint', tintFor(b.style));
    renderArt(art, b, '');
    node.querySelector('.card-title').textContent = b.name;
    node.querySelector('.card-place').textContent = placeOf(b);
    node.querySelector('.card-century').textContent = centuryLabel(b.century);
    node.querySelector('.card-style').textContent = b.style;

    const btn = node.querySelector('.save-btn');
    function paint(saved) {
      btn.setAttribute('aria-pressed', String(saved));
      const label = saved ? `Remove ${b.name} from saved` : `Save ${b.name}`;
      btn.setAttribute('aria-label', label);
      btn.title = label;
    }
    paint(isSaved(b.id));
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const saved = await toggleSave(b.id);
        if (saved === null) { goLogin(); return; }
        paint(saved);
        if (onToggle) onToggle(b, saved, node);
      } catch (err) {
        paint(isSaved(b.id));           // the server refused: show the real state
      } finally {
        btn.disabled = false;
      }
    });
    return node;
  }

  /* ---------- topbar ---------- */

  // Call after OB.init(). Shows Account instead of Log in, marks the current page, and wires the search box.
  function initTopbar({ onSearch } = {}) {
    const account = document.getElementById('account-link');
    const signup = document.getElementById('signup-link');
    if (user) {
      account.textContent = 'Account';
      account.href = 'account.html';
      if (signup) signup.hidden = true;
    }
    const page = location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav a').forEach(a => {
      if (a.getAttribute('href') === page) a.setAttribute('aria-current', 'page');
    });

    const form = document.getElementById('search-form');
    const input = document.getElementById('search-input');
    form.addEventListener('submit', e => {
      e.preventDefault();
      const q = input.value.trim();
      if (onSearch) onSearch(q);
      else location.href = 'index.html' + (q ? '?q=' + encodeURIComponent(q) : '');
    });
    if (onSearch) input.addEventListener('input', () => onSearch(input.value.trim()));
    return input;
  }

  return {
    FACETS, esc, centuryLabel, placeOf,
    init, loadBuildings, loadArchitects, architectByName, architectById,
    facetOptions, matches,
    validateSignup, validateLogin, showFieldErrors,
    currentUser, signUp, login, logout, safeNext, goLogin,
    isSaved, toggleSave, savedIds,
    renderArt, tintFor, createCard, initTopbar
  };
})();
