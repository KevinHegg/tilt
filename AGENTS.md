# Tilt! agent rules

- `main` is production: GitHub Pages publishes every push to https://kevinhegg.github.io/tilt/. Work on a branch; merge or push to `main` only when the owner asks.
- No build step, bundler, framework or dependencies. Plain scripts, loaded in order: `config.js`, `rules.js`, `game.js`.
- `js/rules.js` stays pure: no drawing, no DOM, no `Math.random`, no `Date`. All chance comes from `rnd(S)`. The daily table and the look-ahead (`predict`) depend on it.
- Adding or reordering `rnd(S)` calls changes today's daily table for people mid-day. Ship such changes knowingly.
- Changing the shape of a saved game: raise `v` in `newGame` and in `boot`.
- Player progress lives in `localStorage` under `tilt-life`, and the game in progress under `tilt-game`. Never rename them or drop fields.
- Keeping the ball in play must never be the best way to score. `OVER`, `PAYS` and `late` in `rules.js` see to that, and a test guards it.
- Performance: the painted table is drawn once on `#bg`. Anything drawn every frame goes through `stamp()` where it can. Avoid `shadowBlur`, `filter` and blend modes in the frame loop.
- One move a ball is the heart of the build phase: go through `mark`, `undo` and `boost` in `rules.js`. Do not bring back selling or free rearranging (building your own fort, `S.draft`, is the exception).
- Forts are `FORTS` and daily tables are `THEMES`. After changing a layout, a price or a piece's size, run the tests: they check that every layout is legal.
- Links people have shared must keep working. Do not reorder `KINDS`, change the `zip` format or lower `OWN` without a new link key. After raising a price, extend `fair` in `rules.js` so boards built under the old prices still open.
- Rabbits freed by a broken springboard help only before overtime. Otherwise a wall of boards becomes a way to stall.
- The glass shine (`#glare`) stays faint through the element's own `opacity`, so a browser that ignores see-through colours cannot hide the table.
- Your one saved board is the entry in `L.boards` (inside `tilt-life`) whose id is `L.slot`; go through `slot` and `keepBoard`. Other entries are left from when the game kept eight: leave them alone. `L.own` is older still and is read once.
- `js/config.js` holds public values only. Never commit a Supabase secret key.
- `index.html` loads each file with a `?v=` stamp. Change the stamp of any file you change, or phones may mix old and new files for a while.
- Before calling anything done, run `node --test 'tests/*.test.cjs' ` and play one game at 390 px wide.
