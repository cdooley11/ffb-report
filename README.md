# Boys Club Fantasy Football League — Commissioner Hub

A small static website for the league: hall of glory, weekly payouts, career earnings,
keeper rules, a keeper calculator, and roster transaction history. It's plain HTML, CSS and
JavaScript, with no build step and nothing to install.

- **Live data** (standings, rosters, transactions, keepers) comes straight from the
  [Sleeper API](https://docs.sleeper.com) every time a page loads.
- **History** (earnings, champions, weekly winners, photos) lives in small, easy-to-edit
  files in `data/`.

## Pages

| Page | What it shows | Data comes from |
|---|---|---|
| `index.html` | **Home page = the Commish Note**: Hall of Glory, Best Record vs All, weekly high scores, Beer Mile | `data/hall-of-glory.js`, `data/seasons/YYYY.js`, Sleeper |
| `history.html` | Career Earnings: season payout breakdown, career earnings, season awards, weekly highs (all years) | `data/history.js`, payouts in `data/league.js` |
| `Fantasy-Football-Keeper-Rules.html` | League Rules: general league rules + keeper rules | Typed into the page |
| `keeper-calculator.html` | What each rostered player costs to keep next year | Sleeper (current season only) |
| `dashboard.html` | Every roster's draft/trade/waiver/FA history | Sleeper |
| `CommishNote.html` | Just a redirect to `index.html`, so old links and bookmarks keep working | — |

## Folder layout

```
data/                    ← the only files you normally edit
  league.js              ← current season, Sleeper league IDs, payouts (edit once a year)
  history.js             ← every finished season: earnings, awards, weekly highs
  hall-of-glory.js       ← champions + Beer Mile results (with photos)
  seasons/2026.js        ← this season's weekly high-score winners (with photos)
scripts/
  common.js              ← site nav, season helpers, HTML escaping (shared by every page)
  sleeper.js             ← all Sleeper API calls (shared)
  commish-note.js, history.js, keeper-calculator.js, dashboard.js  ← one per page
styles/
  base.css               ← colors, background, nav (shared by every page)
  <page>.css             ← styles for one page only
Photos/                  ← all images
```

## Viewing it

- **On your computer:** double-click `index.html`. Everything works straight from the
  folder, with no server needed.
- **Online:** if the repo is published with GitHub Pages, pushing to `main` updates the site.

---

## During the season: weekly updates

After each week's high score is decided:

1. Put the photo in `Photos/` (see [Photos](#photos)).
2. In `data/seasons/2026.js`, change that week's entry:
   ```js
   { name: 'Alec T', img: 'Photos/alec1.jpg' },   // Week 1
   ```

Best Record vs All, rosters and the keeper calculator update themselves from Sleeper.

## End of season checklist (after week 17 / the championship)

Add the finished season to the permanent history. Nothing below is calculated from Sleeper,
so this is what keeps the season around forever.

**1. `data/history.js`**, three spots:

- **`players`**: add the year to every player who played, using their net $ after the entry fee:
  ```js
  { name: 'Zach', playoff: '11-6', earnings: { 2018: -60, /* … */ 2025: 225, 2026: 140 } },
  ```
  Update `playoff` if their record in the money changed. Add a new player as a new line.
  If someone leaves the league, add their name to `exLeaguers`.
- **`awards`**: add one row:
  ```js
  { year: 2026, first: 'Zach', second: 'Alec', third: 'Don', bestRecord: 'Alec', bestVsAll: 'Zach', survivor: '—' },
  ```
- **`weeklyHighs`**: add the 17 weekly winners, using the same short names as `players`:
  ```js
  2026: ['Alec', 'Christian', 'Alec', /* … 17 total */],
  ```
  The names must match `players` exactly (e.g. `'BP'`, not `'Peters'`), or that week
  won't count toward their "Weekly Payouts Won".

Totals, rankings, the year columns and "Weekly Payouts Won" all update automatically.

**2. `data/hall-of-glory.js`**: add the champion and the Beer Mile result at the **top** of each list:
```js
champions: [
  { year: 2026, name: 'Alec Todryk', color: 'gold', img: 'Photos/alec2026.jpg' },
  …
beerMile: [
  { year: 2026, name: 'Don Heimer', time: '9 min 12 sec', img: 'Photos/don-beermile-2026.jpg' },
  …
```

**3. Check it**: open `history.html` and `index.html` and make sure the new year shows up.

## Starting a new season (e.g. 2027)

Do this once the new Sleeper league exists (Sleeper gives every season a **new league ID**,
even when you renew the league).

1. **Find the new league ID**: open the league on sleeper.com. The URL looks like
   `sleeper.com/leagues/1385115148011716609/…`, and the long number is the ID.
2. **`data/league.js`**: bump the season and **add** the ID. Keep the old ones, because they're
   how past seasons stay viewable:
   ```js
   currentSeason: 2027,
   sleeperLeagueIds: {
     2026: '1385115148011716609',
     2027: '<new id>',
   },
   ```
3. **New weekly-winners file**: copy `data/seasons/2026.js` to `data/seasons/2027.js`. Change
   `FFB.seasons[2026]` to `FFB.seasons[2027]` and clear out the entries. The home page
   loads the right file on its own, so there's no HTML to edit.
4. **Review anything that changed**: `payouts` in `data/league.js`, and the League Rules
   page (`Fantasy-Football-Keeper-Rules.html`; its keeper section describes the 2026→2027 transition).
5. **Keeper calculator**: `scripts/keeper-calculator.js` has a transition-year label
   ("Franchise / Round 1" for players drafted in rounds 13–14) tied to the 2026→2027
   rule change. Revisit it if the rules have moved on.

That's it. The nav ("2028 Keeper Calculator"), page titles and footers all follow `currentSeason`.

## Looking at past seasons

Pages backed by Sleeper accept `?season=YYYY`, as long as that year's league ID is in `data/league.js`:

- `index.html?season=2026` shows 2026's Best Record vs All and weekly winners
- `dashboard.html?season=2026` shows 2026's rosters and transactions

With no `?season` (or an unknown year), they show the current season.
The keeper calculator always uses the current season.

## Adding older seasons (before 2026)

- **Earnings / awards / weekly highs**: these already go back to 2018 in `data/history.js`. To add
  an older year, add it the same way as in the end-of-season checklist. New columns appear automatically.
- **Weekly winner photos for an old year**: create `data/seasons/2024.js` (same format as 2026),
  then add that year's league ID to `sleeperLeagueIds` so `index.html?season=2024` works.
- **Finding an old Sleeper league ID**: every league links to the previous season. Open
  `https://api.sleeper.app/v1/league/<this season's id>` in a browser and look for `previous_league_id`.
  Repeat with that ID to go back further.

## Photos

- Put images in `Photos/` and reference them as `Photos/name.jpg`.
- **Names are case-sensitive online**: `Zach1.JPG` and `zach1.jpg` are different files on GitHub Pages
  even though they're the same on a Mac. Copy the file name exactly. Lowercase is easiest.
- **Keep them small**: phone photos are 3–5 MB, and the home page shows about 30 of them. Shrink a
  photo to 1200px and save it as JPEG with macOS's built-in tool:
  ```sh
  sips -s format jpeg -s formatOptions 80 -Z 1200 ~/Downloads/IMG_1234.HEIC --out Photos/name.jpg
  ```

## Changing the site itself

- **Add or rename a page in the nav**: edit `NAV_LINKS` in `scripts/common.js`, and every page updates.
- **Colors / fonts / background**: `styles/base.css`.
- **New page**: copy the top of any page (the `<nav class="site-nav"></nav>` plus the two
  `<script>` tags after it, and the two stylesheet links) so it gets the shared nav and styles.
- **Season numbers in plain HTML**: use `<span data-season="current"></span>` (2026),
  `"next"` (2027) or `"selected"` (the `?season` year).
- **Anything from Sleeper going into the page** (team names, player names) should go through
  `FFB.esc(...)`. League members choose their team names, so this stops a name containing HTML
  from breaking the page.
