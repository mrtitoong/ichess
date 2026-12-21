// FI-001 Project skeleton (story-001): the layout, the build scripts and the
// single-file output. The dist-single test runs the real single-mode build
// through Vite's API into a fresh temporary folder, so it neither depends on
// an earlier build nor overwrites dist-single/.
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, type ConfigEnv, type UserConfig } from 'vite';
import { describe, expect, it } from 'vitest';
import viteConfig from '../../../vite.config';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

const TEMPLATE_SAMPLE_PATHS = [
  'src/main.ts',
  'src/hook.ts',
  'src/game',
  'data/config.json',
  'tests/unit/rules.test.ts',
];

const MODULE_FOLDERS = [
  'src/foundation/rules',
  'src/foundation/engine',
  'src/foundation/storage',
  'src/foundation/i18n',
  'src/foundation/events',
  'src/foundation/shared-types',
  'src/core/board',
  'src/core/curriculum',
  'src/feature/mistake-detection',
  'src/feature/consequence-replay',
  'src/feature/lesson-runner',
  'src/feature/mastery',
  'src/feature/ai-opponent',
  'src/feature/post-game',
  'src/feature/mistake-log',
  'src/presentation/home',
  'src/presentation/audio',
];

/** Resolves vite.config.ts for a mode, as `vite build [--mode]` would. */
function configFor(mode: string): UserConfig {
  const env: ConfigEnv = { command: 'build', mode, isSsrBuild: false, isPreview: false };
  if (typeof viteConfig !== 'function') throw new Error('vite.config.ts must export a config function');
  return viteConfig(env) as UserConfig;
}

describe('single-file build output', () => {
  it('build in single mode writes exactly one file, index.html', { timeout: 60_000 }, async () => {
    // Arrange
    const outDir = mkdtempSync(join(tmpdir(), 'ichess-single-'));
    try {
      // Act
      await build({
        root: ROOT,
        configFile: join(ROOT, 'vite.config.ts'),
        mode: 'single',
        logLevel: 'silent',
        build: { outDir, emptyOutDir: true },
      });

      // Assert
      expect(readdirSync(outDir)).toEqual(['index.html']);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });

  it('single mode turns public/ off so its files cannot leak into dist-single', () => {
    // Arrange / Act
    const single = configFor('single');
    const shipped = configFor('production');

    // Assert
    expect(single.publicDir).toBe(false);
    expect(single.build?.outDir).toBe('dist-single');
    expect(shipped.publicDir).toBe('public');
    expect(shipped.build?.outDir).toBe('dist');
    expect(single.base).toBe('./');
    expect(shipped.base).toBe('./');
  });
});

describe('build scripts', () => {
  const scripts = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).scripts as Record<string, string>;

  it.each(['build', 'build:single'])('%s runs the node type-check right after tsc --noEmit, before vite build', name => {
    // Arrange
    const steps = scripts[name].split('&&').map(step => step.trim());

    // Act
    const tscIndex = steps.indexOf('tsc --noEmit');
    const viteIndex = steps.findIndex(step => step.startsWith('vite build'));

    // Assert
    expect(tscIndex).toBeGreaterThanOrEqual(0);
    expect(steps[tscIndex + 1]).toBe('tsc --noEmit -p tsconfig.node.json');
    expect(viteIndex).toBeGreaterThan(tscIndex + 1);
  });

  it('build:single builds in single mode', () => {
    expect(scripts['build:single']).toContain('vite build --mode single');
  });
});

describe('project skeleton', () => {
  it.each(TEMPLATE_SAMPLE_PATHS)('template sample %s is gone', path => {
    expect(existsSync(join(ROOT, path))).toBe(false);
  });

  it('index.html loads src/app/main.ts as its only script', () => {
    // Arrange
    const html = readFileSync(join(ROOT, 'index.html'), 'utf8');

    // Act
    const scripts = [...html.matchAll(/<script\b[^>]*>/g)].map(match => match[0]);

    // Assert
    expect(scripts).toEqual(['<script type="module" src="./src/app/main.ts">']);
  });

  it.each(MODULE_FOLDERS)('module folder %s has an index.ts', folder => {
    expect(existsSync(join(ROOT, folder, 'index.ts'))).toBe(true);
  });
});
