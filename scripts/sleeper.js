// ================================================================
// sleeper.js — everything that talks to the Sleeper API.
// Docs: https://docs.sleeper.com
// ================================================================

FFB.sleeper = (function () {
  const API = 'https://api.sleeper.app/v1';
  const PLAYERS_CACHE_KEY = 'sleeper_players_v2';
  const PLAYERS_CACHE_TS  = 'sleeper_players_ts_v2';
  const PLAYERS_CACHE_TTL = 24 * 60 * 60 * 1000; // 24h

  async function fetchJson(path) {
    const res = await fetch(`${API}${path}`);
    if (!res.ok) throw new Error(`Sleeper request failed (HTTP ${res.status}) — ${path}`);
    return res.json();
  }

  function leagueIdFor(season) {
    const id = FFB.league.sleeperLeagueIds[season];
    if (!id) throw new Error(`No Sleeper league ID for ${season} — add it in data/league.js`);
    return id;
  }

  // The full NFL player database (~5 MB). Cached in localStorage for a day.
  async function getPlayers(onDownload) {
    const cached = localStorage.getItem(PLAYERS_CACHE_KEY);
    const ts     = localStorage.getItem(PLAYERS_CACHE_TS);
    if (cached && ts && Date.now() - Number(ts) < PLAYERS_CACHE_TTL) return JSON.parse(cached);

    if (onDownload) onDownload();
    const data = await fetchJson('/players/nfl');
    try {
      localStorage.setItem(PLAYERS_CACHE_KEY, JSON.stringify(data));
      localStorage.setItem(PLAYERS_CACHE_TS, String(Date.now()));
    } catch (_) { /* storage full — just skip caching */ }
    return data;
  }

  function playerName(player, pid, fallback = `Player ${pid}`) {
    return player.full_name
      || `${player.first_name || ''} ${player.last_name || ''}`.trim()
      || fallback;
  }

  // Users + rosters for a season, plus two lookups keyed by roster_id:
  //   ownerName — the manager's Sleeper display name
  //   teamName  — the custom team name if set, else the display name
  async function getLeague(season) {
    const id = leagueIdFor(season);
    const [users, rosters] = await Promise.all([
      fetchJson(`/league/${id}/users`),
      fetchJson(`/league/${id}/rosters`),
    ]);
    const userById = Object.fromEntries(users.map(u => [u.user_id, u]));
    const ownerName = {};
    const teamName  = {};
    rosters.forEach(r => {
      const u = userById[r.owner_id] || {};
      const fallback = `Roster ${r.roster_id}`;
      ownerName[r.roster_id] = u.display_name || u.username || fallback;
      teamName[r.roster_id]  = u.metadata?.team_name || r.metadata?.team_name || ownerName[r.roster_id];
    });
    return { id, users, rosters, ownerName, teamName };
  }

  // Every draft pick made in the season's draft(s).
  async function getDraftPicks(season) {
    const drafts = await fetchJson(`/league/${leagueIdFor(season)}/drafts`);
    const picks = [];
    for (const draft of drafts) {
      picks.push(...await fetchJson(`/draft/${draft.draft_id}/picks`));
    }
    return picks;
  }

  // Completed transactions, as an array where index 0 = week 1.
  async function getTransactionsByWeek(season) {
    const id = leagueIdFor(season);
    const weeks = await Promise.all(
      Array.from({ length: FFB.league.transactionWeeks }, (_, i) =>
        fetchJson(`/league/${id}/transactions/${i + 1}`).catch(() => [])
      )
    );
    return weeks.map(txs => (Array.isArray(txs) ? txs : []).filter(tx => tx.status === 'complete'));
  }

  // The league's settings for a season (scoring, playoff start week, etc.).
  async function getLeagueInfo(season) {
    return fetchJson(`/league/${leagueIdFor(season)}`);
  }

  // Number of regular-season weeks = the week before playoffs start (set in Sleeper).
  async function getRegularSeasonWeeks(season) {
    const info = await getLeagueInfo(season);
    return (info.settings?.playoff_week_start || 15) - 1;
  }

  // Matchups for weeks 1..weekCount, as an array where index 0 = week 1.
  async function getMatchupsByWeek(season, weekCount) {
    const id = leagueIdFor(season);
    const weeks = await Promise.all(
      Array.from({ length: weekCount }, (_, i) =>
        fetchJson(`/league/${id}/matchups/${i + 1}`).catch(() => [])
      )
    );
    return weeks.map(wk => (Array.isArray(wk) ? wk : []));
  }

  return { fetchJson, leagueIdFor, getPlayers, playerName, getLeague, getLeagueInfo, getRegularSeasonWeeks, getDraftPicks, getTransactionsByWeek, getMatchupsByWeek };
})();
