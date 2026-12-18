<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Audio spike (ADR-0010 "Verification Required")

**Status:** concluded 2026-12-18. Desktop run (Chrome 159) and Android tablet run (Android 10, Chrome 160) done; ADR-0010 Accepted with gaps.
No iPad is available, so items 2 and 3 on Safari/iPadOS are not tested.

**Hypothesis:** ADR-0010's player (one `AudioContext` created at start, buffers decoded in the background, `resume()`
called synchronously from `pointerup` / `click` / `keydown`-except-Esc listeners on `document`) works in the target
browsers: buffers decode before the first gesture, the gestures unlock, a suspended context comes back on the next tap,
a missing `AudioContext` leaves the app running, and `dist-single/` (no audio files, `file://`) boots without console errors.

`index.html` is a stand-in for `app`'s Web Audio player (§1) and the gesture listeners (§4), not that code.
`server.mjs` serves it plus five placeholder WAVs generated in memory (mono, 16-bit PCM, 44.1 kHz; sine tones, never shipped).
Query flags: `?noctx`, `?throwctx`, `?only=pointerup|click|keydown`.

## Desktop: Playwright, real Chrome 159.0.8154.108
Run from the repo root: `SPIKE_BROWSER="$(bash .claude/scripts/page-shot.sh --which)" node prototypes/audio-spike/run-desktop.mjs`

**Control failed: unlock cannot be tested under Playwright.** In a Playwright-launched Chrome every `AudioContext` starts
`running` with no gesture, also on `about:blank`, headless or headed, with Playwright's default `--mute-audio` removed
and `--autoplay-policy=user-gesture-required` passed (launch command line read from `chrome://version`). The cause is
not identified (assumed: the automation session). So the rows marked *invalid* below prove nothing; the unlock checks
move to the device.

| Check | Result | Valid? |
|---|---|---|
| Item 1: decode before the first gesture | 5/5 decoded, but the context was already `running` | *invalid* (not suspended) |
| Esc does not unlock; other keys do | context `running` throughout, `resume()` never called | *invalid* |
| Item 5: mouse `pointerup` alone / `click` alone / `keydown` alone | context `running` before the gesture | *invalid* |
| Touch `pointerdown` alone does not unlock (CDP touch) | context `running` before the gesture; events seen: `pointerdown/touch`, `pointerup/touch`, `click/touch` | *invalid* for unlock; valid that one tap delivers both `pointerup` and `click` |
| `ctx.suspend()`, then `play()` | `play` returns `false`, nothing plays | valid |
| …then a mouse click on the page | `resume()` from the `click`/`pointerup` listener brings the context back to `running`; next `play` returns `true` and its `ended` fires | valid (the gesture requirement itself is not shown, see the control) |
| Item 6: `?noctx` (no constructor) and `?throwctx` (constructor throws) | `available()` false, HUD `unavailable`, `play` false, 5 `console.warn`, **no page error, no console error** | valid |
| `file://` (stands in for `dist-single/`: no audio files) | every fetch rejects `TypeError: Failed to fetch`; Chrome prints **10 console errors** (per file: a CORS "Cross origin requests are only supported for protocol schemes…" and "Failed to load resource: net::ERR_FAILED") plus the 5 warnings; no page error | valid: **the ADR-0010 Risks fallback is needed**: `app` must skip `load()` when `location.protocol === 'file:'`, or the `@boot` console-error count fails |
| `play()` cost in JS | 0-0.2 ms from call to `start(0)` returning | valid |
| `baseLatency` / `outputLatency` | 10.7 ms / 0 ms (desktop, no audio device check) | reported values only |

## Android tablet (owner, manual)
1. From the repo root: `node prototypes/audio-spike/serve-lan.mjs`, open the printed URL on the tablet (same Wi-Fi). Sound on, volume up.
2. Do these in order, without reloading between them:

| # | Do | Expected | Covers |
|---|---|---|---|
| D1 | Open the page. **Touch nothing.** Read the top line | `Trạng thái: suspended`, `giải mã: 5/5 ok` | Item 1 (decode before unlock), WAV on Android Chrome |
| D2 | Tap `move.place` once | the first tap is silent (dropped, still locked), the top line turns `running` | Item 5 (touch `pointerup` unlocks); GDD rule 8 |
| D3 | Tap `move.place` again, then each of the 5 buttons. After each, tap one of "Nghe ngay / Hơi trễ / Trễ rõ" | every tap plays a sound; rate how fast the sound follows the finger lifting | Item 4 (latency, by ear) |
| D4 | Tap `feedback.complete`, then quickly `move.place` | both heard, the second does not cut the first | GDD Edge Cases (overlap) |
| D5 | Lock the screen ~10 s, unlock. **Before touching**, read the top line. Then tap `move.place` twice | write down the state before the tap and whether the 1st and the 2nd tap play | Item 3 on Android (re-suspension, resume from a later gesture) |
| D6 | Switch to another app ~10 s, come back. Same as D5 | same | Hidden tab, re-suspension |
| D7 | Tap "Sao chép kết quả" and paste the text from the box (the button also fills the box) | JSON with `ua`, `decode`, `states`, `plays`, `ratings`, `visibility` | Evidence |

Also say: the tablet model, and anything odd you heard (clicks, cut-off sounds, too quiet).

## Findings
- Decode before the first gesture works on Android Chrome 160 (5/5 while `suspended`): no decode-after-unlock fallback needed there.
- A touch `pointerup` unlocks; the sound of that same tap is dropped (GDD rule 8). `pointerup` and `click` of one tap both call `resume()` (the context is still `suspended` 5 ms later); harmless, one `statechange`.
- Android Chrome keeps the context `running` across screen lock and app switch; no `interrupted` state seen.
- Reported output latency on the tablet: `baseLatency` 5.3 ms + `outputLatency` 64 ms. JS cost of `play` 0-0.3 ms.
- Under `file://` every sound fetch prints two console errors in Chrome, so ADR-0010 now disables the player there (`enabled: false`).
- Playwright-launched Chrome never applies the gesture rule to `AudioContext`: unlock cannot be tested by automation in this setup.
- Not tested: Safari/iPadOS (no iPad), mouse unlock and Esc, `feedback.complete` and overlap on the tablet.
- Evidence: `production/qa/evidence/2026-12-18-adr-0010-audio-run.md`.

## Files
`index.html` (the page), `server.mjs` (page + generated WAVs), `run-desktop.mjs` (desktop checks), `serve-lan.mjs` (tablet).
