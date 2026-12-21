/* Building page */
(async function () {
  const root = document.getElementById('building');
  const id = new URLSearchParams(location.search).get('id');

  await OB.init();
  OB.initTopbar();

  // AJAX: buildings and architects come from the PHP API as JSON
  let buildings;
  try {
    buildings = await OB.loadBuildings();
    await OB.loadArchitects();
  } catch (err) {
    root.innerHTML = '<div class="notice"><p>The building could not be loaded from the server.</p></div>';
    return;
  }

  const b = buildings.find(x => x.id === id);
  if (!b) {
    root.innerHTML = '<div class="notice"><p>This building is not in the collection.</p><a class="btn btn-primary" href="index.html">Browse buildings</a></div>';
    return;
  }

  const e = OB.esc;
  // a link to the cards page already filtered by one value
  const link = (key, value, label) => `<a href="index.html?${key}=${encodeURIComponent(value)}">${e(label)}</a>`;
  // an architect with a page links to that page
  const archLink = name => {
    const a = OB.architectByName(name);
    return a ? `<a href="architect.html?id=${encodeURIComponent(a.id)}">${e(name)}</a>` : e(name);
  };
  document.title = `${b.name} | ArchLibrary`;

  root.innerHTML = `
    <div class="detail-head">
      <div>
        <h1>${e(b.name)}</h1>
        <p class="detail-place">${e(OB.placeOf(b))}</p>
      </div>
      <button class="btn btn-primary" id="save-btn" type="button" aria-pressed="false"></button>
    </div>
    <div class="detail">
      <div>
        <div class="figure" id="figure" style="--tint:${OB.tintFor(b.style)}"></div>
        ${b.imageCredit ? `<p class="credit">${e(b.imageCredit)}</p>` : ''}
        <div class="about">${b.about.map(p => `<p>${e(p)}</p>`).join('')}</div>
        <section class="blueprints" aria-labelledby="bp-title">
          <h2 id="bp-title">Blueprints</h2>
          <div class="bp-grid" id="bp-grid"></div>
        </section>
      </div>
      <aside>
        <div class="panel">
          <h2>Details</h2>
          <dl class="meta">
            <div><dt>Country</dt><dd>${link('country', b.country, b.country)}</dd></div>
            <div><dt>City</dt><dd>${e(b.city)}</dd></div>
            <div><dt>Built</dt><dd>${e(b.built)}</dd></div>
            <div><dt>Century</dt><dd>${link('century', b.century, OB.centuryLabel(b.century))}</dd></div>
            <div><dt>Architect</dt><dd>${b.architects.map(archLink).join(', ')}</dd></div>
            <div><dt>Style</dt><dd>${link('style', b.style, b.style)}</dd></div>
            <div><dt>Architecture theory</dt><dd>${link('theory', b.theory, b.theory)}</dd></div>
          </dl>
        </div>
        <div class="known">
          <h2>Worth knowing</h2>
          <ul>${b.facts.map(f => `<li>${e(f)}</li>`).join('')}</ul>
        </div>
      </aside>
    </div>`;

  OB.renderArt(document.getElementById('figure'), b, b.name);

  // Blueprint slots: one per path in the "blueprints" list.
  // A missing file shows the blue grid box with the file name to use.
  const bpGrid = document.getElementById('bp-grid');
  (b.blueprints && b.blueprints.length ? b.blueprints : ['images/blueprints/' + b.id + '.jpg']).forEach((src, i) => {
    const fig = document.createElement('figure');
    fig.className = 'bp';
    const empty = () => {
      fig.className = 'bp bp-empty';
      fig.innerHTML = `<p><strong>Blueprint space</strong><br />Add your drawing as<br /><code>${e(src)}</code></p>`;
    };
    const img = new Image();
    img.alt = 'Blueprint of ' + b.name + (b.blueprints && b.blueprints.length > 1 ? ' (' + (i + 1) + ')' : '');
    img.addEventListener('error', empty, { once: true });
    img.src = src;
    const a = document.createElement('a');
    a.href = src; a.target = '_blank'; a.rel = 'noopener'; a.title = 'Open full size';
    a.appendChild(img);
    fig.appendChild(a);
    bpGrid.appendChild(fig);
  });

  // The save button saves through the API (POST api/saved.php).
  const btn = document.getElementById('save-btn');
  function paint(saved) {
    btn.setAttribute('aria-pressed', String(saved));
    btn.textContent = saved ? 'Remove from saved' : 'Save building';
    btn.className = saved ? 'btn btn-ghost' : 'btn btn-primary';
  }
  paint(OB.isSaved(b.id));
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      const saved = await OB.toggleSave(b.id);
      if (saved === null) { OB.goLogin(); return; }
      paint(saved);
    } catch (err) {
      paint(OB.isSaved(b.id));
    } finally {
      btn.disabled = false;
    }
  });
})();
