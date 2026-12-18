# ADR-0011: Screen Routing and Browser Back

## Status
Accepted

## Date
2026-12-17

## Last Verified
2026-12-17 (MDN pages named under References Consulted read on this date; engine-reference has no History page)

## Decision Makers
Project owner (2026-12-17: history entries only, no URL; replace on screen switch; restore-first Back; ignore Forward; a device spike gates acceptance). Claude (draft). Lead-programmer engine review 2026-12-17: 4 blocking items, B2-B4 fixed in this text, B1 turned into the acceptance spike (Ordering Note). TD-ADR skipped (lean mode). Amended 2026-12-17 (architecture review 2026-12-17b, Conflicts 1-3: boundary-test pattern narrowed to navigation and history calls, test type-checking cites ADR-0001, `coach` guard owned by Home): no reviewer agent run; Last Verified unchanged. Amended 2026-12-17 (owner, back-button spike S1 failed on Chrome 158 desktop and a Chrome Android tablet): Decision 3 replaced by the former Alternative 4 (ask first; re-add the entry only from the Stay tap); acceptance still gated on device runs of the amended policy; no reviewer agent run. Amended again 2026-12-17 (owner): spike run 2 S2 passed on Chrome desktop; no iPad available; the spike no longer gates acceptance and no further device runs are made. Amended 2026-12-18 (architecture review 2026-12-17d, Conflict 1, owner chose the recommended option): router dependency renamed `historyPort`; the boundary rule and test match `window.history` and a bare `history.` instead of any `history.`, and no longer list `back` / `forward` / `go` as bare names (they are `HistoryPort` methods); no reviewer agent run.

