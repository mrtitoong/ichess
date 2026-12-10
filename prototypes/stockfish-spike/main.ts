// PROTOTYPE - NOT FOR PRODUCTION
/**
 * Spike page: loads the engine worker from public/, measures time to readyok,
 * runs one fixed search, and publishes results on window.__spike for Playwright.
 */
const out = document.getElementById('out')!;
const log = (s: string) => { out.textContent += '\n' + s; };

interface SpikeResult {
  crossOriginIsolated: boolean;
  workerUrl: string;
  readyMs?: number;
  searchMs?: number;
  bestmove?: string;
  lastInfo?: string;
  idName?: string;
  error?: string;
  done: boolean;
}
const result: SpikeResult = { crossOriginIsolated: self.crossOriginIsolated, workerUrl: '', done: false };
(window as unknown as { __spike: SpikeResult }).__spike = result;

// BASE_URL is './' under base: './', so this resolves against the page URL.
const url = new URL(import.meta.env.BASE_URL + 'stockfish-19-lite-single.js', document.baseURI).href;
result.workerUrl = url;
out.textContent = `crossOriginIsolated=${self.crossOriginIsolated}\nworker=${url}`;

const t0 = performance.now();
let tSearch = 0;
const worker = new Worker(url);
const timeout = setTimeout(() => { result.error = 'timeout 10000ms before readyok'; result.done = true; log(result.error); }, 10_000);

worker.onerror = (e) => { result.error = 'worker error: ' + (e.message || 'unknown'); result.done = true; log(result.error); };
worker.onmessage = (e: MessageEvent) => {
  const line = String(e.data);
  if (line.startsWith('id name')) result.idName = line.slice(8);
  if (line === 'readyok' && result.readyMs === undefined) {
    clearTimeout(timeout);
    result.readyMs = Math.round(performance.now() - t0);
    log(`readyok after ${result.readyMs} ms (${result.idName})`);
    // Same-ish position family the GDD uses: after 1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4?
    worker.postMessage('ucinewgame');
    worker.postMessage('position startpos moves e2e4 e7e5 g1f3 b8c6 f1c4 c6d4');
    tSearch = performance.now();
    worker.postMessage('go depth 14');
  }
  if (line.startsWith('info depth')) result.lastInfo = line;
  if (line.startsWith('bestmove')) {
    result.searchMs = Math.round(performance.now() - tSearch);
    result.bestmove = line;
    log(`last: ${result.lastInfo}`);
    log(`${line}  (search ${result.searchMs} ms)`);
    result.done = true;
  }
};
worker.postMessage('uci');
worker.postMessage('isready');
