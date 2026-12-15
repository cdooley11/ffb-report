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

  // Season payouts, shown at the top of history.html (Career Earnings).
  // `times` is optional (e.g. 17 weekly payouts). The total is calculated.
  payouts: [
    { label: 'High Points Weekly',                  amount: 25, times: 17 },
    { label: 'Best Regular Season Record',          amount: 90 },
    { label: 'Best Record vs All (Regular Season)', amount: 90 },
    { label: '1st Place',                           amount: 300 },
    { label: '2nd Place',                           amount: 195 },
    { label: '3rd Place',                           amount: 100 },
  ],

  // Weeks to scan for transactions (adds, drops, trades) on the roster/keeper pages.
  transactionWeeks: 18,
};

// Season files (data/seasons/YYYY.js) register themselves here.
FFB.seasons = FFB.seasons || {};
