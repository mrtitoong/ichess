// PROTOTYPE - NOT FOR PRODUCTION. ADR-0007 §6 check: fail if any file has the marker or its escaped form.
import { readdirSync, readFileSync, statSync } from 'node:fs'; import { join } from 'node:path';
const walk = (d) => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]);
const hits = walk(process.argv[2]).filter(f => { const s = readFileSync(f, 'utf8'); return s.includes('\u27e6') || /\\u27e6/i.test(s); });
console.log(hits.length ? 'MARKER FOUND in ' + hits.join(', ') : 'clean'); process.exit(hits.length ? 1 : 0);
