// Cover art studio: serves the painter page and saves each rendered cover as a PNG.
// Usage: node scripts/cover-art/server.mjs <out-dir> [port]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(process.argv[2] || path.join(root, 'out'));
const port = Number(process.argv[3] || 5288);
fs.mkdirSync(out, {recursive: true});
const types = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webp': 'image/webp'};

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'POST' && url.pathname === '/save') {
    const id = url.searchParams.get('id') || '';
    if (!/^[a-z0-9-]+$/.test(id)) { res.writeHead(400).end('bad id'); return; }
    const chunks = [];
    req.on('data', chunk => chunks.push(chunk));
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      const png = Buffer.from(body.replace(/^data:image\/png;base64,/, ''), 'base64');
      fs.writeFileSync(path.join(out, id + '.png'), png);
      res.writeHead(200, {'Content-Type': 'application/json'}).end(JSON.stringify({id, bytes: png.length}));
    });
    return;
  }
  const file = path.join(root, url.pathname === '/' ? 'index.html' : path.normalize(url.pathname).replace(/^([/\\])+/, ''));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end('not found'); return; }
  res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store'});
  fs.createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log('cover studio on http://localhost:' + port + ' saving to ' + out));
