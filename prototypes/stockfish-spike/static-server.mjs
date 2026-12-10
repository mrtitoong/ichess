// PROTOTYPE - NOT FOR PRODUCTION
// Plain static host for the built dist/, mounted under a sub-path
// (/games/ichess/) to mimic itch.io-style hosting. No COOP/COEP headers.
// Usage: node static-server.mjs <distDir> <port>
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const [dist, port] = [path.resolve(process.argv[2]), Number(process.argv[3])];
const PREFIX = '/games/ichess/';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm', '.css': 'text/css' };
http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!p.startsWith(PREFIX)) { res.writeHead(404).end(); return; }
  let f = path.join(dist, p.slice(PREFIX.length) || 'index.html');
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] ?? 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log(`static on http://localhost:${port}${PREFIX}`));
