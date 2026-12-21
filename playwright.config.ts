// Playwright: three projects chosen by spec file name (ADR-0002 Decision 6).
//   served          *.served.spec.ts   dist/ via `vite preview` on SERVED_PORT
//   served-subpath  *.subpath.spec.ts  dist/ under SUBPATH_PREFIX via
//                                      tools/serve-subpath.mjs on SUBPATH_PORT
//   boot            *.single.spec.ts   dist-single/index.html opened from disk,
//                                      no server (an engine-less boot smoke)
// Ports and the prefix are set here and nowhere else: specs navigate with `./`
// relative to their project's baseURL (a leading `/` leaves the prefix).
// `npm run test:e2e` builds dist/ and dist-single/ first. Playwright 1.64.1
// starts every webServer whatever --project selects, so `npm run smoke` uses
// playwright.smoke.config.ts, which drops the servers.
import { defineConfig } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Port `vite preview` serves dist/ on, for the `served` project. */
export const SERVED_PORT = 4801;
/** Port tools/serve-subpath.mjs serves dist/ on, for the `served-subpath` project. */
export const SUBPATH_PORT = 4802;
/** Sub-path dist/ is hosted under in the `served-subpath` project; starts and ends with `/`. */
export const SUBPATH_PREFIX = '/ichess/';

// The browser every check uses is pinned to Chromium (`browserName` below),
// with the executable the one .claude/scripts/page-shot.sh finds:
// PAGE_SHOT_BROWSER, then Chrome, Edge or Chromium, then a headless shell.
// Without the script, PAGE_SHOT_BROWSER as it is; with neither, Playwright's
// own browser (npx playwright install chromium-headless-shell).
function checkBrowser(): string | undefined {
  const script = '.claude/scripts/page-shot.sh';
  if (!existsSync(script)) return process.env.PAGE_SHOT_BROWSER || undefined;
  const r = spawnSync(bash(), [script, '--which'], { encoding: 'utf8' });
  return r.status === 0 && r.stdout.trim() ? r.stdout.trim() : undefined;
}

// Git's bash on Windows: the first bash on the PATH there can be WSL's.
function bash(): string {
  if (process.platform !== 'win32') return 'bash';
  const found = [
    process.env.CLAUDE_CODE_GIT_BASH_PATH,
    join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Git', 'bin', 'bash.exe'),
    join(process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Git', 'bin', 'bash.exe'),
    join(process.env.LOCALAPPDATA ?? '', 'Programs', 'Git', 'bin', 'bash.exe'),
  ].find(p => p && existsSync(p));
  return found ?? 'bash';
}

export default defineConfig({
  testDir: 'tests/integration',
  forbidOnly: !!process.env.CI,
  use: {
    browserName: 'chromium',
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      executablePath: checkBrowser(),
      // WebGL in software (SwiftShader), the same flags page-shot.sh --software
      // passes, so a check draws the same with a GPU or none. For checks only.
      args: ['--use-gl=angle', '--use-angle=swiftshader-webgl', '--enable-unsafe-swiftshader'],
    },
  },
  // With an array, each project sets its own use.baseURL.
  webServer: [
    {
      name: 'served',
      command: `npx vite preview --port ${SERVED_PORT} --strictPort`,
      url: `http://localhost:${SERVED_PORT}/`,
      reuseExistingServer: !process.env.CI,
    },
    {
      name: 'served-subpath',
      command: `node tools/serve-subpath.mjs ${SUBPATH_PORT} ${SUBPATH_PREFIX} dist`,
      url: `http://localhost:${SUBPATH_PORT}${SUBPATH_PREFIX}`,
      reuseExistingServer: !process.env.CI,
    },
  ],
  projects: [
    {
      name: 'served',
      testMatch: /\.served\.spec\.ts$/,
      use: { baseURL: `http://localhost:${SERVED_PORT}/` },
    },
    {
      name: 'served-subpath',
      testMatch: /\.subpath\.spec\.ts$/,
      use: { baseURL: `http://localhost:${SUBPATH_PORT}${SUBPATH_PREFIX}` },
    },
    {
      // dist-single/ only: never dist/ from disk (its engine needs http).
      name: 'boot',
      testMatch: /\.single\.spec\.ts$/,
      use: { baseURL: pathToFileURL(resolve('dist-single')).href + '/' },
    },
  ],
});
