// FI-004 Playwright projects (story-004): no Playwright spec hard-codes a port,
// a host or the sub-path prefix; ports and the prefix live only in
// playwright.config.ts (ADR-0002 Decision 6). Reads the config as text rather
// than importing it, so the test neither loads Playwright nor runs its
// browser lookup.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const SPEC_DIR = join(ROOT, 'tests/integration');
const CONFIG_TEXT = readFileSync(join(ROOT, 'playwright.config.ts'), 'utf8');

/** The value of `export const <name> = <value>;` in playwright.config.ts, quotes stripped. */
function configConstant(name: string): string {
  const match = CONFIG_TEXT.match(new RegExp(`export const ${name} = '?([^';]+)'?;`));
  if (!match) throw new Error(`playwright.config.ts has no exported ${name}`);
  return match[1];
}

const SPECS = readdirSync(SPEC_DIR, { recursive: true, encoding: 'utf8' })
  .filter(file => file.endsWith('.spec.ts'))
  .map(file => ({ file, text: readFileSync(join(SPEC_DIR, file), 'utf8') }));

const FORBIDDEN = [
  { what: 'the served port', text: configConstant('SERVED_PORT') },
  { what: 'the sub-path port', text: configConstant('SUBPATH_PORT') },
  { what: 'the sub-path prefix', text: configConstant('SUBPATH_PREFIX') },
];

describe('Playwright spec URLs', () => {
  it('the spec folder holds the three project specs', () => {
    // Arrange / Act
    const files = SPECS.map(spec => spec.file).sort();

    // Assert
    expect(files).toEqual(expect.arrayContaining(['app.served.spec.ts', 'app.subpath.spec.ts', 'boot.single.spec.ts']));
  });

  it.each(FORBIDDEN)('no spec contains $what', ({ text }) => {
    // Arrange / Act
    const offenders = SPECS.filter(spec => spec.text.includes(text)).map(spec => spec.file);

    // Assert
    expect(offenders).toEqual([]);
  });

  it('no spec contains a host, a :port or a file:// URL', () => {
    // Arrange
    const hostOrPort = /localhost|127\.0\.0\.1|:\d{2,5}\b|file:\/\//;

    // Act
    const offenders = SPECS.filter(spec => hostOrPort.test(spec.text)).map(spec => spec.file);

    // Assert
    expect(offenders).toEqual([]);
  });

  it('every page.goto navigates relative to baseURL with ./', () => {
    // Arrange
    const gotoArgs = SPECS.flatMap(spec =>
      [...spec.text.matchAll(/\.goto\(\s*([^,)]*)/g)].map(match => ({ file: spec.file, arg: match[1].trim() })));

    // Act
    const offenders = gotoArgs.filter(({ arg }) => !/^['"`]\.\//.test(arg));

    // Assert
    expect(gotoArgs.length).toBeGreaterThan(0);
    expect(offenders).toEqual([]);
  });
});
