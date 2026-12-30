// ================================================================
// LEAGUE HISTORY — every finished season lives here.
// Used by the Career Earnings tab on index.html (Career Earnings / Season Awards / Weekly Highs).
//
// To add a finished season (e.g. 2026), add one entry to EACH of:
//   1. earnings   — every player's net $ for that year (leave out players who didn't play)
//   2. awards     — one row for the year
//   3. weeklyHighs — that year's 17 weekly winners (use null for a week with no payout).
//      Use the exact same name as in `players` so their weekly-win count is right.
// Totals, "Weekly Payouts Won" and "Playoff Record in the Money" are calculated
// automatically (the playoff record from Sleeper — see playoffCorrections below).
// ================================================================

FFB.history = {
  // Players who have left the league; shown in a separate "Ex-Leaguemates" table.
  exLeaguers: ['Joe', 'Brendan', 'BP', 'Guy'],

  // "Playoff Record in the Money" is calculated from Sleeper's playoff bracket
  // (data/sleeper-archive.js). Sleeper can't know about games decided outside it —
  // list those here and they override Sleeper's result.
  //   place: 1 = title game, 3 = 3rd-place game
  playoffCorrections: [
    { year: 2022, place: 3, winner: 'Zach', note: 'Week 17 replayed — Zach beat Alec' },
  ],

  // Net earnings after entry fees, by year. A missing year means they didn't play.
  players: [
    { name: 'Zach',       earnings: { 2018: -60, 2019: 230, 2020: -45, 2021: 45, 2022: 60, 2023: -60, 2024: 220, 2025: 225 } },
    { name: 'Bailey',     earnings: { 2018: -60, 2019: -75, 2020: 50, 2021: 430, 2022: 185, 2023: 120, 2024: -60, 2025: -25 } },
    { name: 'Steve',      earnings: { 2018: 95, 2019: 155, 2020: 15, 2021: -30, 2022: 185, 2023: 200, 2024: -100, 2025: -75 } },
    { name: 'Erik',       earnings: { 2018: -60, 2019: -60, 2020: 460, 2021: -75, 2022: -30, 2023: -80, 2024: 220, 2025: -25 } },
    { name: 'David',      earnings: { 2018: -75, 2019: 80, 2020: -75, 2021: 110, 2022: -75, 2023: 220, 2024: -80, 2025: -100 } },
    { name: 'Christian',  earnings: { 2018: 345, 2019: -60, 2020: -15, 2021: -60, 2022: -75, 2023: -80, 2024: -40, 2025: -25 } },
    { name: 'Joe',        earnings: { 2018: 160, 2019: -60, 2020: -60, 2021: -75 } },
    { name: 'Alec',       earnings: { 2018: -75, 2019: -60, 2020: -75, 2021: -60, 2022: -45, 2023: 140, 2024: -100, 2025: 230 } },
    { name: 'Brendan',    earnings: { 2022: -60, 2023: -100 } },
    { name: 'BP',         earnings: { 2024: -100, 2025: -75 } },
    { name: 'Guy',        earnings: { 2018: -75, 2019: 15, 2020: -45, 2021: -75 } },
    { name: 'Borden',     earnings: { 2018: -60, 2019: -45, 2020: -75, 2021: -60, 2022: -75, 2023: -80, 2024: 240, 2025: -100 } },
    { name: 'Stock',      earnings: { 2022: -75, 2023: -100, 2024: -80, 2025: -50 } },
    { name: 'Spencer',    earnings: { 2018: -75, 2019: -60, 2020: -60, 2021: -75, 2022: -60, 2023: -80, 2024: -60, 2025: 120 } },
    { name: 'Don',        earnings: { 2018: -60, 2019: -60, 2020: -75, 2021: -75, 2022: 65, 2023: -100, 2024: -60, 2025: -100 } },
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
    { year: 2026, first: null,        second: null,      third: null,     bestRecord: 'Steve',  bestVsAll: 'Alec',  survivor: null }, // fill in after the title game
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
    2025: ['Christian', 'Erik', 'Bailey', 'Christian', 'Stock', 'Zach', 'Bailey', 'Erik', 'Steve', 'Stock', 'Alec', 'Bailey', 'Spencer', 'Christian', 'Erik', 'BP', 'Alec'],
    2026: ['Alec', 'Christian', 'Alec', 'Steve', 'Bailey', 'Stock', 'Don', 'Alec', 'Zach', 'Bailey', 'Christian', 'Borden', 'Spencer', 'Alec', 'Adam', 'Bailey', null], // wk 17 TBD
  },
};
