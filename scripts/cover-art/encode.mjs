// Turns the studio's PNG renders into the arcade's WebP covers, or a review sheet.
// node scripts/cover-art/encode.mjs <png-dir> publish
// node scripts/cover-art/encode.mjs <png-dir> sheet <out.png> [cols] [ids...]
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [, , dir, mode, ...rest] = process.argv;
const playtest = new Set(fs.readdirSync(path.join(repo, 'playtest/games')));
const ids = fs.readdirSync(dir).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4)).sort();

if (mode === 'publish') {
  for (const id of ids) {
    const dest = playtest.has(id) ? path.join(repo, 'playtest/games', id, 'cover.webp') : path.join(repo, 'public/covers', id + '.webp');
    const info = await sharp(path.join(dir, id + '.png')).webp({quality: 84, effort: 6, smartSubsample: true}).toFile(dest);
    console.log(path.relative(repo, dest), Math.round(info.size / 1024) + ' KB');
  }
} else if (mode === 'sheet') {
  const [out, colsArg, ...only] = rest;
  const list = only.length ? only : ids;
  const cols = Number(colsArg || 3), tw = 640, th = 400;
  const tiles = await Promise.all(list.map(async id => sharp(path.join(dir, id + '.png')).resize(tw, th).png().toBuffer()));
  const rows = Math.ceil(tiles.length / cols);
  await sharp({create: {width: tw * cols, height: th * rows, channels: 3, background: '#111'}})
    .composite(tiles.map((input, i) => ({input, left: (i % cols) * tw, top: Math.floor(i / cols) * th}))).png().toFile(out);
  console.log('sheet', out, list.join(' '));
}
