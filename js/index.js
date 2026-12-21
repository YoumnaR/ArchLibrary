/* Cards page: search and filters */
(async function () {
  const grid = document.getElementById('grid');
  const count = document.getElementById('count');
  const empty = document.getElementById('empty');
  const emptyText = document.getElementById('empty-text');
  const filtersEl = document.getElementById('filters');
  const toggle = document.getElementById('filter-toggle');
  const selects = [...document.querySelectorAll('select[data-facet]')];

  await OB.init();   // who is logged in, and which buildings are saved

  // What the visitor has chosen. It starts from the address, so shared links open already filtered.
  const params = new URLSearchParams(location.search);
  const state = { q: params.get('q') || '' };
  OB.FACETS.forEach(k => { state[k] = params.get(k) || ''; });

  const input = OB.initTopbar({ onSearch: q => { state.q = q; render(); } });
  input.value = state.q;

  // the filter bar starts closed on small screens
  if (window.innerWidth < 720) setFilters(false);
  toggle.addEventListener('click', () => setFilters(filtersEl.hidden));
  function setFilters(open) {
    filtersEl.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  }

  // AJAX: the buildings come from api/buildings.php as JSON
  let buildings;
  try {
    buildings = await OB.loadBuildings();
  } catch (err) {
    count.textContent = '';
    emptyText.textContent = 'The buildings could not be loaded from the server.';
    document.getElementById('empty-clear').hidden = true;
    empty.hidden = false;
    return;
  }

  // fill the dropdowns from the data
  selects.forEach(sel => {
    const key = sel.dataset.facet;
    OB.facetOptions(buildings, key).forEach(o => {
      sel.add(new Option(o.label, o.value));
    });
    sel.value = state[key];
    state[key] = sel.value;   // drops values that are not in the data
    sel.addEventListener('change', () => { state[key] = sel.value; render(); });
  });

  function clearAll() {
    state.q = '';
    input.value = '';
    selects.forEach(sel => { sel.value = ''; state[sel.dataset.facet] = ''; });
    render();
  }
  document.getElementById('clear-btn').addEventListener('click', clearAll);
  document.getElementById('empty-clear').addEventListener('click', clearAll);

  // draws the cards that match the search and filters
  function render() {
    const results = buildings.filter(b => OB.matches(b, state));
    grid.replaceChildren();
    results.forEach(b => {
      const li = document.createElement('li');
      li.appendChild(OB.createCard(b));
      grid.appendChild(li);
    });

    const active = OB.FACETS.filter(k => state[k]).length;
    toggle.textContent = active ? `Filters (${active})` : 'Filters';
    count.textContent = results.length === buildings.length
      ? `${buildings.length} buildings`
      : `${results.length} of ${buildings.length} buildings`;
    emptyText.textContent = 'No buildings match your search and filters. Clear a filter or try different words.';
    document.getElementById('empty-clear').hidden = false;
    empty.hidden = results.length > 0;

    // keep the address in step with the search and filters
    const qs = new URLSearchParams();
    if (state.q) qs.set('q', state.q);
    OB.FACETS.forEach(k => { if (state[k]) qs.set(k, state[k]); });
    try { history.replaceState(null, '', qs.toString() ? '?' + qs : location.pathname); } catch (e) { /* ignore */ }
  }
  render();
})();
