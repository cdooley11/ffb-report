// ================================================================
// history.js — the Career Earnings tab on index.html (Payouts / Career Earnings / Season Awards / Weekly Highs)
// Data: data/history.js, plus payouts from data/league.js. Years, totals and weekly-win counts are all
// calculated from that file, so adding a season there is all it takes.
// ================================================================

(function () {
  const { esc } = FFB;
  const { players, awards, weeklyHighs, exLeaguers } = FFB.history;

  // Every year that appears anywhere in the data, oldest first.
  const YEARS = [...new Set([
    ...awards.map(a => a.year),
    ...Object.keys(weeklyHighs).map(Number),
    ...players.flatMap(p => Object.keys(p.earnings).map(Number)),
  ])].sort((a, b) => a - b);
  // Earnings columns only for years with earnings entered (the current season's
  // weekly highs can be filled in before its earnings are).
  const EARN_YEARS = YEARS.filter(y => players.some(p => p.earnings[y] !== undefined));

  // Playoff record in the money (Sleeper era), from the playoff bracket in
  // data/sleeper-archive.js, with playoffCorrections applied. Finished seasons only.
  const playoffRecord = {};   // name → { w, l }
  const nameOf = uid => FFB.managers?.[uid] || uid;
  Object.entries(FFB.archive?.seasons || {}).forEach(([year, season]) => {
    if (!season.complete) return;
    (season.moneyGames || []).forEach(([, place, winUid, loseUid]) => {
      let [winner, loser] = [nameOf(winUid), nameOf(loseUid)];
      const fix = (FFB.history.playoffCorrections || []).find(c => c.year === Number(year) && c.place === place);
      if (fix && fix.winner === loser) [winner, loser] = [loser, winner];
      (playoffRecord[winner] ||= { w: 0, l: 0 }).w++;
      (playoffRecord[loser]  ||= { w: 0, l: 0 }).l++;
    });
  });

  // Derived per-player stats
  players.forEach(p => {
    p.total = Object.values(p.earnings).reduce((sum, v) => sum + v, 0);
    p.weeklyWins = Object.values(weeklyHighs).flat().filter(n => n === p.name).length;
    const po = playoffRecord[p.name];
    p.playoff = po ? `${po.w}-${po.l}` : '—';
  });

  document.getElementById('year-range').textContent = `${YEARS[0]}–${YEARS[YEARS.length - 1]}`;

  // ---- PAYOUT BREAKDOWN ----
  function buildPayouts() {
    const fmt = n => '$' + n.toLocaleString('en-US');
    const payouts = FFB.league.payouts.map(p => ({ ...p, total: p.amount * (p.times || 1) }));
    const pool = payouts.reduce((sum, p) => sum + p.total, 0);

    document.getElementById('payout-grid').innerHTML = payouts.map(p => `
      <div class="payout-tile">
        <span class="payout-label">${esc(p.label)}</span>
        <span class="payout-amount">${fmt(p.total)}</span>
        ${p.times ? `<span class="payout-detail">${p.times} × ${fmt(p.amount)}</span>` : ''}
      </div>`).join('') + `
      <div class="payout-tile payout-total">
        <span class="payout-label">Total Prize Pool</span>
        <span class="payout-amount">${fmt(pool)}</span>
      </div>`;
  }

  // ---- EARNINGS TABLE ----
  const EX = new Set(exLeaguers);
  let sortKey = 'total';
  let descending = true;

  function fmtMoney(v) {
    if (v === null || v === undefined) return '<span class="dim">—</span>';
    const cls = v > 0 ? 'pos' : v < 0 ? 'neg' : 'muted';
    const sign = v > 0 ? '+' : '';
    return `<span class="${cls}">${sign}$${Math.abs(v)}</span>`;
  }

  function sortValue(p) {
    if (sortKey === 'total' || sortKey === 'weeklyWins') return p[sortKey];
    return p.earnings[sortKey.slice(1)] ?? -9999; // 'y2024' → earnings[2024]
  }

  function sortPlayers(list) {
    return [...list].sort((a, b) => {
      if (sortKey === 'name') return (descending ? -1 : 1) * a.name.localeCompare(b.name);
      return descending ? sortValue(b) - sortValue(a) : sortValue(a) - sortValue(b);
    });
  }

  function buildTable(list, rankPool) {
    const colDefs = [
      { key: 'rank',       label: '#',                                  sort: false },
      { key: 'name',       label: 'Player',                             sort: true  },
      ...EARN_YEARS.map(y => ({ key: `y${y}`, label: String(y),             sort: true  })),
      { key: 'total',      label: 'Total',                              sort: true  },
      { key: 'weeklyWins', label: 'Weekly Payouts Won',                 sort: true  },
      { key: 'playoff',    label: "Playoff Record in the Money ('19-)", sort: false },
    ];

    let html = '<table><thead><tr>';
    colDefs.forEach(c => {
      if (!c.sort) {
        html += `<th>${c.label}</th>`;
      } else {
        let cls = 'sortable';
        if (sortKey === c.key) cls += descending ? ' sorted-desc' : ' sorted-asc';
        html += `<th class="${cls}" data-sort="${c.key}">${c.label}</th>`;
      }
    });
    html += '</tr></thead><tbody>';

    const byTotal = [...rankPool].sort((a, b) => b.total - a.total);
    const trophies = ['🥇', '🥈', '🥉'];

    list.forEach((p, idx) => {
      const totalRank = byTotal.indexOf(p);
      const rankDisplay = sortKey === 'total' && descending && totalRank < 3 ? trophies[totalRank] : idx + 1;
      const totalCls = 'total-col ' + (p.total > 0 ? 'pos' : p.total < 0 ? 'neg' : 'muted');
      const totalStr = (p.total > 0 ? '+' : '') + '$' + Math.abs(p.total);

      html += `<tr>
        <td class="rank-col">${rankDisplay}</td>
        <td class="name-col">${esc(p.name)}</td>
        ${EARN_YEARS.map(y => `<td>${fmtMoney(p.earnings[y])}</td>`).join('')}
        <td class="${totalCls}">${totalStr}</td>
        <td class="muted">${p.weeklyWins}</td>
        <td class="muted">${esc(p.playoff)}</td>
      </tr>`;
    });

    return html + '</tbody></table>';
  }

  function buildEarningsTables() {
    const active = players.filter(p => !EX.has(p.name));
    const ex     = players.filter(p =>  EX.has(p.name));
    document.getElementById('earnings-wrap').innerHTML    = buildTable(sortPlayers(active), active);
    document.getElementById('earnings-wrap-ex').innerHTML = buildTable(sortPlayers(ex), ex);
  }

  // Click a sortable column header to sort; click again to flip direction.
  document.getElementById('sub-career').addEventListener('click', e => {
    const th = e.target.closest('th[data-sort]');
    if (!th) return;
    const key = th.dataset.sort;
    if (sortKey === key) {
      descending = !descending;
    } else {
      sortKey = key;
      descending = key !== 'name';
    }
    buildEarningsTables();
  });

  // ---- AWARDS TABLE ----
  function buildAwardsTable() {
    const rows = [
      { key: 'first',      label: '🥇 1st Place'          },
      { key: 'second',     label: '🥈 2nd Place'          },
      { key: 'third',      label: '🥉 3rd Place'          },
      { key: 'bestRecord', label: '📈 Best Record'        },
      { key: 'bestVsAll',  label: '⚔️ Best Record vs All' },
      { key: 'survivor',   label: '🎯 Survivor'           },
    ];

    let html = '<table><thead><tr><th>Award</th>';
    YEARS.forEach(y => { html += `<th>${y}</th>`; });
    html += '</tr></thead><tbody>';

    rows.forEach(row => {
      html += `<tr><td class="award-label">${row.label}</td>`;
      YEARS.forEach(y => {
        const entry = awards.find(a => a.year === y);
        const val = entry ? entry[row.key] : null;
        html += !val || val === '—'
          ? '<td class="dim">—</td>'
          : `<td class="award-val">${esc(val)}</td>`;
      });
      html += '</tr>';
    });

    document.getElementById('awards-wrap').innerHTML = html + '</tbody></table>';
  }

  // ---- WEEKLY HIGHS ----
  function buildWeeklyHighs() {
    const maxWeeks = Math.max(...YEARS.map(y => (weeklyHighs[y] || []).length));

    let html = '<table><thead><tr><th>Week</th>';
    YEARS.forEach(y => { html += `<th>${y}</th>`; });
    html += '</tr></thead><tbody>';

    for (let wi = 0; wi < maxWeeks; wi++) {
      html += `<tr><td class="wk-label">WEEK ${wi + 1}</td>`;
      YEARS.forEach(y => {
        const winner = (weeklyHighs[y] || [])[wi];
        html += winner ? `<td class="wk-winner">${esc(winner)}</td>` : '<td class="dim">—</td>';
      });
      html += '</tr>';
    }

    document.getElementById('weekly-wrap').innerHTML = html + '</tbody></table>';
  }

  // Sub-tabs inside the Career Earnings tab. Deep links: index.html#earnings, #career, #awards, #weekly
  FFB.setupTabs({ nav: '.sub-nav', prefix: 'sub-', parent: 'earnings', scrollOnHash: true });

  buildPayouts();
  buildEarningsTables();
  buildAwardsTable();
  buildWeeklyHighs();
})();
