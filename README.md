# Tilt!

Reverse pinball. You live on a pinball table, the machine wants the ball in play, and you want it gone.

**Play:** https://kevinhegg.github.io/tilt/

- Build silly machines, brace your rabbits, fire darts, harpoons and lit fuses, and nudge the table (not too hard).
- **Today's table:** one shared challenge a day with a twist, and its own score board.
- **Missions** earn stars, and stars unlock new balls.

## Run it

There is no build step and there are no dependencies.

```sh
python3 -m http.server 8000     # then open http://localhost:8000
node --test 'tests/*.test.cjs' # rules tests
```

## Files

| File | What it holds |
| --- | --- |
| `js/rules.js` | The whole game simulation. No drawing, no `Math.random`: a seed and the same inputs replay the same game |
| `js/game.js` | Drawing, sound, input, menus, missions, help |
| `js/config.js` | Where the public score board lives. Empty means scores stay on the device |
| `css/tilt.css` | Cabinet, menus and help styles |
| `supabase/tilt_scores.sql` | The public score board: tables and two functions |

## Publishing

GitHub Pages serves the `main` branch from the root (Settings, Pages, Deploy from a branch). A push to `main` is a release.

## The public score board

GitHub Pages only serves files, so shared scores live in a Supabase project, the same one Hungry Wolf uses. Everything Tilt! owns there is named `tilt_*` and comes from `supabase/tilt_scores.sql`. The project URL and **publishable** key are in `js/config.js`. Both are public by design. Never put the secret key here. With an empty `url` the game still works and keeps scores on the device.

To move to another project, run `supabase/tilt_scores.sql` in its SQL editor and change the two values.

There are two boards. **All time** counts regular games. **Today's table** counts only that day's challenge, one best score per player, because some twists double the points.

**What stops cheating:** the public key can only call `tilt_board` and `tilt_post`. Posts are checked for valid initials, a possible score and the right day, and limited to 40 an hour from one address. A determined person can still fake a plausible score. To remove one, delete its row in the `tilt_scores` table.

A free Supabase project pauses after seven idle days. Hungry Wolf's keep-alive job covers this while Tilt! shares its project.