## Summary
home-navigation rule 11 needs the browser's Back button to act as the current screen's leave button, and the GDD says a reload returns to Home with nothing restored. The decision: the URL never changes; Home owns one `ScreenRouter` that keeps at most one marker history entry above the base (Home) entry, asks the screen whether it may be left on Back and re-adds the entry only when the learner taps Stay, refuses screen switches outside a fixed edge table, and ignores Forward.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1) |
| **Domain** | UI (screen routing, browser History API) |
| **Layer** | Presentation |
| **Knowledge Risk** | MEDIUM: the History API is Baseline widely available (MDN), but `docs/engine-reference/web/` has no page on it, so every History fact here comes from MDN, and browser interventions on history entries are NOT SOURCEABLE |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`, `breaking-changes.md`, `deprecated-apis.md` (no routing or History content; nothing deprecated applies). MDN, read 2026-12-17: History API, `History.pushState`, `History.replaceState`, `Window: popstate event`, `History.back`, Working with the History API, Navigation API |
| **Post-Cutoff APIs Used** | None. `history.pushState`, `popstate`, `history.back` are Baseline since July 2015 (MDN). The Navigation API (Baseline 2026, newly available) is not used (Alternative 5) |
| **Verification Required** | Spike done as far as the owner chose (Ordering Note; acceptance no longer gated). On every release: `location.href` and `document.baseURI` unchanged after `open` on `vite preview` and the sub-path host; AC 19 in Playwright |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (Accepted 2026-12-18; §5 makes Home the only module that changes the screen or URL and fixes the factory and DI rules). ADR-0002 (Accepted 2026-12-18; `base: './'`, sub-path hosting and the `document.baseURI` URL rule that rule out path routes; its `served` and `served-subpath` Playwright projects, not yet in `playwright.config.ts`, run this ADR's integration checks) |
| **Enables** | The Home epic; home-navigation AC 19 |
| **Blocks** | No story exists yet. When `/create-epics` writes the Home epic, its routing stories (TR-home-002) stay blocked until this ADR is Accepted |
| **Ordering Note** | **Back-button spike** (gated acceptance from review B1 until the owner lifted the gate, 2026-12-17, below), `prototypes/back-button-spike/`, results in its README. **Run 1 (2026-12-17), restore-first policy:** S1 FAILED on Chrome 158 desktop (3 of 3 second Backs with the confirm open left the app: `pagehide` with no `popstate`) and on a Chrome Android tablet (owner report: first Back shows the confirm, second Back leaves); S3: Playwright `goBack()` on headless Chromium 160 does not reproduce the skip. Decision 3 was amended accordingly. **Run 2 (2026-12-17), `?mode=alt4`, Chrome 158 desktop:** S2 PASS (Back with no recent tap shows the confirm; Stay re-adds the entry with a tap behind it; the next Back shows the confirm again); S4 partly: the marker survives a reload and boot clears it, Back from Home after a reload not run. **Owner decision 2026-12-17: the spike no longer gates acceptance; no further device runs.** Not run: S2 on the Android tablet; S1, S2 and S5 on Safari on iPadOS (no iPad available); the second half of S4 (Risks, Untested targets). Also: `requestLeave` (Decision 5) is a new method on lesson-runner, ai-opponent and post-game; their stories add it (the `coach` guard is Home's own, Decision 5) |

## Context

### Problem Statement
home-navigation Open Question 1 says routing, URL and Back "becomes an ADR before code". The browser's Back button is the control a child on a tablet is most likely to press by reflex. Without a decision it either closes the app mid-lesson or abandons a game without the confirm that ai-opponent rule 10 requires.

### Constraints
- Home is the only module that changes the screen or URL; others ask by event or return value (ADR-0001 §5, registry `screen_route`).
- `base: './'`, sub-path hosts supported, page URL must end in `/` or `index.html`, because the engine and audio URLs resolve against `document.baseURI` (ADR-0002, ADR-0010).
- Reload mid-lesson or mid-game returns to Home; nothing is restored (home-navigation Edge Cases; ai-opponent rule 10).
- Back on a non-Home screen does what that screen's leave button does, confirm included; Back on Home leaves the app (rule 11, AC 19). Only the GDD's transitions between screens are allowed (rule 10, rule 12, AC 21).
- Modules are built by `createX(deps)` in `src/app/`, no module-level state, testable with fakes in Node (ADR-0001 §5).
- MDN: `popstate` fires when the browser navigates to an entry; `pushState` and `replaceState` never fire it; `back()` is asynchronous. MDN does not say a page can cancel a Back.

### Requirements
- Back from lesson, game, analysis or coach reaches Home through the screen's own leave path; a declined confirm keeps the learner on the screen.
- After the learner taps Stay, the next Back asks again. A second Back while a confirm box is open leaves the app (amended 2026-12-17: browsers skip an entry re-added inside `popstate`, spike run 1), losing a running game the way closing the tab does (ai-opponent rule 10).
- Forward never reopens a screen.
- The routing policy runs in Vitest under Node against a fake history.
- The URL, `document.baseURI` and every relative file URL are unaffected.

## Decision

### 1. The URL never changes
No screen has a URL: no hash, path or query, and no fragment links (`<a href="#...">`) anywhere, since a fragment navigation adds an entry and fires `popstate`; the coach link of rule 8 is a `<button>`. History entries exist only so Back has something to pop. There are no deep links; a bookmark or a reload always opens Home. `pushState` and `replaceState` are always called with the current `location.href`.

### 2. Entry model: base plus at most one marker, read from the browser
- The base entry is Home (the document's own entry).
- The marker entry's state is only `{ ichessScreen: true }`: no screen id, lesson id or data. Nothing is restored, and MDN says some browsers limit the state's serialised size.
- The router never keeps its own "entry pushed" flag. It reads `hasMarker()` (is the current entry a marker) at the moment it acts, so a failed push, a lost `back()` or a skipped entry cannot make it pop out of the app.
- `open` (from Home): `push()` only if `!hasMarker()`.
- `replace` (between non-Home screens): no history call.
- Leaving to Home: the screen becomes `home` first; then, only if `hasMarker()`, set `expectedPops = 1` and call `back()` (reset to 0 if `back()` returns false). History is never deeper than base + 1.
- `show('home' | 'blocked')` is valid only from `loading` (storage turns `other-tab` only at start, GDD States); elsewhere it returns false and logs.

### 3. Back: ask first; re-add the entry only from Stay (amended 2026-12-17)
Each `popstate` handler reads `hasMarker()` and the router state synchronously, before any await, and decides by router state, not by `event.state` alone. **The `popstate` handler never calls `push()`**: an entry added there has no user interaction behind it, and Chrome then skips the entry below it on the next Back (spike run 1, Ordering Note).

| When `popstate` arrives | Action |
|---|---|
| `expectedPops` is 1, inside `POP_SETTLE_MS` since `back()`, and `!hasMarker()` | Our own `back()` landing: set `expectedPops = 0`, nothing else |
| Screen is `home`, `loading` or `blocked` and `hasMarker()` (Forward, or a leftover entry) | Set `expectedPops = 1`, call `back()`. Nothing opens |
| Screen is `home`, `loading` or `blocked`, no marker | Nothing. The next Back leaves the app as normal |
| Non-Home screen, a leave is pending | Nothing. Never a second `requestLeave`; the next Back leaves the app (accepted) |
| Non-Home screen, no leave pending | No push. Start the shared pending leave (Decision 5) |

- **`'stayed'`:** the router calls `push()` if `!hasMarker()`. The guard resolves `'stayed'` from inside the Stay tap's handler, so the router's continuation runs in that task's microtasks and the new entry has the tap's user activation behind it.
- **`'left'` after Back:** the browser is already on the base entry, so the leave-to-Home path (Decision 2) finds no marker and calls no `back()`.
- **`'left'` after the in-app leave button:** the marker is still there, so the leave-to-Home path calls `back()` as before.
- If the browser skipped the marker and landed below base, the page is gone; nothing to handle. That the Stay push keeps the next Back working is verified on Chrome desktop only (spike run 2); other targets are untested (Risks, Untested targets).

### 4. Forward, reload and boot
- `start()` (called by `app` in its init order; no I/O at construction) subscribes to `popstate` and, if `hasMarker()` (a reload on a marker entry), calls `clearMarker()`. Expected cost: after such a reload the first Back from Home goes to the old base entry rather than leaving the app. Whether that is a `popstate` or a full reload of the app is NOT SOURCEABLE (spike S4); either way the learner ends on Home.
- No `beforeunload` handler: closing or reloading mid-game silently loses the game, as ai-opponent rule 10 says. Its absence also keeps the page eligible for the back-forward cache.

### 5. Leaving, switching and busy rules
- **One pending leave**, `pending: Promise<LeaveAnswer> | null`, shared by Back and by `leave()` (the in-app leave button), cleared in `finally`. Whoever starts it calls `guard.requestLeave()`; anyone arriving while it is set joins it. `'left'` takes the leave-to-Home path (Decision 2). `'stayed'` re-adds the entry (Decision 3). A thrown guard counts as `'stayed'` and is logged; its push has no tap behind it, so the next Back may leave the app. If the screen changed while waiting (a token check), the answer is dropped.
- **`open`** works from Home only; elsewhere it returns false, so a double tap opens one session (AC 20).
- **`replace`** follows a fixed edge table taken from the GDD States table and rule 10: `lesson → lesson` (a new check after the practice summary), `game → analysis`, `analysis → lesson`. Every other pair returns false. Home turns false into `refused` for a lesson-open request from post-game (rule 10, AC 18, AC 21) and into a silent ignore for a tap.
- **Busy:** while a leave is pending, or while `expectedPops` is 1 inside `POP_SETTLE_MS`, `open` and `replace` return false (Home ignores it, no error log). `POP_SETTLE_MS` is 1000 ms, a technical guard read against the injected clock, not a GDD value; the number is a judgement, not derived (the spike may refine it). After the window the pop is assumed lost and `expectedPops` is cleared. No timer is created; the window is checked lazily.
- **`coach` has no module behind it (amended 2026-12-17).** It is a Home-owned screen (one explanatory line and the export button, `home-navigation.md`). `home` passes a built-in guard whose `requestLeave()` resolves `'left'` at once: it closes no session and asks nothing.
- **`LeaveGuard.requestLeave()`** is implemented by the module behind each other non-Home screen. It does its own side effects first (lesson-runner closes the session `abandoned`; ai-opponent cancels `play`, ends the game `abandoned`, shows the confirm while the game runs and leaves without asking while `scanning`), then resolves. A guard whose session already ended while its confirm was open resolves `'left'`. A guard resolves `'stayed'` only from inside the Stay tap's handler (amended 2026-12-17, Decision 3). A guard must resolve on every path; a guard that never resolves wedges routing (unit test documents this).
- **`dispose()`** unsubscribes from `popstate` and drops a pending answer.

### Architecture Diagram
```
 app ── builds ──► HistoryPort (only code that touches history / popstate / location)
  │                      ▲
  └─ createScreenRouter({ history, clock, log }) ─► ScreenRouter (pure policy, src/presentation/home/)
                                                     ▲        │
   Home screens ── open / replace / leave ───────────┘        │ requestLeave()  (one pending)
                                                              ▼
                        lesson-runner · ai-opponent · post-game  (LeaveGuard)
                        coach: Home's built-in guard, answers 'left' at once

 history:  [ base = Home ]             Home showing
           [ base ][ marker ]          lesson, game, analysis or coach
 Back from marker -> now on base, no push -> ask guard -> 'left': screen=home (no back(): already on base)
                                                      -> 'stayed': push() inside the Stay tap
 Leave button      -> ask guard -> 'left': screen=home, expectedPops=1, back()
