/* Architect page: biography, style, and the buildings on the site */
(async function () {
  const root = document.getElementById('architect');
  const id = new URLSearchParams(location.search).get('id');

  await OB.init();
  OB.initTopbar();

  let buildings;
  try {
    buildings = await OB.loadBuildings();
    await OB.loadArchitects();
  } catch (err) {
    root.innerHTML = '<div class="notice"><p>The architect could not be loaded from the server.</p></div>';
    return;
  }

  const a = OB.architectById(id);
  if (!a) {
    root.innerHTML = '<div class="notice"><p>This architect is not in the collection.</p><a class="btn btn-primary" href="index.html">Browse buildings</a></div>';
    return;
  }

  const e = OB.esc;
  const mine = buildings.filter(b => b.architects.includes(a.name));   // his buildings
  document.title = `${a.name} | ArchLibrary`;

  root.innerHTML = `
    <div class="detail-head">
      <div>
        <h1>${e(a.name)}</h1>
        <p class="detail-place">${e(a.role)}</p>
      </div>
    </div>
    <div class="detail">
      <div>
        <div class="about">${a.summary.map(p => `<p>${e(p)}</p>`).join('')}</div>
        <section class="style-box" aria-labelledby="style-title">
          <h2 id="style-title">His style</h2>
          <p>${e(a.style)}</p>
        </section>
      </div>
      <aside>
        <div class="panel">
          <h2>Details</h2>
          <dl class="meta">
            <div><dt>Lived</dt><dd>${e(a.lived)}</dd></div>
            <div><dt>From</dt><dd>${e(a.origin)}</dd></div>
            <div><dt>Role</dt><dd>${e(a.role)}</dd></div>
            <div><dt>On ArchLibrary</dt><dd>${mine.length} ${mine.length === 1 ? 'building' : 'buildings'}</dd></div>
          </dl>
        </div>
        ${a.works.length ? `<div class="known">
          <h2>Other notable works</h2>
          <ul>${a.works.map(w => `<li>${e(w)}</li>`).join('')}</ul>
        </div>` : ''}
      </aside>
    </div>
    <section class="his-buildings" aria-labelledby="bl-title">
      <h2 id="bl-title">Buildings on ArchLibrary (${mine.length})</h2>
      <ul class="grid" id="grid"></ul>
      <p class="more"><a href="index.html?architect=${encodeURIComponent(a.name)}">Open these in the search and filter page</a></p>
    </section>`;

  const grid = document.getElementById('grid');
  mine.forEach(b => {
    const li = document.createElement('li');
    li.appendChild(OB.createCard(b));
    grid.appendChild(li);
  });
})();
