# Arcade Studio

Arcade Studio adds two tabs to the arcade: **Create** (make 2D games without code) and **Community** (play, rate, remix and discuss them).

## Who can see it

It is open to everyone. Making, publishing and commenting need a signed-in profile. The server decides access on every request. To close it, open the Admin tab, find **Arcade Studio** and choose **Close it again**: only `novatic11` can then see it, and nothing is deleted. **Open to everyone** (type `RELEASE`) opens it again. The setting is the `release` row of `studio_settings`.

## Where things are

| Place | What |
| --- | --- |
| `public/studio/engine/` | The shared 2D engine. `kit.js` describes every template, object, setting, rule and limit, and everything else reads it. `validate.js` cleans and checks games in the browser and on the server. `genres/` has one module per template. |
| `public/studio/editor/` | The editor at `/studio/editor.html?project=ID`. |
| `public/studio/hub.js`, `create.js`, `community.js`, `admin.js` | The launcher tabs and the moderation panel. |
| `public/studio/player.html`, `player.js`, `embed.js` | The sealed frame that runs community games. |
| `public/studio/assets/` | Packed art sheets and their index. See `CREDITS.txt`. |
| `lib/studio*.mjs`, `app/api/saves/studio/` | The API: ownership, limits, publishing, saves, moderation. |
| `scripts/studio/` | Builds the art sheets and the sealed player. |

After any change in `public/studio/engine/`, run `node scripts/studio/bundle-player.mjs`. A test fails if `player.js` is out of date.

## Rules that must not be broken

- A game is data. Nothing a player writes is ever run as code. Formulas go through the small parser in `formula.js`.
- Community games run in an `<iframe sandbox="allow-scripts">` with no access to the arcade's cookies, storage or network. They can only send a save, a reset or a status message to the page around them.
- Community games can't touch Tokens, XP, purchases or official saves. The Studio API only writes `studio_*` tables and a test enforces it.
- The server cleans every project again with `validate.js`. Never trust a definition from the browser.

## Storage

Everything is in the existing D1 database in tables that start with `studio_`. They are created on first use with `CREATE TABLE IF NOT EXISTS` and no existing table is changed. Projects and versions are compressed. Limits are in `kit.js` (`LIMITS`) and at the top of `lib/studio.mjs`.

## Adding to it

- **Art:** add it to `scripts/studio/catalog.mjs`, then run `build-assets.mjs`. Never rename or remove an ID that is already live, because saved games point to it. Run `build-storybook.mjs` after it: that adds the premade towers, their enemies and shots in all five styles, and the whole Paper craft and Crayon sets.
- **Premade towers:** one line each in `public/studio/engine/towers.js`, drawn in `scripts/studio/tower-art.mjs`. Run `build-storybook.mjs` and `bundle-player.mjs` afterwards.
- **Art styles:** `STYLES` in `kit.js`. Paper craft and Crayon reuse the neon names, and `TWIN` lists the exceptions.
- **Objects, settings, rules:** describe them in `kit.js`, then handle them in the engine. The editor builds its controls from the description.
- **Templates:** add a module in `engine/genres/`, an entry in `kit.js` and starting layouts in `templates.js`.

## Tests

`node --test tests/studio-engine.test.mjs tests/studio-api.test.mjs` plays every starter game, solves every puzzle room, feeds damaged data to the cleaner and checks ownership, limits, publishing and the owner gate.