```

### Key Interfaces
```ts
type ScreenId = 'loading' | 'blocked' | 'home' | 'lesson' | 'game' | 'analysis' | 'coach';
type OpenScreen = 'lesson' | 'game' | 'analysis' | 'coach';
type LeaveAnswer = 'left' | 'stayed';

/** Implemented by the module behind each non-Home screen. Must resolve on every path;
 *  resolves 'stayed' only from inside the Stay tap's handler. */
interface LeaveGuard { requestLeave(): Promise<LeaveAnswer>; }

/** Built by app; the only code that touches window.history. Never throws: false means the call failed. */
interface HistoryPort {
  push(): boolean;                   // history.pushState({ ichessScreen: true }, '', location.href)
  back(): boolean;                   // history.back()
  hasMarker(): boolean;              // history.state?.ichessScreen === true
  clearMarker(): boolean;            // history.replaceState(null, '', location.href)
  onPop(fn: () => void): () => void; // popstate listener; returns the remover
}

interface ScreenRouter {
  start(): void;
  screen(): ScreenId;
  show(screen: 'home' | 'blocked'): boolean;            // from loading only
  open(to: OpenScreen, guard: LeaveGuard): boolean;     // from home only
  replace(to: OpenScreen, guard: LeaveGuard): boolean;  // edge table only
  leave(): Promise<LeaveAnswer>;                        // in-app leave button; joins a pending leave
  dispose(): void;
}

