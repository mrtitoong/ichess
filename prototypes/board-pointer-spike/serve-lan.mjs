// PROTOTYPE - NOT FOR PRODUCTION. Serves index.html on the local network so a tablet on the same Wi-Fi can open it.
// Run from the repo root: node prototypes/board-pointer-spike/serve-lan.mjs   (Ctrl+C to stop)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
const html = await readFile(new URL('./index.html', import.meta.url));
const PORT = 4822;
createServer((q, s) => s.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(html)).listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  console.log('Open on the tablet (same Wi-Fi):'); for (const ip of ips) console.log(`  http://${ip}:${PORT}/`);
});
