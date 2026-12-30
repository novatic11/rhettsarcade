# Cover art studio

Every arcade and Playtest cover is painted in code here, on a 1280×800 canvas, then saved as WebP.

- `lib.js`: the painting toolkit (light, glow, shapes, characters, a small 3D scene).
- `art/*.js`: one painter per game id, `ART['<game-id>'] = (c, r) => { … }`.
- `art/plates.js` and `plates/`: covers built on pictures of a game's own models, posed and shot in the game, then lit here.
- `server.mjs`: a small local server that shows the studio page and saves rendered PNGs.
- `encode.mjs`: turns the PNGs into WebP covers, or builds a contact sheet for review.

## Repaint covers

1. Start the studio: `node scripts/cover-art/server.mjs <png-folder> 5288`, then open `http://localhost:5288/`.
   Add `?id=<game-id>` to the address to view one cover.
2. In the browser console, run `await renderSave()` for every cover, or `await renderSave(['neon-slip'])` for some.
3. Optional: build a review sheet with `node scripts/cover-art/encode.mjs <png-folder> sheet sheet.png 3 <ids…>`.
4. Publish with `node scripts/cover-art/encode.mjs <png-folder> publish`.
   Arcade covers go to `public/covers/<id>.webp`, and Playtest covers go to `playtest/games/<id>/cover.webp`.

A new game needs a painter in `art/`, a `cover` path in its catalog and a short `coverAlt` that says what the art shows.