export function createScreenRouter(deps: {
  historyPort: HistoryPort; clock: { now(): number }; log: (m: string) => void;
}): ScreenRouter;
```

### Implementation Guidelines
- Must route every screen change through `ScreenRouter`; must never use `window.history` or a bare `history.` (one not preceded by `.` or an identifier character, so `history.back()`, `history.forward()` and `history.go()` are covered while `deps.historyPort.back()` and ADR-0004's own `this.history` are not), nor `pushState`, `replaceState` or `popstate`, nor change the entry or navigate (`location.href =`, `location.hash`, `location.assign`, `location.replace`, `location.reload`), outside `src/app/history-port.ts`. Reading `location.protocol` or `location.href` elsewhere in `src/app/` is allowed (ADR-0010 `file:` fallback).
- Must never put a screen id, lesson id or data in the history state or the URL; must never use fragment links.
- Must decide `push()` and `back()` from `hasMarker()` read at that moment; must never keep a separate "entry pushed" flag.
- Must read `hasMarker()` and router state synchronously at the start of the `popstate` handler, before any await.
- Must set `expectedPops = 1` before calling `back()`, since `popstate` arrives later.
- Must never call `push()` in the `popstate` handler; push only from `open` (a tap) or from a `'stayed'` answer inside the Stay tap. Must keep a single pending leave shared by Back and `leave()`.
- Must keep the `replace` edge table identical to the GDD States table; adding a pair needs a GDD change.
- Must wrap every `history` call in try/catch and return false (`SecurityError` on too-frequent calls, `DataCloneError`: MDN).
- Must keep `src/presentation/home/` free of `window`, `document`, `history` and `location` in the router files (grep unit test, as ADR-0010 does for audio).
- Must not add `beforeunload`, `hashchange` or Navigation API handlers without a new ADR.
- Unit tests must drive time through the injected clock object, never `vi.useFakeTimers()` for this module, and must include a fake HistoryPort that delivers `popstate` late (asynchronously) as well as at once.

## Alternatives Considered

### Alternative 1: Hash routes with deep links (`#/lesson/ID`)
- **Description**: Each screen has a hash; Back and the URL follow it.
- **Pros**: Bookmarkable; Back is natural.
- **Cons**: A link or reload into `#/lesson/ID` must be refused or redirected, because nothing resumes and locked lessons must stay locked; a second source of truth for the screen.
- **Rejection Reason**: Owner chose entries only; the GDD has no use for deep links and says reload returns to Home.

