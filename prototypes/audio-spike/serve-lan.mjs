// PROTOTYPE - NOT FOR PRODUCTION. Serves the audio spike on the local network so a tablet on the same Wi-Fi can open it.
// Run from the repo root: node prototypes/audio-spike/serve-lan.mjs   (Ctrl+C to stop)
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { handler } from './server.mjs';
const PORT = 4823;
createServer(handler).listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  console.log('Open on the tablet (same Wi-Fi):'); for (const ip of ips) console.log(`  http://${ip}:${PORT}/`);
});
