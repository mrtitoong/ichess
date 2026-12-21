// Serves a build folder under a sub-path prefix, as a host such as GitHub Pages
// or itch.io does, so Playwright's `served-subpath` project (ADR-0002
// Decision 6) checks that dist/ works away from the origin root. node:http
// only, no dependency. Static files, GET and HEAD; not a production server.
//
// Usage: node tools/serve-subpath.mjs <port> <prefix> <root>
//   node tools/serve-subpath.mjs 4802 /ichess/ dist
//   -> http://localhost:4802/ichess/ serves dist/index.html
// The port and prefix come from playwright.config.ts, their only home.
//
// - A request outside the prefix is 404.
// - The prefix without its trailing slash redirects to it, so the page URL
//   always ends in `/` (the engine worker URL resolves against document.baseURI).
// - `.wasm` is served as application/wasm (ADR-0002 Decision 8).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, relative, resolve, isAbsolute } from 'node:path';

/** Content type by file extension; anything else is application/octet-stream. */
const MIME_TYPES = /** @type {Record<string, string>} */ ({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.wasm': 'application/wasm',
});

const [portArg, PREFIX, rootArg] = process.argv.slice(2);
const PORT = Number(portArg);
if (!Number.isInteger(PORT) || PORT <= 0 || !PREFIX?.startsWith('/') || !PREFIX.endsWith('/') || !rootArg) {
  console.error('Usage: node tools/serve-subpath.mjs <port> <prefix starting and ending in /> <root>');
  process.exit(2);
}
const ROOT = resolve(rootArg);
const rootStat = await stat(ROOT).catch(() => null);
if (!rootStat?.isDirectory()) {
  console.error(`serve-subpath: the directory "${rootArg}" does not exist; build it first`);
  process.exit(1);
}

createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' }).end();
    return;
  }
  /** @type {string} */
  let path;
  try {
    path = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('bad request');
    return;
  }
  if (path === PREFIX.slice(0, -1)) {
    res.writeHead(301, { location: PREFIX }).end();
    return;
  }
  if (!path.startsWith(PREFIX)) {
    res.writeHead(404).end('not found: outside ' + PREFIX);
    return;
  }
  let file = resolve(ROOT, '.' + path.slice(PREFIX.length - 1));
  const inside = relative(ROOT, file);
  if (inside.startsWith('..') || isAbsolute(inside)) {
    res.writeHead(404).end('not found');
    return;
  }
  if (path.endsWith('/')) file = join(file, 'index.html');
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      'content-type': MIME_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
      'content-length': body.length,
      'cache-control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404).end('not found');
  }
}).listen(PORT, () => console.log(`serve-subpath: ${ROOT} at http://localhost:${PORT}${PREFIX}`));