### Alternative 2: Path routes through `pushState` (`/lesson/ID`)
- **Description**: Real paths in the address bar.
- **Pros**: Familiar URLs.
- **Cons**: Changes `document.baseURI`, breaking the engine, audio and data URLs; a reload needs the host to rewrite unknown paths, which plain and sub-path static hosts do not (ADR-0002).
- **Rejection Reason**: Contradicts ADR-0002.

### Alternative 3: No history integration
- **Description**: Back leaves the app from every screen.
- **Pros**: Nothing to build.
- **Cons**: Leaves mid-lesson; abandons a game without the confirm.
- **Rejection Reason**: Contradicts rule 11 and AC 19.

### Alternative 4: Restore first, then ask (Decision 3 before 2026-12-17)
- **Description**: On Back, re-add the marker inside `popstate`, then ask the guard, so an entry stays in place while the confirm box is open.
- **Pros**: In theory a second Back with the confirm open lands back in the app instead of closing it.
- **Cons**: The re-added entry has no user interaction behind it. Spike run 1: on Chrome 158 desktop (3 of 3) and a Chrome Android tablet, the second Back skipped the Home entry and left the app anyway (`pagehide`, no `popstate`), so it bought nothing and leaves an entry the browser treats as skippable. Headless Chromium under Playwright does not show the skip.
- **Rejection Reason**: Rejected by the spike (2026-12-17); was the original Decision 3. The former Alternative 4 (ask first, re-add only from Stay) is now Decision 3.

### Alternative 5: Navigation API (`navigation.addEventListener('navigate')`)
- **Description**: Intercept Back and cancel it.
- **Pros**: Could veto a Back directly.
- **Cons**: MDN: cancellation of traverse (back/forward) navigations "is not yet implemented"; Baseline 2026 "newly available", so older club tablets may lack it.
- **Rejection Reason**: Cannot do the one thing it was needed for, and is not widely available.

## Consequences

### Positive
- Back from every screen is that screen's leave button, confirm included; Forward cannot reopen a screen; only GDD transitions can happen.
- The URL, `document.baseURI` and every file URL stay as ADR-0002 and ADR-0010 assume; no host configuration.
- The policy is plain TypeScript over a fake HistoryPort, unit-testable in Node.

