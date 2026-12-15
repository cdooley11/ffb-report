// ================================================================
// LEAGUE HISTORY — every finished season lives here.
// Used by history.html (Career Earnings / Season Awards / Weekly Highs).
//
// To add a finished season (e.g. 2026), add one entry to EACH of:
//   1. earnings   — every player's net $ for that year (leave out players who didn't play)
//   2. awards     — one row for the year
//   3. weeklyHighs — that year's 17 weekly winners (use null for a week with no payout)
// Totals and "Weekly Payouts Won" are calculated automatically.
// ================================================================

FFB.history = {
  // Players who have left the league; shown in a separate "Ex-Leaguemates" table.
  exLeaguers: ['Joe', 'Brendan', 'BP', 'Guy'],

  // Other names a player appears under in weeklyHighs / awards → their name in `players`.
  aliases: { Peters: 'BP' },

  // Net earnings after entry fees, by year. A missing year means they didn't play.
  // playoff = playoff record while in the money (2019 onward).
  players: [
    { name: 'Zach',       playoff: '11-6',  earnings: { 2018: -60, 2019: 230, 2020: -45, 2021: 45, 2022: 60, 2023: -60, 2024: 220, 2025: 225 } },
    { name: 'Bailey',     playoff: '8-5',   earnings: { 2018: -60, 2019: -75, 2020: 50, 2021: 430, 2022: 185, 2023: 120, 2024: -60, 2025: -25 } },
    { name: 'Steve',      playoff: '8-4',   earnings: { 2018: 95, 2019: 155, 2020: 15, 2021: -30, 2022: 185, 2023: 200, 2024: -100, 2025: -75 } },
    { name: 'Erik',       playoff: '7-4',   earnings: { 2018: -60, 2019: -60, 2020: 460, 2021: -75, 2022: -30, 2023: -80, 2024: 220, 2025: -25 } },
    { name: 'David',      playoff: '5-6',   earnings: { 2018: -75, 2019: 80, 2020: -75, 2021: 110, 2022: -75, 2023: 220, 2024: -80, 2025: -100 } },
    { name: 'Christian',  playoff: '1-7',   earnings: { 2018: 345, 2019: -60, 2020: -15, 2021: -60, 2022: -75, 2023: -80, 2024: -40, 2025: -25 } },
    { name: 'Joe',        playoff: '2-1',   earnings: { 2018: 160, 2019: -60, 2020: -60, 2021: -75 } },
    { name: 'Alec',       playoff: '5-6',   earnings: { 2018: -75, 2019: -60, 2020: -75, 2021: -60, 2022: -45, 2023: 140, 2024: -100, 2025: 230 } },
    { name: 'Brendan',    playoff: '—',     earnings: { 2022: -60, 2023: -100 } },
    { name: 'BP',         playoff: '—',     earnings: { 2024: -100, 2025: -75 } },
    { name: 'Guy',        playoff: '2-2',   earnings: { 2018: -75, 2019: 15, 2020: -45, 2021: -75 } },
    { name: 'Borden',     playoff: '3-5',   earnings: { 2018: -60, 2019: -45, 2020: -75, 2021: -60, 2022: -75, 2023: -80, 2024: 240, 2025: -100 } },
    { name: 'Stock',      playoff: '0-1',   earnings: { 2022: -75, 2023: -100, 2024: -80, 2025: -50 } },
    { name: 'Spencer',    playoff: '2-4',   earnings: { 2018: -75, 2019: -60, 2020: -60, 2021: -75, 2022: -60, 2023: -80, 2024: -60, 2025: 120 } },
    { name: 'Don',        playoff: '2-4',   earnings: { 2018: -60, 2019: -60, 2020: -75, 2021: -75, 2022: 65, 2023: -100, 2024: -60, 2025: -100 } },
  ],

  // Season finishes and awards. Use '—' for an award that didn't exist that year.
  awards: [
    { year: 2018, first: 'Christian', second: 'Steve',   third: 'Joe',    bestRecord: 'Joe',    bestVsAll: '—',     survivor: '—' },
    { year: 2019, first: 'Zach',      second: 'David',   third: 'Guy',    bestRecord: 'Steve',  bestVsAll: '—',     survivor: '—' },
    { year: 2020, first: 'Erik',      second: 'Bailey',  third: 'Steve',  bestRecord: 'Erik',   bestVsAll: '—',     survivor: '—' },
    { year: 2021, first: 'Bailey',    second: 'David',   third: 'Zach',   bestRecord: 'Bailey', bestVsAll: '—',     survivor: '—' },
    { year: 2022, first: 'Steve',     second: 'Don',     third: 'Zach',   bestRecord: 'Bailey', bestVsAll: '—',     survivor: 'Alec' },
    { year: 2023, first: 'Steve',     second: 'Bailey',  third: 'Alec',   bestRecord: 'David',  bestVsAll: 'David', survivor: 'Zach' },
    { year: 2024, first: 'Erik',      second: 'Borden',  third: 'Zach',   bestRecord: 'Borden', bestVsAll: 'Zach',  survivor: 'Zach' },
    { year: 2025, first: 'Zach',      second: 'Spencer', third: 'Alec',   bestRecord: 'Alec',   bestVsAll: 'Alec',  survivor: '—' },
  ],

  // Weekly high-score winner for weeks 1–17, by year.
  weeklyHighs: {
    2018: ['Zach', 'Borden', 'Christian', 'Christian', 'Christian', 'Christian', 'Bailey', 'Joe', 'Joe', 'Joe', 'Joe', 'Don', 'Erik', 'Steve', 'Steve', 'Steve', null],
    2019: ['Zach', 'David', 'Borden', 'Joe', 'Spencer', 'Don', 'Alec', 'David', 'Borden', 'Erik', 'Steve', 'Christian', 'Zach', 'Zach', 'Steve', 'Guy', null],
    2020: ['Spencer', 'Christian', 'Christian', 'Guy', 'Guy', 'Zach', 'Joe', 'Erik', 'Steve', 'Christian', 'Zach', 'Christian', 'Erik', 'Erik', 'Erik', 'Erik', null],
    2021: ['Christian', 'Zach', 'Steve', 'David', 'Steve', 'Zach', 'Borden', 'Steve', 'Bailey', 'David', 'Alec', 'Bailey', 'Bailey', 'Bailey', 'David', 'David', 'Zach'],
    2022: ['Bailey', 'Zach', 'Bailey', 'Don', 'Alec', 'Steve', 'Zach', 'Bailey', 'Erik', 'Alec', 'Bailey', 'Zach', 'Erik', 'Zach', 'Brendan', 'Spencer', 'Erik'],
    2023: ['Alec', 'David', 'Alec', 'Zach', 'Zach', 'David', 'David', 'David', 'Christian', 'Alec', 'David', 'David', 'David', 'Borden', 'Erik', 'Bailey', 'Spencer'],
    2024: ['Stock', 'Don', 'Don', 'Erik', 'Zach', 'Borden', 'Borden', 'Bailey', 'Christian', 'Zach', 'Zach', 'Spencer', 'Spencer', 'Christian', 'Bailey', 'Christian', 'David'],
    2025: ['Christian', 'Erik', 'Bailey', 'Christian', 'Stock', 'Zach', 'Bailey', 'Erik', 'Steve', 'Stock', 'Alec', 'Bailey', 'Spencer', 'Christian', 'Erik', 'Peters', 'Alec'],
  },
};
