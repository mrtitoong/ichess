<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Storage tab-lock spike (ADR-0005 acceptance, Validation Criteria 1-3)

**Status:** concluded 2026-12-18. Real Chrome 159.0.8154.108 (found by `.claude/scripts/page-shot.sh --which`),
driven by Playwright 1.64.1, Node 24.19.0, Windows 11. Run twice headless and once headful; all three runs gave the same result.

## Hypothesis
ADR-0005 Decision 3 (`navigator.locks.request('ichess-primary-tab', { signal }, cb)`, signal aborted after
`lock_wait_ms` = 1500, `cb` returns a never-resolving promise, `AbortError` -> `other-tab`) satisfies:
1. A primary tab that crashes or is killed releases the lock; a new tab reaches `ready`, never `other-tab`
   (NOT STATED on MDN; GDD hard requirement).
2. Two tabs opened in the same instant: exactly one `ready`, the other `other-tab` (20 repetitions).
3. Reloading the primary tab 20 times in a row: every reload reaches `ready`.

## How to run
From the repo root: `SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" node prototypes/storage-lock-spike/run.mjs`
(add `HEADFUL=1` to watch). `page.html` is the guard exactly as ADR-0005 §3 writes it; all pages share one browser
context, so one origin and one lock manager, like tabs in one profile.

## Results
| # | Check | Result (each of 3 runs) |
|---|---|---|
| V1a | Tab A `ready`, then `goto('chrome://crash')` (renderer crash, Playwright `crash` event seen); open tab B | B `ready` in 9-30 ms |
| V1b | Same with CDP `Page.crash` (`crash` event seen) | B `ready` |
| V1c | Same with `page.close({ runBeforeUnload: false })` | B `ready` |
| V2 | Two pages created and navigated with `Promise.all`, 20 times | 20 of 20 `other-tab + ready` |
| V3 | `reload()` of the primary tab, 20 times | 20 of 20 `ready`, 4-20 ms to `ready` |
| Negative control | A second tab while the first holds the lock | `other-tab` after 1501-1504 ms (the wait bounds as designed) |

## Conclusion
Validation Criteria 1-3 hold on Chrome 159 (desktop, Windows). Observations:
- The lock was released on a renderer crash; a crash of the whole browser process was not tested (it ends every tab).
- On reload the new page got the lock within 20 ms: the race the bounded wait guards against ("new page asks before
  the old one releases", from memory in ADR-0005) did not appear on Chrome, but the wait costs nothing on that path.
- Not tested: Firefox, Safari (iPadOS), Android Chrome, club tablets.