### Negative
- Accepted without device runs on Android Chrome (S2) and Safari on iPadOS; browser interventions on history are NOT SOURCEABLE, and only Chrome desktop was measured (Risks, Untested targets).
- A second Back while a leave confirm is open leaves the app; a running game is lost as if the tab were closed (amended 2026-12-17).
- After a reload on a screen, the first Back from Home does not leave the app.
- A lost `back()` can swallow one tap or one real Back for up to `POP_SETTLE_MS`.
- lesson-runner, ai-opponent and post-game gain a `requestLeave` method their GDDs do not name.

## Risks
- **B1, history intervention: CONFIRMED 2026-12-17** (spike run 1: Chrome 158 desktop, Chrome Android tablet; the browser rule itself remains NOT SOURCEABLE): a `pushState` made inside `popstate` has no user interaction, and Back then skips the Home entry. Mitigation: Decision 3 amended, no push in `popstate`; pushes only follow taps. The Stay push passed on Chrome desktop (spike run 2); other targets untested (below).
- **Untested targets (accepted by the owner 2026-12-17):** the Stay push is verified on Chrome desktop only (spike run 2). If Android Chrome or Safari skips it, a Back after Stay leaves the app and a running game is lost, as when the tab is closed. Whether iPadOS swipe-back fires `popstate`, and whether Back from Home after a reload on a screen is a `popstate` or a full reload, are unknown (NOT SOURCEABLE, not run). The manual club-tablet check in Validation Criteria is the only remaining coverage.
- **Back-forward cache**: Chrome 158 desktop restored the page on a marker entry with the router consistent (spike run 1, `pageshow` with `persisted`); Safari not run.
- **Throttled history calls** (MDN: `SecurityError` when too frequent; `back()` may be ignored): human-paced use, the port returns false, `hasMarker()` guards `back()`, the settle window clears a lost pop.
- **Playwright `goBack()`**: a same-document traversal may return `null` and does not wait for the confirm; tests assert with locator expectations, and "Back at Home leaves" as a change of `page.url()`. It does not reproduce the browser's skip of entries added without user interaction (spike S3), so integration tests cannot catch a regression of Decision 3; the unit test "the `popstate` handler never calls `push()`" and the manual tablet check cover it.
- **History jump menu** (long-press Back to a far entry) unloads the app; unavoidable and accepted.
- **Test type-checking (amended 2026-12-17):** unit tests, including this ADR's grep test, are type-checked by `tsconfig.node.json` (ADR-0001 §3: `include: ["tests", "tools", "src"]`, `types: ["vite/client", "node"]`), run in both builds. No extra config is needed.
- **`POP_SETTLE_MS`** is a code constant outside `tuning.json`, as it is not a GDD value (ADR-0008 covers GDD values).

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| home-navigation.md | Rule 11 (TR-home-002): Back acts as the current screen's leave button, confirm included; Back at Home leaves the app | Decisions 2, 3, 5 |
| home-navigation.md | Rule 10: Home is the only place the screen changes; the allowed next screens | `ScreenRouter` in Home; HistoryPort only in `app`; `replace` edge table |
| home-navigation.md | Rule 12 and AC 21: one main screen at a time; a lesson-open request during a game is refused | `replace` edge table; false becomes `refused` |
| home-navigation.md | Open Question 1 / "→ becomes an ADR": routing, URL and Back | This ADR; the URL never changes |
| home-navigation.md | Edge Cases: reload mid-session returns to Home, nothing restored | No data in history state; stale marker cleared at boot |
| home-navigation.md | Edge Cases and AC 20: double tap opens once; taps ignored during a transition | `open` only from Home; busy rules |
| home-navigation.md | AC 19: Back in a game shows the leave confirm; Back in a lesson ends it `abandoned` and returns Home | `LeaveGuard` contract; Playwright test |
| ai-opponent.md | Rule 10: leaving a running game needs a confirm; leaving while `scanning` does not and keeps the scan | ai-opponent's `requestLeave`; the router asks and never decides |
| lesson-runner.md | Leaving a lesson ends the session `abandoned` | lesson-runner's `requestLeave` resolves `'left'` after closing the session |

