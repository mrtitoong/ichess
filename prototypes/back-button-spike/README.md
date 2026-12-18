<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Back-button spike (ADR-0011)

**Status:** concluded 2026-12-17.
- Run 1 (restore-first): S1 FAILED on real Chrome, so ADR-0011 Decision 3 was amended to Alternative 4.
- Run 2 (`?mode=alt4`): S2 PASSED on Chrome desktop.
- Owner decision: no further device runs (no iPad available). Android S2, Safari iPadOS and the second half of S4 were not run; ADR-0011 records this under Risks.

## Modes
- `index.html` (default): the original restore-first policy (push inside `popstate`). Rejected by run 1.
- `index.html?mode=alt4`: ADR-0011 Decision 3 as amended. No push in `popstate`; the entry is re-added only from the Stay tap. **Use this for run 2:** open `other.html?mode=alt4` first; the links keep the mode. The status line and every `BOOT` log line show the mode.
- In alt4 mode, a second Back with the box open **is expected to leave the app** (accepted in the ADR). The test that matters is S2: Back, Stay, wait 10 s, Back must show the box again.

## Hypothesis
ADR-0011 Decision 3 ("restore first, then ask") works on real browsers:
- **S1:** after Back, the app re-adds its history entry inside `popstate` (no tap). A second Back while the "Leave the game?" box is open still reaches the app, so the browser does **not** skip that entry and close the app.
- **S2:** after Stay, the next Back still reaches the app.
- **S3:** Playwright `page.goBack()` shows the same thing as a real browser.
- **S4:** after a reload on the GAME screen, the marker survives and boot clears it. The first Back from Home then is either a `popstate` or a full reload.
- **S5:** iPadOS swipe-back fires `popstate`. A back-forward cache restore leaves the page consistent.

If S1 or S2 fails on a real device, ADR-0011 Decision 3 is amended (Alternative 4) before acceptance.

## Files
- `index.html`: Home and Game screens running ADR-0011's router policy, with a log saved in `localStorage`
- `other.html`: the "OUTSIDE" page. Seeing it after Back means the app was left.
- `s3-playwright.mjs`: S3, automated

## How to run

### Serve the page on the local network
From the repo root:
```bash
npx vite prototypes/back-button-spike --host --port 5199
```
Vite prints a `Network:` address such as `http://192.168.1.20:5199/`. Open it on the tablet or iPad, which must be on the same Wi-Fi. On the PC, use `http://localhost:5199/`.

### Before each test (important)
1. Open **`.../other.html`** first (dark page "OUTSIDE"), then tap **Go to spike**.
   This gives the browser a page *before* the app, so leaving the app is visible.
2. Tap **Clear log**, then tap the test's mark button (S1, S2...).
3. **Wait 10 seconds before every Back press.** A tap counts as "user activity" for about 5 seconds. The test only means something when the browser sees no recent tap.

"Back" means the browser's Back button. On Android it can also be the system Back gesture or button. On iPad, test with the Back button first, then the edge swipe in S5.

### S1: second Back while the confirm is open
1. Tap **Open game** (orange GAME screen). Wait 10 s.
2. Press Back. The "Leave the game?" box should appear. Do not tap anything. Wait 10 s.
3. Press Back again.
- **PASS:** you are still on the spike page (the box is still open or shown again).
- **FAIL:** you see the dark **OUTSIDE** page or the browser's start page.

### S2: Back after Stay
1. Tap **Open game**. Wait 10 s. Press Back: the box appears.
2. Tap **Stay**. Wait 10 s. Press Back.
- **PASS:** the box appears again. **FAIL:** you left the app.

### S4: reload on the game screen
1. Tap **Open game**. Reload the page (pull down to refresh or the reload button).
2. In the log, look for `S4: marker survived reload`. It should be on HOME now.
3. Wait 10 s. Press Back. Note whether the log shows a new `BOOT nav=back_forward` line (full reload) or a `POPSTATE` line.
4. Press Back again. Note where you end up.

### S5: iPad swipe-back and back-forward cache (Safari on iPadOS)
1. Tap **Open game**. Wait 10 s. Swipe from the left edge. The box should appear and the log should show `POPSTATE`.
2. Tap **Leave**. On HOME, tap **Go outside (S5)**, then press Back.
   The log should show `PAGESHOW persisted=true` or `false` and `consistent=true`.

