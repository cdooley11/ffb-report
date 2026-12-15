// ================================================================
// commish-note.js — CommishNote.html
// Data: data/hall-of-glory.js (all-time), data/seasons/YYYY.js (per season, loaded automatically)
// Supports ?season=YYYY to view a past season's standings + weekly winners.
// ================================================================

(function () {
  const { esc } = FFB;
  const season = FFB.selectedSeason();

  function photoCard({ heading, img, alt, name, extra = '' }) {
    return `
      <div class="week-num">${esc(heading)}</div>
      <div class="week-photo-area">
        <img alt="${esc(alt)}" src="${esc(img)}" loading="lazy">
      </div>
      <span class="week-name-label">${esc(name)}</span>
      ${extra}`;
  }

  // ---- Hall of Glory ----
  // Newest champion first, then the newest Beer Mile "winner", then older champions.
  function renderHallOfGlory() {
    const { champions, beerMile } = FFB.hallOfGlory;
    const cards = champions.map(c => ({
      icon: '🏆', label: `${c.year} Champion`, cls: 'card-champion', color: c.color, name: c.name, img: c.img,
    }));
    if (beerMile.length) {
      const latest = beerMile[0];
      cards.splice(1, 0, {
        icon: '🍺🏃', label: `${latest.year} Beer Mile`, cls: 'card-loser', color: 'red', name: latest.name, img: latest.img,
      });
    }

    const grid = document.getElementById('honors-grid');
    cards.forEach(h => {
      const card = document.createElement('div');
      card.className = `honor-card ${h.cls}`;
      card.innerHTML = `
        <span class="honor-icon">${h.icon}</span>
        <span class="honor-label">${esc(h.label)}</span>
        <div class="photo-upload-area">
          <img alt="${esc(h.label)} — ${esc(h.name)}" src="${esc(h.img)}" loading="lazy">
        </div>
        <span class="honor-team-label ${esc(h.color)}">${esc(h.name)}</span>`;
      grid.appendChild(card);
    });
  }

  // ---- Best Record vs All (live from Sleeper) ----
  // Each week, every team "plays" every other team: beat them = W, lose = L.
  async function renderVsAllStandings() {
    const tbody = document.getElementById('vsall-standings');
    tbody.innerHTML = '<tr><td colspan="5" class="table-msg">⏳ Loading standings...</td></tr>';
    try {
      const { rosters, teamName } = await FFB.sleeper.getLeague(season);
      const matchupsByWeek = await FFB.sleeper.getMatchupsByWeek(season);

      const record = {};
      rosters.forEach(r => { record[r.roster_id] = { w: 0, l: 0, pf: 0 }; });

      matchupsByWeek.forEach(week => {
        // Skip weeks not yet played (all scores are 0)
        if (!week.length || week.every(m => !m.points)) return;
        week.forEach(team => {
          const rec = record[team.roster_id];
          if (!rec) return;
          const tp = team.points || 0;
          week.forEach(other => {
            if (team.roster_id === other.roster_id) return;
            const op = other.points || 0;
            if (tp > op) rec.w++;
            else if (tp < op) rec.l++;
            // exact tie: no change (extremely rare)
          });
          rec.pf += tp;
        });
      });

      const sorted = Object.entries(record)
        .map(([rid, r]) => ({ name: teamName[rid] || `Roster ${rid}`, ...r }))
        .sort((a, b) => b.w - a.w || a.l - b.l || b.pf - a.pf);

      tbody.innerHTML = sorted.map((team, i) => `
        <tr>
          <td class="rank-num">${i + 1}</td>
          <td><span class="s-name">${esc(team.name)}</span></td>
          <td class="center"><span class="s-wl">${team.w}</span></td>
          <td class="center"><span class="s-wl">${team.l}</span></td>
          <td class="center s-pf">${team.pf.toFixed(1)}</td>
        </tr>`).join('');
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="5" class="table-msg error">⚠️ ${esc(err.message)}</td></tr>`;
    }
  }

  // ---- Weekly high-score winners ----
  // Loads data/seasons/<season>.js on demand, so a new season only needs its file to exist.
  function renderWeeklyWinners() {
    const grid = document.getElementById('weeks-grid');
    const script = document.createElement('script');
    script.src = `data/seasons/${season}.js`;
    script.onerror = () => {
      grid.innerHTML = `<p class="table-msg">No weekly winners yet — create data/seasons/${season}.js</p>`;
    };
    script.onload = () => {
      (FFB.seasons[season]?.weeklyWinners || []).forEach((wk, i) => {
        const card = document.createElement('div');
        card.className = 'week-card';
        card.innerHTML = photoCard({
          heading: `Week ${i + 1}`, img: wk.img, alt: `Week ${i + 1} winner — ${wk.name}`, name: wk.name,
        });
        grid.appendChild(card);
      });
    };
    document.head.appendChild(script);
  }

  // ---- Beer Mile ----
  // Shown oldest → newest.
  function renderBeerMile() {
    const grid = document.getElementById('beermile-grid');
    [...FFB.hallOfGlory.beerMile].sort((a, b) => a.year - b.year).forEach(bm => {
      const card = document.createElement('div');
      card.className = 'week-card';
      card.innerHTML = photoCard({
        heading: String(bm.year), img: bm.img, alt: `${bm.year} Beer Mile — ${bm.name}`, name: bm.name,
        extra: `<span class="beermile-time">${esc(bm.time)}</span>`,
      });
      grid.appendChild(card);
    });
  }

  // ---- Tabs (deep-link with CommishNote.html#beermile) ----
  function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `tab-${btn.dataset.tab}`));
      });
    });

    const hash = location.hash.slice(1);
    const target = hash && document.querySelector(`.tab-btn[data-tab="${CSS.escape(hash)}"]`);
    if (target) {
      target.click();
      document.querySelector('.tab-nav').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  renderHallOfGlory();
  renderVsAllStandings();
  renderWeeklyWinners();
  renderBeerMile();
  setupTabs();
})();