## Performance Implications
- **CPU**: One `pushState` per screen opened from Home and per Stay, at most one `back()` per leave; no timers, no polling.
- **Memory**: One counter, one timestamp, one pending promise.
- **Load Time**: None.
- **Network**: None.

## Migration Plan
No routing code exists yet (`src/` holds only the template). Order: the spike (`prototypes/back-button-spike/`, concluded 2026-12-17), then acceptance, then the Home epic builds `createScreenRouter` and the HistoryPort in `app`. `architecture.md` follow-ups: home row (Browser APIs, Exposes), Required ADR list, TR-home-002 row, Data Flow 5 (`router.start()`), and an Exposes entry for `requestLeave` on lesson-runner, ai-opponent and post-game.

## Validation Criteria
- **Spike**: run 1 recorded (restore-first rejected); run 2 recorded (`?mode=alt4`, Chrome desktop S2 PASS); no further runs (Ordering Note).
- **Unit** (`tests/unit/home/screen-router.test.ts`, fake HistoryPort in both delivery modes, fake clock, deferred guards): open from Home pushes once; open elsewhere returns false; `replace` follows the edge table exactly and makes no history call; leave sets Home, sets `expectedPops`, then `back()` once; the `popstate` handler never calls `push()`, in every row of the Decision 3 table; Back then a declined confirm keeps the screen and re-adds the entry once; Back then `'left'` calls no `back()`; a second Back while pending does nothing (no push, no second `requestLeave`); Back after a button `leave()` joins it (one `requestLeave`); button `leave()` then `'left'` calls `back()` once; a lost `back()` then `open` keeps depth at base + 1; Forward at Home calls `back()` and opens nothing; Forward inside the settle window is not mistaken for our landing; a late pop after `POP_SETTLE_MS` is a real Back; a throwing guard stays and logs; a changed screen drops the answer; a never-resolving guard keeps `open` false (documented); boot with a marker clears it; `show` outside `loading` returns false; `blocked` ignores every open.
- **Unit** (`tests/unit/architecture/history-boundary.test.ts`): `window.history`, a bare `history.` (regex `(?<![.\w$])history\.`; amended 2026-12-18, review 17d Conflict 1), `pushState`, `replaceState`, `popstate`, `location.href =`, `location.hash`, `location.assign`, `location.replace`, `location.reload` appear only in `src/app/history-port.ts`; a read of `location.protocol` is not flagged (amended 2026-12-17, ADR-0010 fallback); `href="#` appears nowhere in `src/`.
- **Integration, `served` project**: AC 19 (game: Back shows the confirm, decline keeps the game, confirm returns Home; lesson: Back returns Home, session `abandoned`); Back at Home changes `page.url()`; Forward after Back keeps Home; `location.href` unchanged after opening a screen.
- **Integration, `served-subpath` project**: open a lesson and Back; `document.baseURI` unchanged; the engine still loads afterwards.
- **Manual, club tablets** (Safari on iPadOS, Chrome): Back, swipe-back and Forward after a tap-opened screen, after a reload on a screen, and with the confirm open.

## Related
- ADR-0001 §5 (Home is the only router; this ADR is the mechanism; ADR-0001 text unchanged)
- ADR-0002 (base `./`, sub-path hosting, `document.baseURI` rule, `served` and `served-subpath` projects)
- ADR-0009 and ADR-0010 (Home mounts `board.element` and the mute control; unaffected)
- `design/gdd/home-navigation.md` rules 10-12, States, Edge Cases, AC 18-21, Open Question 1
- `docs/architecture/architecture-review-2026-12-17.md` (TR-home-002)
