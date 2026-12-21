/* Account page: profile and saved cards */
(async function () {
  await OB.init();
  OB.initTopbar();

  const user = OB.currentUser();
  if (!user) { location.replace('login.html?next=account.html'); return; }

  document.getElementById('account-name').textContent = user.name;
  document.getElementById('account-email').textContent = user.email;
  document.getElementById('account-since').textContent = new Date(user.createdAt)
    .toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  document.getElementById('logout-btn').addEventListener('click', async () => {
    await OB.logout();
    location.href = 'index.html';
  });

  const grid = document.getElementById('grid');
  const empty = document.getElementById('empty');
  const title = document.getElementById('saved-title');

  let buildings;
  try {
    buildings = await OB.loadBuildings();
  } catch (err) {
    title.textContent = 'Saved buildings';
    empty.querySelector('p').textContent = 'The buildings could not be loaded from the server.';
    empty.querySelector('a').hidden = true;
    empty.hidden = false;
    return;
  }

  function updateCount() {
    const n = grid.children.length;
    title.textContent = `Saved buildings (${n})`;
    empty.hidden = n > 0;
  }

  // the saved ids come from the server (GET api/me.php); each becomes a card
  OB.savedIds()
    .map(id => buildings.find(b => b.id === id))
    .filter(Boolean)
    .forEach(b => {
      const li = document.createElement('li');
      li.appendChild(OB.createCard(b, {
        onToggle: (_b, saved) => { if (!saved) { li.remove(); updateCount(); } }
      }));
      grid.appendChild(li);
    });
  updateCount();
})();
