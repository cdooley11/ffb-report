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
    { href: 'index.html',                         label: 'Home' },
    { href: 'CommishNote.html',                   label: 'Commish Note' },
    { href: 'history.html',                       label: 'Career Earnings' },
    { href: 'Fantasy-Football-Keeper-Rules.html', label: 'Keeper Rules' },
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
