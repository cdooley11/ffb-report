// ================================================================
// LEAGUE CONFIG — the one file to edit when a new season starts.
// Loaded first on every page; everything else hangs off window.FFB.
// See README.md → "Starting a new season".
// ================================================================

window.FFB = window.FFB || {};

FFB.league = {
  name: 'Boys Club Fantasy Football League',
  shortName: 'Boys Club FFL',

  // The season currently being played. Bump this each year.
  currentSeason: 2026,

  // Sleeper creates a NEW league ID every season (even when you "renew" the league).
  // Keep the old ones here so past seasons can still be viewed with ?season=YYYY.
  // Find the ID in the Sleeper web URL: sleeper.com/leagues/<THIS NUMBER>/...
  sleeperLeagueIds: {
    2026: '1385115148011716609',
  },

  // Weeks that pay out a weekly high score / count toward "Best Record vs All".
  regularSeasonWeeks: 17,

  // Weeks to scan for transactions (adds, drops, trades) on the roster/keeper pages.
  transactionWeeks: 18,
};

// Season files (data/seasons/YYYY.js) register themselves here.
FFB.seasons = FFB.seasons || {};
