// PROTOTYPE - NOT FOR PRODUCTION. Serves site/dist/ under /ichess/ only (node:http, no dependency). Usage: node serve-subpath.mjs <port>
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(fileURLToPath(new URL('.', import.meta.url)), 'site', 'dist');
const prefix = '/ichess/';
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const port = Number(process.argv[2]);
createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!path.startsWith(prefix)) { res.writeHead(404).end('outside prefix'); return; }
  let rel = normalize(path.slice(prefix.length) || 'index.html');
  if (rel.startsWith('..')) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(join(root, rel));
    res.writeHead(200, { 'content-type': types[extname(rel)] ?? 'application/octet-stream' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
}).listen(port, () => console.log('subpath server on ' + port));
