# ADR-0010: Feedback audio — Web Audio buffers behind an injected `SoundPlayer`

## Status
Accepted (2026-12-18, project owner, after spike `prototypes/audio-spike/`: desktop Chrome 159 and Android 10 / Chrome 160; gaps listed under Validation Criteria accepted by the owner)

## Date
2026-12-17

## Last Verified
2026-12-17 (nothing measured; engine facts read from `docs/engine-reference/web/current-best-practices.md`; every NOT SOURCEABLE item is listed under Verification Required); 2026-12-18 (spike `prototypes/audio-spike/`: items 1, 3 on Android, 4, 5 on touch and 6 measured; Safari/iPadOS not available; evidence `production/qa/evidence/2026-12-18-adr-0010-audio-run.md`)

## Decision Makers
Project owner (user) with Claude. Owner decisions 2026-12-17: decoded Web Audio buffers (not `HTMLAudioElement`, not runtime-generated sounds); WAV mono 16-bit PCM files; a pure `audio` policy module with an injected `SoundPlayer` (`app` owns the browser); the ADR sets rules and provenance for the sound files only, real sounds come later through `/asset-spec` with `_ph` placeholders until then. Engine validation: `lead-programmer` (2026-12-17: 2 blocking items fixed: sound files moved to `public/audio/` and loaded by URL, because ADR-0001 §2 allows no non-JSON import from outside `src/`; gesture listeners kept for the whole session so a suspended or interrupted context can be resumed from a gesture; minor notes folded in). TD-ADR skipped (lean mode). **Amendment 2026-12-18 (owner, before acceptance):** spike `prototypes/audio-spike/` showed 10 console errors for the sound fetches under `file://`, so the player is disabled there (§1, §2; was a conditional fallback in Risks); §4 wording on the second `resume()` call corrected. No reviewer agent run.

