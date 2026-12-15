#!/usr/bin/env node
// ================================================================
// build-sleeper-archive.mjs — downloads every past season's matchup
// scores from Sleeper into data/sleeper-archive.js, which powers
// league-history.html (standings, rivalries, records).
//
//   node tools/build-sleeper-archive.mjs
//
// Re-run it after each regular season ends (and again after the
// championship, so playoff appearances and the title are recorded).
// It starts from the current season in data/league.js and follows
// Sleeper's "previous_league_id" links back, so it needs no other setup.
// Requires Node 18+ (built-in fetch). Nothing to install.
// ================================================================

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.sleeper.app/v1';

async function get(urlPath) {
  const res = await fetch(API + urlPath);
  if (!res.ok) throw new Error(`HTTP ${res.status} — ${urlPath}`);
  return res.json();
}

// Read data/league.js the same way the browser does.
function loadLeagueConfig() {
  const context = {};
  context.window = context;
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data/league.js'), 'utf8'), context);
  return context.FFB.league;
}

// Every team that appears anywhere in the winners bracket made the playoffs.
// champion stays null until the title game is decided.
function bracketResults(bracket, ownerOf) {
  const teams = new Set();
  let champion = null;
  for (const m of bracket || []) {
    for (const t of [m.t1, m.t2]) if (typeof t === 'number') teams.add(ownerOf[t]);
    if (m.p === 1 && m.w) champion = ownerOf[m.w];
  }
  return { playoffTeams: [...teams].filter(Boolean), champion };
}

// Sleeper re-scores old games when the NFL issues stat corrections, so a few
// old games now show a different winner than the official standings
// (roster settings, frozen at the time). Find the closest games whose flip
// makes every team's win total match the official one.
function findFlippedGames(weeks, official) {
  const wins = {};
  const games = [];
  weeks.forEach((week, i) => {
    const byMatchup = {};
    week.forEach(([uid, pts, mid]) => { if (mid !== null) (byMatchup[mid] ||= []).push([uid, pts]); });
    Object.entries(byMatchup).forEach(([mid, pair]) => {
      if (pair.length !== 2 || pair[0][1] === pair[1][1]) return;
      const [w, l] = pair[0][1] > pair[1][1] ? pair : [pair[1], pair[0]];
      wins[w[0]] = (wins[w[0]] || 0) + 1;
      games.push({ week: i + 1, mid: Number(mid), winner: w[0], loser: l[0], margin: w[1] - l[1] });
    });
  });
  const extraWins = uid => (wins[uid] || 0) - (official[uid] ? official[uid][0] : (wins[uid] || 0));
  const flips = [];
  for (;;) {
    const candidates = games.filter(g => !g.flipped && extraWins(g.winner) > 0 && extraWins(g.loser) < 0);
    if (!candidates.length) break;
    const g = candidates.sort((a, b) => a.margin - b.margin)[0];
    g.flipped = true;
    wins[g.winner]--;
    wins[g.loser] = (wins[g.loser] || 0) + 1;
    flips.push([g.week, g.mid]);
    process.stdout.write(`(stat-corrected game: week ${g.week}, margin ${g.margin.toFixed(2)}) `);
  }
  const unmatched = Object.keys(official).filter(uid => extraWins(uid) !== 0);
  if (unmatched.length) process.stdout.write(`⚠️ ${unmatched.length} team(s) still differ from official records `);
  return flips;
}

async function buildSeason(league, nflState) {
  const id = league.league_id;
  const season = Number(league.season);
  const playoffWeekStart = league.settings?.playoff_week_start || 15;

  // Only finished weeks: for the season in progress, stop before the current NFL week.
  let lastWeek = playoffWeekStart - 1;
  if (league.status !== 'complete' && Number(nflState.season) === season) {
    lastWeek = Math.min(lastWeek, nflState.week - 1);
  }

  const [users, rosters, bracket] = await Promise.all([
    get(`/league/${id}/users`),
    get(`/league/${id}/rosters`),
    get(`/league/${id}/winners_bracket`).catch(() => []), // filled in once playoffs start
  ]);
  const ownerOf = Object.fromEntries(rosters.map(r => [r.roster_id, r.owner_id]));

  const weeks = [];
  for (let w = 1; w <= lastWeek; w++) {
    const matchups = await get(`/league/${id}/matchups/${w}`);
    if (!matchups.some(m => m.points)) break; // not played
    // [sleeperUserId, points, matchupId]
    weeks.push(matchups
      .filter(m => ownerOf[m.roster_id])
      .map(m => [ownerOf[m.roster_id], Math.round((m.points || 0) * 100) / 100, m.matchup_id ?? null]));
  }

  // Official regular-season totals per team: [wins, losses, ties, pointsFor, pointsAgainst]
  const withDecimals = (whole, frac) => Math.round(((whole || 0) + (frac || 0) / 100) * 100) / 100;
  const official = Object.fromEntries(rosters.filter(r => r.owner_id).map(r => {
    const st = r.settings || {};
    return [r.owner_id, [st.wins || 0, st.losses || 0, st.ties || 0,
      withDecimals(st.fpts, st.fpts_decimal), withDecimals(st.fpts_against, st.fpts_against_decimal)]];
  }));

  return {
    leagueId: id,
    complete: league.status === 'complete',
    playoffWeekStart,
    users: Object.fromEntries(users.map(u => [u.user_id, u.display_name || u.username])),
    ...bracketResults(bracket, ownerOf),
    official,
    flippedGames: findFlippedGames(weeks, official), // [week, matchupId]
    weeks,
  };
}

async function main() {
  const config = loadLeagueConfig();
  const nflState = await get('/state/nfl');
  const seasons = {};

  let id = config.sleeperLeagueIds[config.currentSeason];
  while (id && id !== '0') {
    const league = await get(`/league/${id}`);
    process.stdout.write(`${league.season}… `);
    seasons[league.season] = await buildSeason(league, nflState);
    console.log(`${seasons[league.season].weeks.length} weeks${seasons[league.season].complete ? '' : ' (in progress)'}`);
    id = league.previous_league_id;
  }

  const out = `// ================================================================
// GENERATED by tools/build-sleeper-archive.mjs — don't edit by hand.
// Regular-season matchup scores for every Sleeper season.
// Each week: [sleeperUserId, points, matchupId] per team.
// official: Sleeper's official standings per team [W, L, T, PF, PA].
// flippedGames: [week, matchupId] of games a later stat correction flipped.
// Last updated: ${new Date().toISOString().slice(0, 10)}
// ================================================================

FFB.archive = ${JSON.stringify({ seasons }, null, 1)
    .replace(/\[\n\s+("[^"]+"),\n\s+([\d.]+),\n\s+(\d+|null)\n\s+\]/g, '[$1, $2, $3]')};
`;
  fs.writeFileSync(path.join(ROOT, 'data/sleeper-archive.js'), out);

  console.log('\nWrote data/sleeper-archive.js');
  console.log('Season → league ID (for data/league.js sleeperLeagueIds):');
  for (const [season, s] of Object.entries(seasons)) console.log(`  ${season}: '${s.leagueId}',`);
}

main().catch(err => { console.error(err.message); process.exit(1); });
