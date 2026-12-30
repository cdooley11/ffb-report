// ================================================================
// dashboard.js — dashboard.html (Current Roster / transaction history)
// Live from Sleeper. Supports ?season=YYYY for past seasons.
// ================================================================

(function () {
  const { esc } = FFB;
  const season = FFB.selectedSeason();
  const statusEl = document.getElementById('status');

  function setStatus(msg, isError = false) {
    statusEl.textContent = msg;
    statusEl.className = 'status-msg' + (isError ? ' error' : '');
    statusEl.hidden = false;
  }

  const TYPE_CLASS = {
    'DRAFTED':     'type-draft',
    'TRADED TO':   'type-trade-in',
    'TRADED FROM': 'type-trade-out',
    'WAIVER ADD':  'type-waiver',
    'FA ADD':      'type-fa',
    'DROPPED':     'type-drop',
  };

  // playerId → [{ week, type, detail }]
  const playerHistory = {};
  function addHistory(playerId, week, type, detail) {
    (playerHistory[playerId] ||= []).push({ week, type, detail });
  }

  function recordDraft(picks, team) {
    picks.forEach(pick => {
      if (!pick.player_id) return;
      addHistory(pick.player_id, 0, 'DRAFTED', `Round ${pick.round}, Pick ${pick.pick_no} by ${team(pick.roster_id)}`);
    });
  }

  function recordTransactions(txByWeek, team) {
    txByWeek.forEach((txs, idx) => {
      const week = idx + 1;
      txs.forEach(tx => {
        const adds  = tx.adds  || {};
        const drops = tx.drops || {};
        if (tx.type === 'trade') {
          Object.entries(adds).forEach(([pid, toId]) => {
            const fromId = drops[pid];
            addHistory(pid, week, 'TRADED TO',   team(toId));
            addHistory(pid, week, 'TRADED FROM', fromId ? team(fromId) : '?');
          });
        } else {
          Object.entries(adds).forEach(([pid, rosterId]) => {
            addHistory(pid, week, tx.type === 'waiver' ? 'WAIVER ADD' : 'FA ADD', team(rosterId));
          });
          Object.entries(drops).forEach(([pid, rosterId]) => {
            if (!adds[pid]) addHistory(pid, week, 'DROPPED', `from ${team(rosterId)}`);
          });
        }
      });
    });
  }

  function playerSectionHtml(pid, playersDB) {
    const p = playersDB[pid] || {};
    const history = (playerHistory[pid] || []).sort((a, b) => a.week - b.week);

    const txRows = history.length === 0
      ? '<div class="no-transactions">No transactions found</div>'
      : history.map(h => `
          <div class="transaction">
            <span class="transaction-week">${h.week === 0 ? 'Week 0 (Draft)' : `Week ${h.week}`}</span>
            <span class="transaction-type ${TYPE_CLASS[h.type] || ''}">${h.type}</span>
            <span class="transaction-details">${esc(h.detail)}</span>
          </div>`).join('')
        + `<div class="transaction-count">Total: ${history.length} transaction(s)</div>`;

    return `
      <div class="player-info">
        <div class="player-name">${esc(FFB.sleeper.playerName(p, pid))}</div>
        <div class="player-meta">
          <span class="position-badge">${esc(p.position || '—')}</span>
          <span class="team-badge">${esc(p.team || 'FA')}</span>
          <span class="player-id">ID: ${esc(pid)}</span>
        </div>
      </div>
      <div class="transactions">${txRows}</div>`;
  }

  function buildUI(rosters, ownerName, playersDB) {
    const select    = document.getElementById('teamSelect');
    const container = document.getElementById('roster-container');
    select.innerHTML = '';
    container.innerHTML = '';

    rosters
      .sort((a, b) => a.roster_id - b.roster_id)
      .forEach((roster, idx) => {
        const name    = ownerName[roster.roster_id];
        const players = [...new Set([...(roster.players || []), ...(roster.reserve || [])])]; // IR players appear in both lists

        const opt = document.createElement('option');
        opt.value       = roster.roster_id;
        opt.textContent = `Roster ${roster.roster_id} — ${name} (${players.length} players)`;
        select.appendChild(opt);

        const card = document.createElement('div');
        card.className = 'roster-card' + (idx === 0 ? ' active' : '');
        card.id        = `roster-${roster.roster_id}`;
        card.innerHTML = `
          <div class="roster-header">
            <div class="roster-title">
              <div class="roster-number">${roster.roster_id}</div>
              <div>
                <div>${esc(name)}</div>
                <div class="player-count">${players.length} players</div>
              </div>
            </div>
          </div>
          <div class="players-grid">
            ${players.map(pid => `<div class="player-section">${playerSectionHtml(pid, playersDB)}</div>`).join('')}
          </div>`;
        container.appendChild(card);
      });

    select.addEventListener('change', () => {
      document.querySelectorAll('.roster-card').forEach(c =>
        c.classList.toggle('active', c.id === `roster-${select.value}`));
    });
  }

  async function init() {
    try {
      setStatus('⏳ Loading player database...');
      const playersDB = await FFB.sleeper.getPlayers(() => setStatus('⏳ Downloading player database (one-time, ~5MB)...'));

      setStatus('⏳ Fetching league info...');
      const { rosters, ownerName } = await FFB.sleeper.getLeague(season);
      const team = rosterId => ownerName[rosterId] || `Roster ${rosterId}`;

      setStatus('⏳ Fetching draft picks...');
      recordDraft(await FFB.sleeper.getDraftPicks(season), team);

      setStatus(`⏳ Fetching transactions (weeks 1–${FFB.league.transactionWeeks})...`);
      recordTransactions(await FFB.sleeper.getTransactionsByWeek(season), team);

      setStatus('⏳ Rendering...');
      buildUI(rosters, ownerName, playersDB);
      statusEl.hidden = true;
    } catch (err) {
      setStatus(`Error: ${err.message}`, true);
    }
  }

  init();
})();