## Summary
The feedback-audio GDD (#16) leaves open how sound is played on the web, in what format, where the files live and who touches the browser (Open Question 1; Required ADR #9). This ADR plays five short WAV files from `public/audio/` as decoded `AudioBuffer`s through one `AudioContext`, one new source per sound so sounds may overlap, behind a `SoundPlayer` interface that `app` implements; the `audio` module holds only the event→sound rules, the mute flag (`settings/audio`) and the `locked / ready / unavailable` state, and `app` forwards every user gesture to an idempotent `audio.gesture()` for the whole session.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1) |
| **Domain** | Audio |
| **Layer** | Presentation |
| **Knowledge Risk** | LOW for the unlock rule and `visibilitychange` (sourced); MEDIUM for the rest of Web Audio (`decodeAudioData`, context states, iPadOS behaviour: not in the engine reference) |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`, `current-best-practices.md` ("Sound starts after a gesture", "Time and the hidden tab"), `breaking-changes.md`, `deprecated-apis.md` (no audio entries); `design/gdd/feedback-audio.md` |
| **Post-Cutoff APIs Used** | `publicDir` and `import.meta.env.BASE_URL` under Vite 8, as already used by ADR-0002; no new Vite API. `AudioContext`, `decodeAudioData`, `AudioBufferSourceNode`, `visibilitychange` are long-established |
| **Verification Required** | (1) `decodeAudioData` on a context that is still `suspended` (decode before the first gesture); (2) WAV decoding on Safari/iPadOS; (3) context state `interrupted` / re-suspension on iPadOS after a lock or call, and `resume()` from a later gesture; (4) start latency on a club tablet; (5) a mouse `pointerup` and a `click` unlock (both [J]: the sourced list has mouse `pointerdown`, touch/pen `pointerup`, `keydown`, `touchend`); (6) `AudioContext` constructor availability and failure modes |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (layers, bus, composition root; Accepted first), ADR-0002 (`public/` copied into `dist/` except in single mode, `BASE_URL` URL rule; Accepted first), ADR-0005 (`settings` namespace, `registerSchema`, `put` results; Accepted first), ADR-0009 (`move-landed` contract incl. 0 ms slides; Accepted first) |
| **Enables** | The audio stories; the mute control slot in Home (`home-navigation.md` rule 13) |
| **Blocks** | Any `audio` module code; the first sound asset |
| **Ordering Note** | ADR-0007 (i18n) is a soft dependency: the `audio.` prefix (`audio.mute`, `audio.unmute`) must be in `data/i18n/prefixes.json` with owner `audio`. Payload names of `exercise-result` and `check-graded` are decided in the lesson-runner and mastery-check stories (architecture OQ 5); this ADR fixes only how `audio` reads them (§3). |

## Context

### Problem Statement
Five short sounds (piece placed, captured, check, exercise solved, practice or check completed) must play when the board or runner says so, never for a wrong move or a loss, with a persisted mute button. The GDD fixes the behaviour but defers how it is built: the playback API, the file format and loading, how the module is tested without a browser, and where the sounds come from (all NOT SOURCEABLE in the engine reference except the unlock rule).

### Constraints
- A browser starts audio `suspended` until a user gesture; only `keydown` (not Esc), mouse `pointerdown`, touch/pen `pointerup` and `touchend` grant activation, a touch `pointerdown` does not [S]. Unlocking in `pointerup`, `click` or `keydown` is the reference's recommendation [J].
- ADR-0001 §2: a specifier resolving outside `src/` must be `data/**/*.json`; sound files therefore cannot be imported and are loaded by URL from `public/`, as the engine files are (ADR-0002).
- Audio is optional: the app must run with no sound, no files and no `AudioContext` (principle 5; GDD rule 10).
- ADR-0001: `audio` is Presentation, listens to four events, imports no Feature module, has no module-level state, and gets everything through `createX(deps)`. No same-layer edge exists from `home` to `audio`.
- ADR-0005: the record is `settings/audio`; a corrupt or newer record is never deleted; a failed `put` is not retried.
- ADR-0009: `move-landed` fires for `drop` and `slide` (including 0 ms slides under reduced motion), never for `instant`.
- Club tablets, possibly iPads; no headers or backend; Vitest runs in Node (no DOM, no `AudioContext`).

### Requirements
- Sound starts when the piece lands (GDD Game Feel); a drag-drop plays at once.
- Overlap allowed; mute stops sounds that are playing.
- Sounds requested before unlock, while the tab is hidden, or before a file has loaded are dropped, never queued.
- Every GDD acceptance criterion with a "fake player" is a Vitest unit test.

## Decision

### 1. Playback: one `AudioContext`, decoded buffers, one new source per sound
- `app` builds `createWebAudioPlayer({ urls, enabled, createContext, fetch })` and injects it into `audio` as `deps.player`. This is the only code that touches `AudioContext`, `fetch` for sounds or `AudioBufferSourceNode`.
- **No I/O at construction (ADR-0001 §5).** The factory only stores its deps. The context is created inside `load()`, which `app` calls at start in the init order (the context starts `suspended`, which is allowed before a gesture [S]). If the constructor is missing or throws, `available` becomes false, `load()` resolves with every key failed, and `audio` goes to `unavailable`. **`enabled`:** `app` passes `location.protocol !== 'file:'`; when it is false, `load()` creates no context and fetches nothing, `available()` is false and every key is reported failed (spike 2026-12-18: under `file://` each failed fetch prints two console errors in Chrome, a CORS error and `net::ERR_FAILED`, which the `@boot` check counts).
- **Loading (GDD rule 10):** in the background, for each key: `fetch(url)` → `arrayBuffer()` → `decodeAudioData`. `load()` never rejects and resolves `{ failed: SoundKey[] }`; **`audio` logs each failed key once** (so the log is testable with a fake player). The other keys are unaffected; nothing blocks a screen.
- **Playing:** `play(key)` is synchronous. If the context is `running` and the buffer exists, it creates a new `AudioBufferSourceNode`, connects it to one master `GainNode` (gain 1) then to `destination`, calls `start(0)`, adds it to an active set and removes it on `ended`; returns `true`. Otherwise it returns `false` and nothing plays. A new sound never cuts an earlier one (GDD Edge Cases). `play` never calls `resume()`: only a gesture can (§4).
- **Context state:** the player reports `running` / not running through `onStateChange(fn)` (from the context's `statechange`). When the context leaves `running` (for example iPadOS `interrupted` or a re-suspension), `audio` goes back to `locked` and the next gesture resumes it (§4).
- `stopAll()` calls `stop()` on every active source (mute during a sound, GDD Edge Cases).
- **No volume data.** Loudness is part of the files: `move.*` set the reference level; `feedback.correct` and `feedback.complete` are mixed at or below it (GDD Visual/Audio). The master gain stays 1, there is no volume control, and no `tuning.json` section is added (ADR-0008 unchanged). Level changes are file changes.

### 2. File format and location
- Five files, `WAV`, **mono, 16-bit PCM, 44.1 kHz**, no encoder padding: `move-place.wav`, `move-capture.wav`, `move-check.wav`, `feedback-correct.wav`, `feedback-complete.wav`. Each at most 100 KB (1 s of this format is about 88 KB); lengths follow the GDD (≤ 1 s for `feedback.complete`).
- **Location: `public/audio/`**, committed as files (not generated), copied verbatim into `dist/` by Vite (ADR-0002 Decision 4: `publicDir` is `public` except in single mode). They are never imported: ADR-0001 §2 allows no non-JSON specifier outside `src/`.
- **URL rule:** the same as the engine (ADR-0002 Decision 3): `app` computes `new URL(import.meta.env.BASE_URL + 'audio/<name>.wav', document.baseURI)` for each key and passes `urls: Record<SoundKey, string>`. The URL table lives only in `app`.
- **Not hashed.** A replaced sound gets a new filename (for example `move-place-2.wav`) and the URL table changes with it, so caches never serve an old file under the old name.
- **`dist-single/` has no sounds** (`publicDir: false` in single mode) and runs from `file://`: the player is built with `enabled: false` (§1), so nothing is fetched, `audio` is `unavailable`, logs one warning per key (`console.warn`) and the boot smoke runs silently with no console error.
- **Provenance (rule, not a source).** Every file in `public/audio/` has an entry in `assets/provenance.yaml` (`path: public/audio/...`, `origin`, `licence`, `date`, `ships: true`). Only these origins may ship: `you` (self-recorded), `cc0`, `bought` or `licensed` with the licence id recorded. Until real sounds are chosen (`/asset-spec system:feedback-audio`), the files are placeholders named with the `_ph` suffix (`move-place_ph.wav`) and `placeholder: true`. A release gate item (release checklist): no `_ph` file in `dist/`, and every shipped file has a provenance entry.

### 3. Module split and event mapping
`audio` (presentation/audio) is pure policy; `app` owns every browser fact.

```ts
type SoundKey = 'move.place' | 'move.capture' | 'move.check' | 'feedback.correct' | 'feedback.complete';
type AudioState = 'locked' | 'ready' | 'unavailable';

/** Implemented by app (Web Audio); a recording fake in tests. Never throws, never rejects. */
interface SoundPlayer {
  available(): boolean;                        // false once no AudioContext could be made
  load(): Promise<{ failed: SoundKey[] }>;     // creates the context, fetches and decodes; background
  resume(): void;                              // calls context.resume() synchronously; rejection caught inside
  running(): boolean;                          // context.state === 'running'
  onStateChange(fn: (running: boolean) => void): () => void;
  play(key: SoundKey): boolean;                // sync; false = not played (missing, not running)
  stopAll(): void;
}
interface Audio {
  state(): AudioState;
  isMuted(): boolean;
  setMuted(muted: boolean): void;              // stops playing sounds, writes settings/audio
  gesture(e: { type: string; pointerType?: string; key?: string }): void; // every user gesture, see §4
  start(): void;                               // app calls after storage.open(): hydrate, then player.load()
  dispose(): void;                             // unsubscribes the four listeners and onStateChange
}
/** Pure: true for pointerup (any pointer type), click, and keydown other than Escape. */
function isUnlockGesture(e: { type: string; pointerType?: string; key?: string }): boolean;
function createAudio(deps: {
  bus: EventBus; player: SoundPlayer; storage: Pick<AppStorage, 'loadAll' | 'put' | 'registerSchema'>;
  isHidden: () => boolean; log: (msg: string, err?: unknown) => void;
}): Audio;
// AppStorage is `import type { Storage as AppStorage } from '../../foundation/storage'`:
// the DOM lib also declares a global `Storage`, so a missing import would type-check against the wrong one.
```
- **Can play** = `state() === 'ready'` and not muted and `!isHidden()`. Otherwise the event is dropped (GDD rules 7–9).
- **Rules** (pure functions, unit-tested with a fake player):
  - `move-landed` with `motion` `drop` or `slide`: `check` (a check or a mate) → `move.check`; else `capture` → `move.capture`; else `move.place`. Castling and promotion without capture or check → `move.place`. One sound per move (GDD rule 3). Flag names are those of `MoveFlags` in `shared-types`; the mapping is the single place that reads them.
  - `exercise-result`: a solved outcome (`solved-first-try`, `solved-after-retry` in `practice`; `correct` in `check`) → `feedback.correct`; any other outcome, or an outcome the mapping does not know → **silent**.
  - `practice-complete` → `feedback.complete`; `check-graded` with a passing verdict → `feedback.complete`; a failing verdict → silent.
  - Every other event (including `game-ended`, errors, storage status) → silent (GDD rule 6).
- The `exercise-result` outcome names and the `check-graded` verdict field are read through one small adapter in `audio`, so a payload rename in the runner or mastery stories changes one function. Note for the GDD sync: `architecture.md` §EventMap currently shows `check-graded: { lessonId; passed: boolean }` while the GDDs say `verdict`; the stories settle it.
- **Ordering.** `audio` plays in arrival order and never delays or reorders. The GDD rule "`feedback.correct` after the move sound" therefore needs `lesson-runner` to emit `exercise-result` **from its `move-landed` listener for the solving move, not from `move-played`**: the bus is depth-first (ADR-0001 §4) and the board delivers `move-played` then `move-landed` from its outbox (ADR-0009 §3), so an `exercise-result` emitted inside a `move-played` listener reaches `audio` before `move-landed`, and `feedback.correct` would play before `move.place` for drops and 0 ms slides. This is a requirement on the runner (follow-up: `lesson-runner.md` and its first story), tested in an [Int] check.

### 4. Unlock, hidden tab, mute control
- **Gestures for the whole session.** `app` adds `document.addEventListener(type, e => audio.gesture(e), { capture: true })` for `pointerup`, `click` and `keydown`, once, and never removes them (a touch `pointerdown` is never listened to). `audio.gesture(e)` is idempotent and cheap: if `isUnlockGesture(e)` is false (Esc), or the player is unavailable, or it is already `running`, it does nothing; otherwise it calls `player.resume()` **synchronously, inside the gesture handler**, with no `await` before it (activation may not survive an async gap). `pointerup` and `click` from one tap both arrive, about 2-14 ms apart (spike, Android Chrome 160); the context is usually still `suspended` when the `click` arrives, so `resume()` is called a second time. That is harmless: a second `resume()` on a resuming context resolves the same way (spike: one `statechange` to `running`, 46 ms after the `pointerup`).
- **States.** `locked` → `ready` when the player reports `running` (via `onStateChange`); `ready` → `locked` when the context leaves `running` (iPadOS `interrupted`, re-suspension); either → `unavailable` when `available()` is false. Sounds requested while `locked` are dropped and not replayed (GDD rule 8). The GDD table's `ready → unavailable` "if the audio device fails mid-session" is covered by `available()`; a context that only stops running is `locked`, not `unavailable`, because a gesture may bring it back.
- **Start.** `app` calls `audio.start()` after `storage.open()` resolved: `start` calls `registerSchema('settings', 1, upgrade)`, then `loadAll('settings')` (hydrate), then `player.load()` and logs each failed key once.
- **Hidden tab:** `app` passes `isHidden = () => document.visibilityState === 'hidden'` [S]. `audio` never touches `document` or `window`.
- **Muted flag:** a valid `settings/audio` record is exactly `{ muted: boolean }` (`data`); anything else (missing, corrupt key, other shape, `newer-version`) means sound on. `setMuted` writes the whole record with `put('settings', 'audio', { muted })`; a failed `put` keeps the value in memory for the session, shows nothing and does not retry (ADR-0005). A corrupt `settings/audio` that storage keeps ("never deleted") is overwritten by the next `put` when the learner toggles mute; this is intended. Before `start()` (or with storage `other-tab`) the flag is "sound on" in memory, and no sound can play then anyway. `audio` is the only code that writes `settings/audio`; a later module that adds a `settings` key shares the namespace's schema version and must amend this ADR.
- **Mute control:** `audio` exports `createMuteControl({ audio, t, document })` returning `{ element: HTMLButtonElement, dispose }` (speaker / crossed-out speaker, `aria-pressed`, `aria-label` from `t('audio.mute')` / `t('audio.unmute')`, keyboard-operable, no sound on click). It lives in its own file so it, and only it, uses a DOM `Document` (tested in Playwright, GDD AC 15). `app` creates it and injects `element` into `home`, which mounts it in the corner slot of the Home and board screens, the same way `home` mounts `board.element`. This adds no `home` → `audio` import.

### Architecture Diagram
```
app (composition root)                         presentation/audio                 browser
  public/audio/*.wav ─ urls ─►
  createWebAudioPlayer(urls, ctx) ── SoundPlayer ─► audio policy ──► settings/audio (storage)
  document: pointerup/click/keydown (whole session) ──► audio.gesture(e)   ▲   ▲
  document.visibilityState ───────────► isHidden()        │   │ on('move-landed' | 'exercise-result' |
  createMuteControl(...).element ──► home (mounts)        │   │    'practice-complete' | 'check-graded')
                                                   event bus (sync, ADR-0001)
```

### Key Interfaces
`SoundKey`, `AudioState`, `SoundPlayer`, `Audio`, `isUnlockGesture`, `createAudio`, `createMuteControl` as above. Files: `public/audio/<name>.wav`, URL `BASE_URL + 'audio/<name>.wav'` resolved against `document.baseURI`. Subscribed events: `move-landed`, `exercise-result`, `practice-complete`, `check-graded`. Storage: `settings/audio`, schema v1 (`{ muted: boolean }`).

### Implementation Guidelines
- Only the `SoundPlayer` implementation (built in `app`) may use `AudioContext`, `decodeAudioData`, `AudioBufferSourceNode` or fetch a sound file; no other module plays sound.
- `audio` must never use the globals `document`, `window`, `navigator` or `matchMedia`, and never import a Feature module; `createMuteControl` is the one exception and takes `document` by injection. Because these are globals (not imports, so `layers.test.ts` cannot see them) and the project has one `tsconfig` with the DOM lib, a unit test greps `src/presentation/audio/` (except the mute-control file) for them.
- Must import the storage type as `import type { Storage as AppStorage }` from the storage `index.ts`; never use the bare name `Storage` (DOM global).
- Must unlock only on `pointerup`, `click` or `keydown` (not Esc); must never unlock on a touch `pointerdown`.
- Must keep the gesture listeners for the whole session, and call `resume()` synchronously inside the gesture handler; `play()` must never call `resume()`.
- `createWebAudioPlayer` must do no I/O and create no `AudioContext` at construction; `load()` does both.
- Must drop (never queue, never replay) any sound requested while `locked`, hidden, muted, not yet loaded or missing.
- Must start a sound synchronously inside the event handler: no `setTimeout`, `requestAnimationFrame` or `await` between `move-landed` and `start(0)`.
- Must create a new source per sound and never stop an earlier sound except on mute.
- Must stay silent for any outcome the mapping does not list; there is no sound for an error, loss, draw, resignation, flagged mistake or screen change.
- Must not add a volume control, music, voice or vibration without amending this ADR and the GDD.
- Must keep the five files within the format and size rule of §2, and add a `provenance.yaml` entry with every file; must never ship a `_ph` file.
- Must build the player with `enabled: false` under `file://` (no context, no fetch); `audio` logs warnings, never console errors, for load failures.
- Must keep sound files in `public/audio/` and never import them (ADR-0001 §2); a replaced sound must get a new filename.
- Tests: Vitest with a recording fake `SoundPlayer` and the fake bus/storage; no fake timers needed. A recording player used by Playwright specs must not be reachable from the production build (check with a distinctive token, as ADR-0008 does for `lock-lt-open`).

## Alternatives Considered

### Alternative 1: `AudioContext` with decoded buffers (chosen)
- **Description**: as above.
- **Pros**: new source per play gives free overlap and clean stop; start is a function call with no element to seek; one context to unlock; the policy is testable with a fake player.
- **Cons**: Web Audio behaviour on iPadOS (context states, decode while suspended) is NOT SOURCEABLE; needs an `app`-side player and a manual tablet check.
- **Rejection Reason**: n/a (chosen).

### Alternative 2: `HTMLAudioElement` per sound
- **Description**: one `<audio>` (or `new Audio(url)`) per key, `currentTime = 0; play()`.
- **Pros**: very simple; no decode step.
- **Cons**: overlap of the same sound needs cloned elements; `play()` returns a promise that rejects when blocked; start latency is higher and less predictable; the engine reference covers the gesture rule for `AudioContext`, not for this path.
- **Rejection Reason**: latency and overlap are exactly what GDD Game Feel and Edge Cases require.

### Alternative 3: Generate the sounds at runtime with Web Audio
- **Description**: oscillators and envelopes, no files.
- **Pros**: no files, no licence question, no loading.
- **Cons**: "a wooden piece on a wooden board: dry, warm" is hard to get from oscillators; the sound design is then code, outside the asset and provenance flow.
- **Rejection Reason**: misses the GDD's intended feel; not tried.

### Alternative 4: MP3 or Opus/OGG instead of WAV
- **Description**: compressed files.
- **Pros**: smaller.
- **Cons**: MP3 encoders add leading silence (tens of ms) that hurts sync with the landing; Opus/OGG support on Safari/iPadOS is not sourced and varies by container; the whole set is under 200 KB as WAV.
- **Rejection Reason**: size is not a problem here; timing and support are.

### Alternative 5: Import the files with Vite `?url` from `assets/audio/`
- **Description**: `app` imports each WAV with `?url`; Vite emits hashed files.
- **Pros**: content-hashed filenames, no manual rename on replacement.
- **Cons**: breaks ADR-0001 §2 (only `data/**/*.json` may be imported from outside `src/`), so ADR-0001 would need a second amendment; whether `vite-plugin-singlefile` inlines WAVs as `data:` URIs and whether `fetch` of a `data:` URL works under `file://` are NOT SOURCEABLE.
- **Rejection Reason**: owner chose `public/audio/` (2026-12-17, lead-programmer blocking item 1): same mechanism as the engine files, no ADR-0001 change.

### Alternative 6: Remove the gesture listeners after the first unlock
- **Description**: listeners removed once `ready`; `play()` calls `resume()` when the context stops running.
- **Pros**: no handler call per gesture after unlock.
- **Cons**: `resume()` from a bus event is not a gesture, so a suspended or interrupted context may never come back (lead-programmer blocking item 2; whether iPadOS allows it is NOT SOURCEABLE).
- **Rejection Reason**: owner chose listeners for the whole session.

### Alternative 7: `audio` owns the DOM listeners and the mute button import path
- **Description**: `audio` attaches the gesture and `visibilitychange` listeners itself; `home` imports `audio` for the button.
- **Pros**: fewer injected pieces.
- **Cons**: unit tests need a DOM or heavy fakes; adds a `home` → `audio` same-layer edge that ADR-0001 does not list.
- **Rejection Reason**: ADR-0009 and ADR-0001 already keep browser facts in `app` and mount foreign elements from `home`.

## Consequences

### Positive
- Every GDD unit criterion (AC 1–3, 6–8, 10–13) runs in Node with a fake player; only the button, the real-event flows and the listening test need a browser.
- The module has no DOM or Web Audio global, so it cannot break a Node test.
- Failure reduces function only: no context, no file, a hidden tab or a failed save leaves the app running silently.

### Negative
- An `app`-side player and a second small file (`createMuteControl`) must be maintained and kept in step with the interface.
- Loudness balance is baked into files; changing a relative level means editing audio, not a setting.
- Sound files are not content-hashed; replacing one needs a new filename and an edit of the URL table in `app`.
- `dist-single/` has no sounds; the boot smoke cannot hear anything (it never needed to).
- One cheap handler call per gesture for the whole session.
- Behaviour on iPadOS (decode while suspended, `interrupted`) is unverified and may need a follow-up amendment.

## Risks
- **Decode before unlock.** `decodeAudioData` on a `suspended` context may not work on every browser (not sourced). **Verified 2026-12-18 on Android Chrome 160** (5/5 decoded while `suspended`); Safari/iPadOS not tested. Mitigation: fallback is to fetch the bytes at start and decode once the context is `running` (first gesture), accepting that sounds requested before decoding finishes are dropped (rule 10 already allows it).
- **iPadOS context states.** After a lock or call the context may become `interrupted`. Mitigation: `audio` returns to `locked`, sounds are dropped until the next gesture calls `resume()` (§4); checked on a club tablet.
- **Late first sounds.** Files may finish loading after the first moves. Mitigation: loading starts at app start; a not-yet-loaded sound is dropped by rule; measured on tablet.
- **Boot check and console noise.** `dist-single/` has no `audio/` files and runs from `file://`, so every sound fetch fails there; `tests/integration/boot.single.spec.ts` counts console errors and page errors. Mitigation: `app`'s `log` for audio load failures writes `console.warn`, `load()` catches every fetch error so none surfaces as an unhandled rejection; the first audio story runs `@boot`. **Resolved 2026-12-18:** Chrome 159 prints two console errors per failed `fetch` under `file://`, so the player is built with `enabled: false` there (§1).
- **Host MIME for `.wav`.** `decodeAudioData` reads bytes, so a wrong `Content-Type` should not matter (not sourced); added to the release checklist next to the `.wasm` MIME item (ADR-0002).
- **Ordering of `exercise-result`.** If the runner emits it before the solving move lands, `feedback.correct` plays before the move sound. Mitigation: requirement on `lesson-runner`, covered by an [Int] check.
- **Unlicensed or placeholder sound ships.** Mitigation: provenance entry per file; release checklist item; `_ph` files rejected.
- **`settings` namespace shared by later keys.** One schema version covers all keys. Mitigation: this ADR must be amended by the first module that adds a key.
- **Screen readers.** The GDD cannot lower sound while a screen reader speaks (NOT SOURCEABLE); accepted.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| feedback-audio.md | Open Question 1: how to play (Web Audio), file format, sources | §1 Web Audio buffers; §2 WAV and provenance rule; sources left to `/asset-spec` with `_ph` placeholders |
| feedback-audio.md | Core Rules 1–4: five sounds, `move-landed`, priority check > capture > place, one sound per move | §3 mapping rules |
| feedback-audio.md | Core Rules 5–6: `feedback.correct` / `feedback.complete`, always silent for wrong, loss, errors | §3 mapping; unknown outcomes are silent |
| feedback-audio.md | Core Rule 7: mute button, persisted in `settings/audio`, session-only when storage fails | §4 muted flag, `createMuteControl` |
| feedback-audio.md | Core Rule 8: unlock on first `pointerup`/`click`/`keydown`, drop earlier sounds | §4 gestures forwarded by `app` for the whole session; pure `isUnlockGesture` (AC 12 as a unit test); `play` drops when not `ready` |
| feedback-audio.md | Core Rules 9–10: hidden tab, background load, missing file dropped, app runs without sound | §4 `isHidden`; §1 loading and per-key failure |
| feedback-audio.md | Edge Cases: overlap, mute during playback, missing `move.check` plays nothing, unavailable | §1 new source per play, `stopAll`; §3 `unavailable` |
| feedback-audio.md | Game Feel: sound at landing, drag-drop plays at once | Implementation Guidelines: synchronous `start(0)` |
| feedback-audio.md | AC 1–3, 6–8, 10–13 [Unit] with a fake player | §3 `SoundPlayer` seam |
| feedback-audio.md | AC 14–15 [Int]: unavailable run, mute button | §1 `available`; §4 `createMuteControl` |
| interactive-board.md / ADR-0009 | `move-landed` (also for 0 ms slides, never for `instant`) | §3 |
| local-storage.md / ADR-0005 | `settings/audio`, corrupt or newer record means sound on | §4 |

## Performance Implications
- **CPU**: decode of five short buffers at start (off the critical path); one source node per sound at play time, negligible.
- **Memory**: decoded mono float32 audio is about 176 KB per second; about 2 s in total, so well under 1 MB.
- **Load Time**: about 170 KB of WAV in the background at start; nothing blocks Home.
- **Network**: five small requests from `audio/`; names change when a file is replaced, so long cache lifetimes are safe.

## Migration Plan
No audio code exists. Order for the first story: `SoundPlayer` interface, `isUnlockGesture` and `createAudio` with a fake player (unit tests), then the Web Audio player in `app`, then `createMuteControl` and the Home slot, then the gesture listeners, then placeholder files in `public/audio/` with provenance entries. Follow-ups when this ADR is written (owner approval): `architecture.md` (audio row, Data Flow 5, Required ADR #9); the `audio.` prefix in the i18n prefix table; the `lesson-runner` ordering requirement of §3.

## Validation Criteria
- The GDD [Unit] criteria listed above pass with a recording fake `SoundPlayer`.
- Playwright: with a recording player, the flows of AC 4, 5, 9, 14 and 15 pass; the mute button is present on Home and on a board screen, labelled, keyboard-operable, and silent when pressed.
- Real browser (Chrome and Safari/iPadOS): the first `pointerup` unlocks; an Esc `keydown` does not; a touch `pointerdown` alone does not; after unlock the first move sound plays.
- Measured on a club tablet: time from `move-landed` to audible sound (GDD threshold is NOT SOURCEABLE; this records the number), and behaviour after a screen lock.
- `decodeAudioData` before unlock works on the target browsers, or the fallback of Risks is adopted.
- `dist/audio/` contains the five WAV files and no `_ph` file; `dist-single/` boots with no console error (`@boot`).
- Served `dist/` (ADR-0002 `served` and `served-subpath` projects): the five files load from the root and from a sub-path.
- After a simulated suspension (context `suspend()` in a test page), the next `pointerup` returns `audio` to `ready`.
- Break check for the globals grep: add `document.title` to a non-control file in `src/presentation/audio/`; the test must fail; remove it.
- Manual listening test, GDD AC 16.

**Verification results 2026-12-18** (spike `prototypes/audio-spike/`, evidence `production/qa/evidence/2026-12-18-adr-0010-audio-run.md`):
- **Item 1** decode before unlock: PASS on Android 10 / Chrome 160 (context `suspended`, 5/5 WAVs decoded while suspended, load 124 ms). The fallback of Risks is not needed there.
- **Item 3** (Android, not iPadOS): screen lock (12 s hidden) and app switch (24 s and 84 s hidden): the context stayed `running`, no `statechange`, the next taps played. `interrupted` not seen.
- **Item 4** latency: JS from the call to `start(0)` returning 0-0.3 ms; the browser reports `baseLatency` 5.3 ms + `outputLatency` 64 ms, about 69 ms (reported, not measured by ear; the owner's ear ratings could not be matched to sounds and are not used). Desktop Chrome 159: 10.7 ms + 0 ms.
- **Item 5** on touch: PASS (first tap's own sound dropped while `suspended`, `resume()` from `pointerup` → `running` 46 ms later). Mouse `pointerup` / `click` and Esc **not verified**: in a Playwright-launched Chrome every `AudioContext` starts `running` without a gesture (control failed, cause not identified).
- **Item 6**: PASS on desktop Chrome 159 (`AudioContext` undefined, or constructor throws → `unavailable`, no page error, no console error).
- Suspended then a later gesture: PASS on desktop (`suspend()`, `play` returns `false`, next click resumes, next `play` returns `true` and ends).
- 26 of 26 started sounds fired `ended` on the tablet.
- **Not run, accepted by the owner:** item 2 and item 3 on Safari/iPadOS (no iPad), mouse unlock, `feedback.complete` on the tablet and the overlap check (GDD Edge Cases), the tablet model. These stay in the Validation Criteria above for the audio stories.

## Related
- `design/gdd/feedback-audio.md` (primary), `interactive-board.md`, `lesson-runner.md`, `mastery-check.md`, `local-storage.md`, `home-navigation.md`, `i18n.md`
- ADR-0001 (layers, bus), ADR-0005 (`settings` namespace), ADR-0009 (`move-landed`), ADR-0007 (`audio.` prefix), ADR-0002 (build, asset URLs), ADR-0008 (no tuning section added)
- `docs/engine-reference/web/current-best-practices.md` ("Sound starts after a gesture", "Time and the hidden tab")
- `assets/provenance.yaml`
