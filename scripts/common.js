// ================================================================
// common.js — shared helpers + the site nav. Load right after
// data/league.js on every page:
//
//   <nav class="site-nav"></nav>
//   <script src="data/league.js"></script>
//   <script src="scripts/common.js"></script>
// ================================================================

(function () {
  const league = FFB.league;

  // ---- HTML escaping --------------------------------------------
  // Anything that comes from Sleeper (team names, player names) is typed by
  // league members, so escape it before putting it inside innerHTML.
  FFB.esc = function (value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  // ---- Season selection -----------------------------------------
  // Pages that support past seasons read ?season=YYYY from the URL.
  // Unknown or missing values fall back to the current season.
  FFB.selectedSeason = function () {
    const requested = Number(new URLSearchParams(location.search).get('season'));
    return league.sleeperLeagueIds[requested] ? requested : league.currentSeason;
  };

  // ---- Site nav -------------------------------------------------
  // Edit this list to add/rename/reorder pages — it updates every page.
  const NAV_LINKS = [
    { href: 'index.html',                         label: 'Commish Note' },
    { href: 'history.html',                       label: 'Career Earnings' },
    { href: 'league-history.html',                label: 'League History' },
    { href: 'Fantasy-Football-Keeper-Rules.html', label: 'League Rules' },
    { href: 'keeper-calculator.html',             label: `${league.currentSeason + 1} Keeper Calculator` },
    { href: 'dashboard.html',                     label: 'Current Roster' },
  ];

  const nav = document.querySelector('nav.site-nav');
  if (nav) {
    const currentPage = location.pathname.split('/').pop() || 'index.html';
    nav.innerHTML = `
      <a class="site-nav-brand" href="index.html">🏈 ${FFB.esc(league.shortName)}</a>
      <div class="site-nav-links">
        ${NAV_LINKS.map(link => `<a href="${link.href}"${link.href === currentPage ? ' class="active"' : ''}>${FFB.esc(link.label)}</a>`).join('\n        ')}
      </div>`;
  }

  // ---- Tabs -----------------------------------------------------
  // Wires up <button class="tab-btn" data-tab="x"> + <div class="tab-panel" id="tab-x">.
  // A URL hash (page.html#x) opens that tab, on load or when the hash changes.
  FFB.setupTabs = function ({ scrollOnHash = false } = {}) {
    const buttons = document.querySelectorAll('.tab-btn');
    const show = name => {
      buttons.forEach(b => b.classList.toggle('active', b.dataset.tab === name));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${name}`));
    };
    buttons.forEach(btn => btn.addEventListener('click', () => show(btn.dataset.tab)));

    const openFromHash = () => {
      const name = location.hash.slice(1);
      if (!name || !document.getElementById(`tab-${name}`)) return;
      show(name);
      if (scrollOnHash) document.querySelector('.tab-nav')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.addEventListener('hashchange', openFromHash);
    openFromHash();
  };

  // ---- Season text in static HTML -------------------------------
  // <span data-season="current"></span>  → 2026
  // <span data-season="next"></span>     → 2027
  // <span data-season="selected"></span> → ?season=YYYY, else current
  document.addEventListener('DOMContentLoaded', () => {
    const values = {
      current:  league.currentSeason,
      next:     league.currentSeason + 1,
      selected: FFB.selectedSeason(),
    };
    document.querySelectorAll('[data-season]').forEach(el => {
      el.textContent = values[el.dataset.season] ?? '';
    });
  });
})();