### Sending the results
After each browser, tap **Select log**, copy, and paste it to Claude. Also say PASS or FAIL for each test.

### S3 (automated, PC)
```bash
node prototypes/back-button-spike/s3-playwright.mjs
```
If Playwright's own Chromium is not installed, point the script at another one:
`CHROME_PATH=".../ms-playwright/chromium-1259/chrome-win64/chrome.exe" node ...`

## Findings

### Run 1: restore-first (default mode)

| Test | Chrome 158 desktop | Chrome Android tablet | Safari iPadOS | Headless Chromium 160 (Playwright) |
|---|---|---|---|---|
| S1 | **FAIL** (3 of 3, log below) | **FAIL** (owner report, no log) | not run | PASS, also with no activation (S1-slow) |
| S2 | not run | not run | not run | PASS |
| S3 | n/a | n/a | n/a | **does not reproduce the skip** |
| S4 | not run | not run | not run | not run |
| S5 | n/a | n/a | not run | n/a |

**2026-12-17, Chrome 158 desktop (owner's PC, log pasted by the owner):** each time Back was pressed a second time with the confirm open, the log shows `PAGEHIDE persisted=true` with no `POPSTATE` before it. The browser skipped the Home entry (the one below the entry re-added inside `popstate`) and left the app:
- 07:23:22 `POPSTATE #2 ... act=true`, restore push, confirm shown. 07:23:33 `PAGEHIDE`, the app was left.
- 07:24:09 `POPSTATE #1 ... act=false`, restore push, confirm shown. 07:24:20 `PAGEHIDE`, the app was left.
- 07:24:49 confirm opened by the Leave button. 07:24:54 Back: `POPSTATE`, restore push. 07:24:57 Back: `PAGEHIDE`, the app was left. Forward at 07:24:59: `PAGESHOW persisted=true screen=game hasMarker=true consistent=true` (bfcache restore stays consistent).
- A single Back, then Stay (07:32): fine.

**2026-12-17, Chrome Android tablet (owner report):** first Back shows the confirm; the second Back leaves the app. Same as desktop.

### Run 2: `?mode=alt4` (ADR-0011 Decision 3 as amended)

| Test | Chrome desktop | Chrome Android tablet | Safari iPadOS | Headless Chromium 160 (Playwright) |
|---|---|---|---|---|
| S1 (second Back with the box open: leaving is expected) | not run | not run | not run | leaves the app, as designed |
| S2 (Back, Stay, Back shows the box again) | **PASS** | not run | not run | PASS |
| S4 | partly (below) | not run | not run | not run |
| S5 | n/a | n/a | not run | n/a |

**2026-12-17, Chrome 158 desktop (owner's PC, log pasted by the owner):**
- S2 alt4:
  - 07:45:10 `POPSTATE #1 ... act=false`: no push in `popstate`, confirm shown.
  - 07:45:12 Stay: `re-push ok=true` with `act=true`.
  - 07:45:19 Back: `POPSTATE #2 ... act=false`, the confirm is shown again. The app is not left.
- S4 (the run used the restore-mode page; this behaviour is the same in both modes): 07:38:07 `BOOT nav=reload state={"ichessScreen":true}`, then `clearMarker ok=true`, then HOME. The marker survives a reload and boot clears it. Back from Home after the reload: not run (the following lines are reloads only).

Headless alt4 run (2026-12-17, `SPIKE_MODE=alt4 node prototypes/back-button-spike/s3-playwright.mjs`): no push in `popstate`. Stay re-pushes with `act=true`. The next Back shows the confirm again. Not conclusive for the same reason as run 1.

### Run 1 headless detail

**2026-12-17, Chromium 160.0.8195.19 headless** (`s3-playwright.mjs`, Playwright 1.64.1 driving the installed chromium-1259):
- S1: first Back shows the confirm. The second Back stays in the app: restore push, "leave pending: restore only", one `requestLeave`.
- S1-slow (6 s wait before each Back, `navigator.userActivation.isActive` false on the first `popstate`): same result, no skip.
- S2: Back, Stay, Back shows the confirm again.
- Leave, then Back at Home: the OUTSIDE page (the app is left, as rule 11 requires).
- Caveat, now confirmed: real Chrome skips while `page.goBack()` does not, so headless results never settle S1 or S2.
