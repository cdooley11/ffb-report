// ================================================================
// keeper-calculator.js — keeper-calculator.html
// Live from Sleeper, always the CURRENT season (it answers "what does
// each player cost to keep NEXT year?"). Rules: Fantasy-Football-Keeper-Rules.html
// ================================================================

(function () {
  const { esc } = FFB;
  const season = FFB.league.currentSeason;
  const statusEl = document.getElementById('status');

  function setStatus(msg, isError = false) {
    statusEl.textContent = msg;
    statusEl.className = 'status-msg' + (isError ? ' error' : '');
    statusEl.hidden = false;
  }

  // playerId → [{ week, type: DRAFTED|DROP|WAIVER|FA|TRADE, roster_id, round?, isKeeper? }]
  const playerEvents = {};
  function addEvent(playerId, week, type, extra) {
    (playerEvents[playerId] ||= []).push({ week, type, ...extra });
  }

  // Returns { keeperRound, isFa, draftRound, notEligible }
  //   keeperRound: the round the player costs to keep next year
  //   isFa:        true if that round came from the FA rule (not draft progression)
  //   notEligible: true if he was KEPT with a 1st-round pick this season — per the
  //                League Rules he goes back into the draft next year (Sleeper marks
  //                keeper picks with is_keeper, so this is detected automatically)
  function computeKeeperInfo(playerId) {
    const events = (playerEvents[playerId] || []).slice().sort((a, b) => a.week - b.week);

    let draftRound = null;   // current basis round (null = no draft event found yet)
    let keptInRound1 = false;
    let lastDroppedBy = null;

    for (const ev of events) {
      if (ev.type === 'DRAFTED') {
        draftRound = ev.round;
        keptInRound1 = ev.round === 1 && ev.isKeeper;
        lastDroppedBy = null;
      } else if (ev.type === 'DROP') {
        lastDroppedBy = ev.roster_id;
      } else if (ev.type === 'WAIVER' || ev.type === 'FA') {
        // Same team dropping and re-adding keeps the draft basis; anyone else → FA rule.
        if (lastDroppedBy === null || lastDroppedBy !== ev.roster_id) { draftRound = null; keptInRound1 = false; }
        lastDroppedBy = null;
      } else if (ev.type === 'TRADE') {
        // Trade moves the player but preserves the draft-round basis
        lastDroppedBy = null;
      }
    }

    if (draftRound !== null) {
      // Regular draft progression: next year's keeper round = draftRound - 1
      return { keeperRound: draftRound - 1, isFa: false, draftRound, notEligible: keptInRound1 };
    }
    // FA rule: keeper round is always 7 (regardless of any prior draft round on a different team)
    return { keeperRound: 7, isFa: true, draftRound: null };
  }

  function keeperLabel({ keeperRound, isFa, draftRound, notEligible }) {
    if (notEligible)       return { text: '🚫 Not Eligible',           cls: 'ineligible',
                                    note: 'Kept with a 1st-round pick — must be released to the draft' };
    if (keeperRound <= 0)  return { text: '🔒 Franchise Only',         cls: 'franchise'  };
    if (keeperRound === 1) return { text: 'Round 1 ⚠️',                cls: 'round1'     };
    if (isFa)              return { text: `Round ${keeperRound} (FA)`, cls: 'fa'         };
    // NOTE: transition-year rule from the 2026→2027 switch (see League Rules page).
    if (draftRound >= 13)  return { text: 'Franchise / Round 1',       cls: 'transition' };
    return                        { text: `Round ${keeperRound}`,      cls: 'normal'     };
  }

  function recordDraft(picks) {
    picks.forEach(pick => {
      if (pick.player_id) addEvent(pick.player_id, 0, 'DRAFTED', { round: pick.round, roster_id: pick.roster_id, isKeeper: !!pick.is_keeper });
    });
  }

  function recordTransactions(txByWeek) {
    txByWeek.forEach((txs, idx) => {
      const week = idx + 1;
      txs.forEach(tx => {
        const adds  = tx.adds  || {};
        const drops = tx.drops || {};
        const addType = tx.type === 'trade' ? 'TRADE' : tx.type === 'waiver' ? 'WAIVER' : 'FA';
        Object.entries(adds).forEach(([pid, rosterId]) => addEvent(pid, week, addType, { roster_id: rosterId }));
        Object.entries(drops).forEach(([pid, rosterId]) => {
          if (!adds[pid]) addEvent(pid, week, 'DROP', { roster_id: rosterId });
        });
      });
    });
  }

  function buildUI(rosters, ownerName, playersDB) {
    const select = document.getElementById('teamSelect');
    const grid   = document.getElementById('keeper-grid');
    select.innerHTML = '';
    grid.innerHTML   = '';

    rosters.sort((a, b) => a.roster_id - b.roster_id).forEach((roster, idx) => {
      const players = [...new Set([...(roster.players || []), ...(roster.reserve || [])])]; // IR players appear in both lists

      const opt = document.createElement('option');
      opt.value = roster.roster_id;
      opt.textContent = `${ownerName[roster.roster_id]}  (${players.length} players)`;
      select.appendChild(opt);

      // Not-eligible last, franchise-only first, then by keeper round ascending
      const sorted = players
        .map(pid => ({ pid, ...computeKeeperInfo(pid) }))
        .sort((a, b) => {
          if (a.notEligible !== b.notEligible) return a.notEligible ? 1 : -1;
          if (a.keeperRound <= 0 && b.keeperRound > 0) return -1;
          if (b.keeperRound <= 0 && a.keeperRound > 0) return  1;
          return a.keeperRound - b.keeperRound;
        });

      sorted.forEach(info => {
        const p = playersDB[info.pid] || {};
        const { text, cls, note } = keeperLabel(info);

        const card = document.createElement('div');
        card.className = 'keeper-card' + (idx === 0 ? ' active' : '');
        card.dataset.roster = roster.roster_id;
        card.innerHTML = `
          <span class="keeper-player-name">${esc(FFB.sleeper.playerName(p, info.pid, `ID ${info.pid}`))}</span>
          <span class="keeper-cost ${cls}">${text}</span>
          <div class="keeper-player-meta">
            <span class="keeper-badge pos">${esc(p.position || '?')}</span>
            <span class="keeper-badge nfl">${esc(p.team || 'FA')}</span>
          </div>
          ${note ? `<span class="keeper-note">${note}</span>` : ''}`;
        if (info.notEligible) card.classList.add('not-eligible');
        grid.appendChild(card);
      });
    });

    select.addEventListener('change', () => {
      document.querySelectorAll('.keeper-card').forEach(c =>
        c.classList.toggle('active', c.dataset.roster === select.value));
    });
  }

  async function init() {
    try {
      setStatus('⏳ Loading player database...');
      const playersDB = await FFB.sleeper.getPlayers(() => setStatus('⏳ Downloading player database (one-time, ~5 MB)...'));

      setStatus('⏳ Fetching league data...');
      const { rosters, ownerName } = await FFB.sleeper.getLeague(season);

      setStatus('⏳ Fetching draft picks...');
      recordDraft(await FFB.sleeper.getDraftPicks(season));

      setStatus(`⏳ Fetching transactions (weeks 1–${FFB.league.transactionWeeks})...`);
      recordTransactions(await FFB.sleeper.getTransactionsByWeek(season));

      setStatus('⏳ Building rosters...');
      buildUI(rosters, ownerName, playersDB);
      statusEl.hidden = true;
      document.getElementById('controls').hidden = false;
    } catch (err) {
      setStatus(`⚠️ Error: ${err.message}`, true);
    }
  }

  init();
})();
