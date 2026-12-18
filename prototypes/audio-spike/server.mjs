// PROTOTYPE - NOT FOR PRODUCTION. Serves index.html and five placeholder WAVs generated in memory
// (mono, 16-bit PCM, 44.1 kHz, the format ADR-0010 §2 names). The tones are spike stand-ins, never shipped.
import { readFile } from 'node:fs/promises';

const RATE = 44100;
/** Builds a mono 16-bit PCM WAV from (t in s) => sample in [-1, 1]. */
function wav(seconds, fn) {
  const n = Math.round(seconds * RATE), b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24);
  b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, fn(i / RATE))) * 32767), 44 + i * 2);
  return b;
}
const tone = (f, t, len, g = 0.5) => (t < len ? g * Math.sin(2 * Math.PI * f * t) * Math.exp(-6 * t / len) : 0);
export const WAVS = {
  'move-place_ph.wav': wav(0.08, (t) => tone(440, t, 0.08)),
  'move-capture_ph.wav': wav(0.14, (t) => tone(330, t, 0.07) + tone(220, t - 0.07, 0.07)),
  'move-check_ph.wav': wav(0.2, (t) => tone(880, t, 0.2, 0.45)),
  'feedback-correct_ph.wav': wav(0.3, (t) => tone(660, t, 0.15, 0.4) + tone(990, t - 0.15, 0.15, 0.4)),
  'feedback-complete_ph.wav': wav(0.8, (t) => [523, 659, 784, 1047].reduce((a, f, i) => a + tone(f, t - i * 0.2, 0.2, 0.35), 0)),
};

const html = await readFile(new URL('./index.html', import.meta.url));
/** Node http handler: / -> page, /audio/<name> -> WAV, anything else 404. */
export function handler(q, s) {
  const path = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  const name = path.startsWith('/audio/') ? path.slice(7) : null;
  if (name && WAVS[name]) return s.writeHead(200, { 'content-type': 'audio/wav', 'cache-control': 'no-store' }).end(WAVS[name]);
  if (path === '/' || path === '/index.html') return s.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(html);
  s.writeHead(404).end();
}
