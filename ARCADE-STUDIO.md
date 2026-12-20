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
| `public/studio/player3d.html`, `player3d.js` | The sealed frame for Sandbox games. |
| `public/studio/sandbox/` | Everything for the 3D Sandbox game type. See below. |
| `public/studio/assets/` | Packed art sheets and their index. See `CREDITS.txt`. |
| `lib/studio*.mjs`, `app/api/saves/studio/` | The API: ownership, limits, publishing, saves, moderation. |
| `scripts/studio/` | Builds the art sheets and the sealed player. |

After any change in `public/studio/engine/` or `public/studio/sandbox/`, run `node scripts/studio/bundle-player.mjs`. A test fails if `player.js` or `player3d.js` is out of date.

## Rules that must not be broken

- A game is data. Nothing a player writes is ever run as code. Formulas go through the small parser in `formula.js`.
- Community games run in an `<iframe sandbox="allow-scripts">` with no access to the arcade's cookies, storage or network. They can only send a save, a reset or a status message to the page around them.
- Community games can't touch Tokens, XP, purchases or official saves. The Studio API only writes `studio_*` tables and a test enforces it.
- The server cleans every project again with `validate.js`. Never trust a definition from the browser.

## Storage

Everything is in the existing D1 database in tables that start with `studio_`. They are created on first use with `CREATE TABLE IF NOT EXISTS` and no existing table is changed. Projects and versions are compressed. Limits are in `kit.js` (`LIMITS`) and at the top of `lib/studio.mjs`.

## Adding to it

- **Art:** every picture is drawn from code in `scripts/studio`. Names, sizes and frame counts of the pixel and cartoon library are in `library.json`; the drawings are in `own-things.mjs`, `own-cast.mjs`, `own-machines.mjs`, `own-tiles.mjs` and `backgrounds.mjs`. Run `build-assets.mjs`, then `build-storybook.mjs`, which adds the premade towers, enemies and shots in all six styles, and the whole Paper craft, Crayon and Ink comic sets. Never rename or remove an ID that is already live, because saved games point to it.
- **Premade towers:** one line each in `public/studio/engine/towers.js`, drawn in `scripts/studio/tower-art.mjs`. Run `build-storybook.mjs` and `bundle-player.mjs` afterwards.
- **Premade enemies:** one line each in `public/studio/engine/foes.js`. Zombies and monsters are drawn in `scripts/studio/foe-art.mjs`, the older ones in `tower-art-2.mjs`.
- **Art styles:** `STYLES` in `kit.js`. Paper craft, Crayon and Ink comic (`STORY_STYLES`) reuse the neon names, and `TWIN` lists the exceptions.
- **Objects, settings, rules:** describe them in `kit.js`, then handle them in the engine. The editor builds its controls from the description.
- **Templates:** add a module in `engine/genres/`, an entry in `kit.js` and starting layouts in `templates.js`.

## Tests

`node --test tests/studio-engine.test.mjs tests/studio-api.test.mjs` plays every starter game, solves every puzzle room, feeds damaged data to the cleaner and checks ownership, limits, publishing and the owner gate.

## Sandbox (3D)

Sandbox uses the same project, saving, publishing and Community code as the 2D types, but has its own engine and editor panels. Its games have `template: 'sandbox'` and one fixed look, so there is no style or theme step.

| File in `public/studio/sandbox/` | What it does |
| --- | --- |
| `kit.js` | Every setting, weapon, vehicle option, mission kind, event and limit. Start here. |
| `clean.js` | Cleans and checks games, in the browser and on the server. Also cleans 3D covers. |
| `models-*.js`, `models.js`, `library.js` | The low poly models, drawn in code. `model-ids.js` is the light list the server uses. Run `node scripts/studio/model-ids.mjs` after adding one. |
| `gl.js`, `mesh.js`, `view.js`, `pose.js` | The WebGL2 renderer and what it draws each frame. |
| `sim.js` with `drive`, `wreck`, `minds`, `arms`, `story`, `solids`, `terrain` | The game itself. It has no drawing code, so tests can run it. |
| `game.js`, `hud.js` | Input, camera, menus, sound and the screen. |
| `list.js`, `starters.js`, `maker.js` | The starting worlds and the helpers that build them, including districts. Card pictures are in `pics/`. |
| `editor.js`, `world3.js`, `play3.js`, `lessons.js` | The editor. It extends `editor/main.js` and swaps in its own canvas, panels, playtest and tutorial. |
| `look.js`, `covers.js` | Model pictures, world pictures and covers. A cover is saved as a camera and a list of models, never as an image. |

Distances are in metres, forward is +z and angles in saved games are degrees. The frame allows pointer lock so the mouse can turn the camera. It still has no origin, no network and no storage.
