// ================================================================
// league-history.js — league-history.html
// All-time regular-season standings, head-to-head rivalries, records
// and season-by-season finishes, from data/sleeper-archive.js
// (refresh it with: node tools/build-sleeper-archive.mjs).
// Names come from data/managers.js; ex-leaguers from data/history.js.
// ================================================================

(function () {
  const { esc } = FFB;
  const seasons = Object.entries(FFB.archive.seasons)
    .map(([year, s]) => ({ year: Number(year), ...s }))
    .sort((a, b) => a.year - b.year);
  const YEARS = seasons.map(s => s.year);
  const EX = new Set(FFB.history?.exLeaguers || []);

  // Sleeper user id → display name (managers.js, else their Sleeper username)
  const nameOf = uid => FFB.managers[uid]
    || [...seasons].reverse().map(s => s.users[uid]).find(Boolean)
    || 'Unknown';

  const pts = n => n.toFixed(2);
  const pct = n => (n * 100).toFixed(1) + '%';
  const winPct = r => { const g = r.w + r.l + r.t; return g ? (r.w + r.t / 2) / g : 0; };
  const record = r => `${r.w}-${r.l}${r.t ? '-' + r.t : ''}`;
  const when = g => `${g.year} Wk ${g.week}`;

  // ================================================================
  // 1. Flatten the archive into scores (every team, every week) and games (head-to-head)
  // ================================================================
  // result: 1 = team a won, -1 = team b won, 0 = tie — the OFFICIAL result.
  // A few old games were later re-scored by NFL stat corrections, so their
  // current scores point the other way (flipped: true); those keep the official
  // winner but are left out of score-margin records.
  const scores = [];   // { year, week, uid, pts }
  const games  = [];   // { year, week, a, ap, b, bp, result, flipped }
  seasons.forEach(s => {
    const flippedSet = new Set((s.flippedGames || []).map(([week, mid]) => `${week}|${mid}`));
    s.weeks.forEach((week, i) => {
      const weekNo = i + 1;
      const byMatchup = {};
      week.forEach(([uid, p, mid]) => {
        scores.push({ year: s.year, week: weekNo, uid, pts: p, weekScores: week });
        if (mid !== null) (byMatchup[mid] ||= []).push([uid, p]);
      });
      Object.entries(byMatchup).forEach(([mid, pair]) => {
        if (pair.length !== 2) return;
        const [[a, ap], [b, bp]] = pair;
        const flipped = flippedSet.has(`${weekNo}|${mid}`);
        const result = Math.sign(ap - bp) * (flipped ? -1 : 1);
        games.push({ year: s.year, week: weekNo, a, ap, b, bp, result, flipped });
      });
    });
  });

  // Per manager, per season
  const blank = () => ({ w: 0, l: 0, t: 0, pf: 0, pa: 0, apW: 0, apL: 0, apT: 0, games: 0 });
  const seasonStats = {};   // `${uid}|${year}` → stats
  const stat = (uid, year) => (seasonStats[`${uid}|${year}`] ||= { uid, year, ...blank() });

  games.forEach(g => {
    [[g.a, g.ap, g.bp, g.result], [g.b, g.bp, g.ap, -g.result]].forEach(([uid, mine, theirs, result]) => {
      const s = stat(uid, g.year);
      s.games++; s.pf += mine; s.pa += theirs;
      if (result > 0) s.w++; else if (result < 0) s.l++; else s.t++;
    });
  });
  // Prefer Sleeper's official season totals (points too — old games were re-scored since).
  seasons.forEach(season => Object.entries(season.official || {}).forEach(([uid, [w, l, t, pf, pa]]) => {
    const s = seasonStats[`${uid}|${season.year}`];
    if (s) Object.assign(s, { w, l, t, pf, pa, games: w + l + t });
  }));
  // All-play: each week, compare against every other team
  scores.forEach(sc => {
    const s = stat(sc.uid, sc.year);
    sc.weekScores.forEach(([other, p]) => {
      if (other === sc.uid) return;
      if (sc.pts > p) s.apW++; else if (sc.pts < p) s.apL++; else s.apT++;
    });
  });

  // Regular-season rank within each season (wins, then points for — Sleeper's default)
  YEARS.forEach(year => {
    Object.values(seasonStats)
      .filter(s => s.year === year)
      .sort((a, b) => winPct(b) - winPct(a) || b.pf - a.pf)
      .forEach((s, i) => { s.rank = i + 1; });
  });

  // Career totals
  const careers = {};
  Object.values(seasonStats).forEach(s => {
    const c = careers[s.uid] ||= { uid: s.uid, name: nameOf(s.uid), seasons: 0, playoffs: 0, titles: 0, titleYears: [], ...blank() };
    c.seasons++;
    for (const k of Object.keys(blank())) c[k] += s[k];
  });
  seasons.forEach(s => {
    s.playoffTeams.forEach(uid => { if (careers[uid]) careers[uid].playoffs++; });
    if (s.champion && careers[s.champion]) careers[s.champion].titleYears.push(s.year);
  });
  // Titles from before Sleeper (e.g. 2018 on ESPN) come from the Season Awards in data/history.js.
  (FFB.history?.awards || []).filter(a => a.year < YEARS[0]).forEach(a => {
    const c = Object.values(careers).find(c => c.name === a.first);
    if (c) c.titleYears.push(a.year);
  });
  Object.values(careers).forEach(c => { c.titleYears.sort(); c.titles = c.titleYears.length; });
  Object.values(careers).forEach(c => {
    c.winPct = winPct(c);
    c.apPct = winPct({ w: c.apW, l: c.apL, t: c.apT });
    c.luck = c.winPct - c.apPct;
    c.ppg = c.games ? c.pf / c.games : 0;
  });
  const careerList = Object.values(careers).sort((a, b) => b.winPct - a.winPct);

  // ================================================================
  // 2. Small sortable-table helper (click a header to sort, again to flip)
  // ================================================================
  function sortableTable(container, rows, columns, initial) {
    let key = initial, desc = true;
    function render() {
      const col = columns.find(c => c.key === key);
      const sorted = [...rows].sort((a, b) => {
        const av = col.value(a), bv = col.value(b);
        const cmp = typeof av === 'string' ? av.localeCompare(bv) : av - bv;
        return desc ? -cmp : cmp;
      });
      container.innerHTML = `<table><thead><tr><th>#</th>${columns.map(c => {
        const cls = c.key === key ? (desc ? 'sortable sorted-desc' : 'sortable sorted-asc') : 'sortable';
        return `<th class="${cls}" data-key="${c.key}" title="${esc(c.help || '')}">${c.label}</th>`;
      }).join('')}</tr></thead><tbody>${sorted.map((r, i) => `<tr><td class="rank-col">${i + 1}</td>${
        columns.map(c => `<td class="${c.cls || ''}">${c.show(r)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }
    container.addEventListener('click', e => {
      const th = e.target.closest('th[data-key]');
      if (!th) return;
      if (th.dataset.key === key) desc = !desc; else { key = th.dataset.key; desc = key !== 'name'; }
      render();
    });
    render();
  }

  // ================================================================
  // 3. All-time standings
  // ================================================================
  const signed = (n, digits = 1) => `<span class="${n > 0.0005 ? 'pos' : n < -0.0005 ? 'neg' : 'muted'}">${n > 0 ? '+' : ''}${(n * 100).toFixed(digits)}</span>`;
  const STANDINGS_COLUMNS = [
    { key: 'name',     label: 'Manager',      value: c => c.name,     show: c => esc(c.name), cls: 'name-col' },
    { key: 'seasons',  label: 'Seasons',      value: c => c.seasons,  show: c => c.seasons, cls: 'muted' },
    { key: 'w',        label: 'Record',       value: c => c.w,        show: c => record(c) },
    { key: 'winPct',   label: 'Win %',        value: c => c.winPct,   show: c => pct(c.winPct), cls: 'strong' },
    { key: 'pf',       label: 'Points For',   value: c => c.pf,       show: c => Math.round(c.pf).toLocaleString() },
    { key: 'pa',       label: 'Points Against', value: c => c.pa,     show: c => Math.round(c.pa).toLocaleString(), cls: 'muted' },
    { key: 'ppg',      label: 'PF / Game',    value: c => c.ppg,      show: c => pts(c.ppg) },
    { key: 'apPct',    label: 'All-Play',     value: c => c.apPct,    show: c => `${record({ w: c.apW, l: c.apL, t: c.apT })} <span class="muted">(${pct(c.apPct)})</span>`,
      help: 'Record if you played every team every week' },
    { key: 'luck',     label: 'Luck',         value: c => c.luck,     show: c => signed(c.luck),
      help: 'Win % minus All-Play % — positive means you won more than your scores deserved' },
    { key: 'playoffs', label: 'Playoffs',     value: c => c.playoffs, show: c => c.playoffs },
    { key: 'titles',   label: 'Titles',       value: c => c.titles,   show: c => c.titles ? `<span title="${c.titleYears.join(', ')}">${'🏆'.repeat(c.titles)}</span>` : '<span class="dim">—</span>',
      help: 'Championships — includes pre-Sleeper titles from Season Awards (Career Earnings page)' },
  ];
  sortableTable(document.getElementById('standings-wrap'), careerList.filter(c => !EX.has(c.name)), STANDINGS_COLUMNS, 'winPct');
  sortableTable(document.getElementById('standings-wrap-ex'), careerList.filter(c => EX.has(c.name)), STANDINGS_COLUMNS, 'winPct');

  // ================================================================
  // 4. Head-to-head rivalries
  // ================================================================
  const h2h = {};   // `${uid}|${opp}` → { w, l, t, pf, pa, games: [] }
  games.forEach(g => {
    [[g.a, g.ap, g.b, g.bp, g.result], [g.b, g.bp, g.a, g.ap, -g.result]].forEach(([me, mine, opp, theirs, result]) => {
      const r = h2h[`${me}|${opp}`] ||= { w: 0, l: 0, t: 0, pf: 0, pa: 0, games: [] };
      if (result > 0) r.w++; else if (result < 0) r.l++; else r.t++;
      r.pf += mine; r.pa += theirs;
      r.games.push({ year: g.year, week: g.week, mine, theirs, result, flipped: g.flipped });
    });
  });

  function buildRivalryGrid() {
    const people = careerList.filter(c => !EX.has(c.name));
    let html = '<table class="h2h-grid"><thead><tr><th>vs →</th>';
    people.forEach(p => { html += `<th class="h2h-col">${esc(p.name)}</th>`; });
    html += '</tr></thead><tbody>';
    people.forEach(row => {
      html += `<tr><td class="name-col">${esc(row.name)}</td>`;
      people.forEach(col => {
        if (row.uid === col.uid) { html += '<td class="h2h-self"></td>'; return; }
        const r = h2h[`${row.uid}|${col.uid}`];
        if (!r) { html += '<td class="dim">—</td>'; return; }
        const cls = r.w > r.l ? 'h2h-win' : r.w < r.l ? 'h2h-loss' : 'h2h-even';
        html += `<td class="h2h-cell ${cls}" data-a="${row.uid}" data-b="${col.uid}" title="${esc(row.name)} vs ${esc(col.name)} — click for details">${record(r)}</td>`;
      });
      html += '</tr>';
    });
    document.getElementById('rivalry-grid').innerHTML = html + '</tbody></table>';
  }

  function showRivalry(a, b) {
    const r = h2h[`${a}|${b}`];
    const out = document.getElementById('rivalry-detail');
    if (!r || a === b) { out.innerHTML = '<p class="section-note">These two have never played each other.</p>'; return; }
    const A = esc(nameOf(a)), B = esc(nameOf(b));
    const sortedGames = [...r.games].sort((x, y) => x.year - y.year || x.week - y.week);
    const scored = r.games.filter(g => !g.flipped);
    const biggest = (sign) => [...scored].sort((x, y) => sign * ((y.mine - y.theirs) - (x.mine - x.theirs)))[0];
    const bigA = biggest(1), bigB = biggest(-1);
    // current streak
    let streak = 0, streakWho = null;
    for (const g of [...sortedGames].reverse()) {
      const who = g.result > 0 ? A : g.result < 0 ? B : null;
      if (!who || (streakWho && who !== streakWho)) break;
      streakWho = who; streak++;
    }
    const n = r.games.length;
    out.innerHTML = `
      <div class="rivalry-card">
        <div class="rivalry-score"><span>${A}</span><strong>${r.w}</strong><em>–</em><strong>${r.l}</strong><span>${B}</span></div>
        ${r.t ? `<div class="section-note">${r.t} tie${r.t > 1 ? 's' : ''}</div>` : ''}
        <div class="rivalry-facts">
          <div><span class="fact-label">Avg score</span>${A} ${pts(r.pf / n)} – ${pts(r.pa / n)} ${B}</div>
          <div><span class="fact-label">Current streak</span>${streakWho ? `${streakWho} has won ${streak} straight` : '—'}</div>
          <div><span class="fact-label">${A}'s biggest win</span>${bigA && bigA.mine > bigA.theirs ? `${pts(bigA.mine)} – ${pts(bigA.theirs)} (${when(bigA)})` : '—'}</div>
          <div><span class="fact-label">${B}'s biggest win</span>${bigB && bigB.mine < bigB.theirs ? `${pts(bigB.theirs)} – ${pts(bigB.mine)} (${when(bigB)})` : '—'}</div>
        </div>
        <div class="fact-label">Every meeting</div>
        <div class="meetings">${sortedGames.map(g => `
          <span class="meeting ${g.result > 0 ? 'pos' : g.result < 0 ? 'neg' : 'muted'}" title="${A} ${pts(g.mine)} – ${pts(g.theirs)} ${B}${g.flipped ? ' · official result; a later stat correction changed the score' : ''}">${when(g)}: ${pts(g.mine)}–${pts(g.theirs)}${g.flipped ? '*' : ''}</span>`).join('')}
        </div>
        ${r.games.some(g => g.flipped) ? '<p class="section-note flip-note">* Official result — a later NFL stat correction changed the score.</p>' : ''}
      </div>`;
  }

  function setupRivalryPicker() {
    const selA = document.getElementById('rival-a'), selB = document.getElementById('rival-b');
    const options = careerList.map(c => `<option value="${c.uid}">${esc(c.name)}${EX.has(c.name) ? ' (ex)' : ''}</option>`).join('');
    selA.innerHTML = options; selB.innerHTML = options;
    selB.selectedIndex = 1;
    const update = () => showRivalry(selA.value, selB.value);
    selA.addEventListener('change', update);
    selB.addEventListener('change', update);
    document.getElementById('rivalry-grid').addEventListener('click', e => {
      const cell = e.target.closest('.h2h-cell');
      if (!cell) return;
      selA.value = cell.dataset.a; selB.value = cell.dataset.b;
      update();
      document.getElementById('rivalry-detail').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    update();
  }

  // ================================================================
  // 5. Records (top 3 each)
  // ================================================================
  function streaks() {
    const best = { win: [], loss: [] };
    Object.keys(careers).forEach(uid => {
      const results = games
        .filter(g => g.a === uid || g.b === uid)
        .map(g => ({ year: g.year, week: g.week, result: g.a === uid ? g.result : -g.result })) // 1 win, -1 loss, 0 tie
        .sort((x, y) => x.year - y.year || x.week - y.week);
      [['win', 1], ['loss', -1]].forEach(([kind, want]) => {
        let run = 0, start = null;
        results.forEach((r, i) => {
          if (r.result !== want) { run = 0; return; }
          if (!run) start = r;
          run++;
          const next = results[i + 1];
          if (!next || next.result !== want) best[kind].push({ uid, run, start, end: r });
        });
      });
    });
    return best;
  }

  function buildRecords() {
    const top = (list, by, n = 3) => [...list].sort(by).slice(0, n);
    const gameLine = g => {
      const aWon = g.ap >= g.bp;
      const [w, wp, l, lp] = aWon ? [g.a, g.ap, g.b, g.bp] : [g.b, g.bp, g.a, g.ap];
      return { who: esc(nameOf(w)), value: `${pts(wp)} – ${pts(lp)}`, detail: `vs ${esc(nameOf(l))} · ${when(g)}`, margin: wp - lp, wp, lp };
    };
    const allGames = games.filter(g => !g.flipped).map(g => ({ g, ...gameLine(g) })); // margins need trustworthy scores
    const seasonList = Object.values(seasonStats);
    const { win, loss } = streaks();
    const streakLine = s => ({ who: esc(nameOf(s.uid)), value: `${s.run} games`, detail: `${when(s.start)} → ${when(s.end)}` });
    const seasonLine = (s, value) => ({ who: esc(nameOf(s.uid)), value, detail: `${s.year} regular season` });
    const ppgOf = s => s.pf / (s.games || 1);
    const seasonPointsLine = s => ({ who: esc(nameOf(s.uid)), value: `${pts(ppgOf(s))}/gm`, detail: `${s.year} · ${pts(s.pf)} in ${s.games} games` });

    const RECORDS = [
      { title: '🔥 Highest Score', items: top(scores, (a, b) => b.pts - a.pts).map(s => ({ who: esc(nameOf(s.uid)), value: pts(s.pts), detail: when(s) })) },
      { title: '🧊 Lowest Score', items: top(scores, (a, b) => a.pts - b.pts).map(s => ({ who: esc(nameOf(s.uid)), value: pts(s.pts), detail: when(s) })) },
      { title: '💥 Biggest Blowout', items: top(allGames, (a, b) => b.margin - a.margin).map(x => ({ ...x, value: `+${pts(x.margin)}`, detail: `${x.value} ${x.detail}` })) },
      { title: '😬 Closest Game', items: top(allGames, (a, b) => a.margin - b.margin).map(x => ({ ...x, value: `+${pts(x.margin)}`, detail: `${x.value} ${x.detail}` })) },
      { title: '💔 Most Points in a Loss', items: top(allGames, (a, b) => b.lp - a.lp).map(x => {
          const loser = x.g.ap >= x.g.bp ? x.g.b : x.g.a;
          return { who: esc(nameOf(loser)), value: pts(x.lp), detail: `lost to ${x.who} (${pts(x.wp)}) · ${when(x.g)}` };
        }) },
      { title: '🍀 Fewest Points in a Win', items: top(allGames, (a, b) => a.wp - b.wp).map(x => ({ ...x, value: pts(x.wp), detail: `${x.detail} (${pts(x.lp)})` })) },
      // Ranked per game: 2019–2020 had 13-week regular seasons, later years 14.
      { title: '📈 Most Points in a Season', items: top(seasonList, (a, b) => ppgOf(b) - ppgOf(a)).map(s => seasonPointsLine(s)) },
      { title: '📉 Fewest Points in a Season', items: top(seasonList, (a, b) => ppgOf(a) - ppgOf(b)).map(s => seasonPointsLine(s)) },
      { title: '👑 Best Season Record', items: top(seasonList, (a, b) => winPct(b) - winPct(a) || b.pf - a.pf).map(s => seasonLine(s, record(s))) },
      { title: '🗑️ Worst Season Record', items: top(seasonList, (a, b) => winPct(a) - winPct(b) || a.pf - b.pf).map(s => seasonLine(s, record(s))) },
      { title: '🚀 Longest Win Streak', items: top(win, (a, b) => b.run - a.run).map(streakLine) },
      { title: '🪦 Longest Losing Streak', items: top(loss, (a, b) => b.run - a.run).map(streakLine) },
    ];

    document.getElementById('records-grid').innerHTML = RECORDS.map(rec => `
      <div class="record-card">
        <div class="record-title">${rec.title}</div>
        ${rec.items.map((it, i) => `
          <div class="record-row ${i === 0 ? 'record-top' : ''}">
            <span class="record-rank">${i + 1}</span>
            <span class="record-who">${it.who}<span class="record-detail">${it.detail}</span></span>
            <span class="record-value">${it.value}</span>
          </div>`).join('')}
      </div>`).join('');
  }

  // ================================================================
  // 6. Season-by-season finishes
  // ================================================================
  function buildFinishes() {
    const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
    const people = [...careerList].sort((a, b) => (EX.has(a.name) - EX.has(b.name)) || b.winPct - a.winPct);
    let html = '<table><thead><tr><th>Manager</th>';
    seasons.forEach(s => { html += `<th>${s.year}${s.complete ? '' : '*'}</th>`; });
    html += '</tr></thead><tbody>';
    people.forEach(p => {
      html += `<tr${EX.has(p.name) ? ' class="ex-row"' : ''}><td class="name-col">${esc(p.name)}</td>`;
      seasons.forEach(s => {
        const st = seasonStats[`${p.uid}|${s.year}`];
        if (!st) { html += '<td class="dim">—</td>'; return; }
        const champ = s.champion === p.uid;
        const playoffs = s.playoffTeams.includes(p.uid);
        html += `<td class="finish ${champ ? 'finish-champ' : playoffs ? 'finish-playoffs' : ''}">
          <span class="finish-rank">${champ ? '🏆 ' : ''}${ordinal(st.rank)}</span>
          <span class="finish-record">${record(st)}</span></td>`;
      });
      html += '</tr>';
    });
    document.getElementById('finishes-wrap').innerHTML = html + '</tbody></table>';
  }

  // ================================================================
  // 7. Final place each season (playoff + toilet bowl placement games),
  //    finished seasons only, with playoffCorrections applied
  // ================================================================
  function buildPlaces() {
    const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');
    const MEDAL = { 1: '🥇', 2: '🥈', 3: '🥉' };
    const done = seasons.filter(s => s.complete && s.finalPlaces);

    // year → { uid: place }, e.g. the 2022 3rd-place game was replayed
    const placesFor = s => {
      const places = { ...s.finalPlaces };
      (FFB.history?.playoffCorrections || []).filter(c => c.year === s.year).forEach(c => {
        const uidOf = place => Object.keys(places).find(u => places[u] === place);
        const winner = Object.keys(places).find(u => nameOf(u) === c.winner);
        const holder = uidOf(c.place);
        if (winner && holder && winner !== holder) [places[winner], places[holder]] = [places[holder], places[winner]];
      });
      return places;
    };
    const byYear = Object.fromEntries(done.map(s => [s.year, placesFor(s)]));

    const people = careerList.map(p => {
      const list = done.map(s => byYear[s.year][p.uid]).filter(Boolean);
      return { ...p, list, avg: list.length ? list.reduce((a, b) => a + b, 0) / list.length : 99,
               top3: list.filter(n => n <= 3).length };
    }).filter(p => p.list.length)
      .sort((a, b) => (EX.has(a.name) - EX.has(b.name)) || a.avg - b.avg);

    let html = '<table><thead><tr><th>Manager</th>';
    done.forEach(s => { html += `<th>${s.year}</th>`; });
    html += '<th>Avg</th><th>Top 3</th></tr></thead><tbody>';
    people.forEach(p => {
      html += `<tr${EX.has(p.name) ? ' class="ex-row"' : ''}><td class="name-col">${esc(p.name)}</td>`;
      done.forEach(s => {
        const place = byYear[s.year][p.uid];
        if (!place) { html += '<td class="dim">—</td>'; return; }
        const cls = place === 1 ? 'finish-champ' : place <= 3 ? 'finish-medal' : s.playoffTeams.includes(p.uid) ? 'finish-playoffs' : '';
        html += `<td class="finish ${cls}"><span class="finish-rank">${MEDAL[place] ? MEDAL[place] + ' ' : ''}${ordinal(place)}</span></td>`;
      });
      html += `<td class="finish"><span class="finish-rank">${p.avg.toFixed(1)}</span></td><td class="finish">${p.top3}</td></tr>`;
    });
    document.getElementById('places-wrap').innerHTML = html + '</tbody></table>';
  }

  // ================================================================
  // Tabs + page text
  // ================================================================
  FFB.setupTabs(); // deep-link: league-history.html#records

  const inProgress = seasons.filter(s => !s.complete).map(s => s.year);
  document.getElementById('year-range').textContent = `${YEARS[0]}–${YEARS[YEARS.length - 1]}`;
  document.getElementById('in-progress-note').textContent = inProgress.length
    ? `* ${inProgress.join(', ')} playoffs still in progress — regular season included, title not yet decided.` : '';

  buildRivalryGrid();
  setupRivalryPicker();
  buildRecords();
  buildFinishes();
  buildPlaces();
})();
