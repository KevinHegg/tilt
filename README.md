# Tilt!

Reverse pinball. You live on a pinball table, the machine wants the ball in play, and you want it gone.

**Play:** https://kevinhegg.github.io/tilt/

- Pick one of five forts, or build your own with 38 scrap. The game keeps one board of your own, which you can name, change and share.
- After each ball you get **one move**: add a piece, boost one, move one, or save your scrap for something bigger.
- Brace your rabbits, fire darts, harpoons and lit fuses, and nudge the table (not too hard).
- Shots aim themselves, but you pick the moment: a light on the Dart button says whether the line is clear, and a dart fired at a hut is wasted.
- With several balls, a shot goes for one with a clear line, then the one with the fewest darts in it, then the lowest.
- Two rabbits hold up each springboard. When it breaks, they run to your worst hut, patch it and move in.
- Lose all four huts and the machine wins. The scoreboard counts them.
- The top hole takes turns dropping ammo, a limpet and a turbo. The picture inside shows what is next.
- **Today's table:** a ready-made table with a theme, a star piece that scores double and a house rule. The same for everyone, with its own score board. Eight themes, two layouts each.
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

## Sharing

A shared link carries the whole board after the `#`: `b` is the board (`zip` and `unzip` in `rules.js`, eleven characters a piece), `n` its name, `s` the score to beat, `i` the initials. `d` points to a day's table instead. No server is involved, and nothing in a link is trusted: names are cleaned, and the pieces must fit and stay within the budget. A share is a message and the link, never a file: many apps keep an attached picture and drop the link. The picture is drawn in the browser and shown on the Share screen only. The link's own preview is always `img/card.png`.

## Publishing

GitHub Pages serves the `main` branch from the root (Settings, Pages, Deploy from a branch). A push to `main` is a release.

The branch `build-your-own-v1` keeps the earlier version, where you bought and sold any number of pieces between balls.

## The public score board

GitHub Pages only serves files, so shared scores live in a Supabase project, the same one Hungry Wolf uses. Everything Tilt! owns there is named `tilt_*` and comes from `supabase/tilt_scores.sql`. The project URL and **publishable** key are in `js/config.js`. Both are public by design. Never put the secret key here. With an empty `url` the game still works and keeps scores on the device.

To move to another project, run `supabase/tilt_scores.sql` in its SQL editor and change the two values.

There are two boards. **All time** counts regular games. **Today's table** counts only that day's challenge, one best score per player, because themed tables pay differently.

**What stops cheating:** the public key can only call `tilt_board` and `tilt_post`. Posts are checked for valid initials, a possible score and the right day, and limited to 40 an hour from one address. A determined person can still fake a plausible score. To remove one, delete its row in the `tilt_scores` table.

A free Supabase project pauses after seven idle days. Hungry Wolf's keep-alive job covers this while Tilt! shares its project.
