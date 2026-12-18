# ADR-0009: Board input handling, rendering structure and animation

## Status

Accepted (2026-12-18, project owner, after spike `prototypes/board-pointer-spike/`: items 1-2 on Chrome 159, item 3 on the club tablet with gaps accepted by the owner)

## Date

2026-12-16

## Last Verified

2026-12-16 (nothing measured; engine facts read from `docs/engine-reference/web/` and the ADRs and GDDs named below; every NOT SOURCEABLE item is listed under Verification Required); 2026-12-18 (spike `prototypes/board-pointer-spike/`: Verification before Accepted items 1 and 2 on Chrome 159; item 3 on the club tablet, Android 10 / Chrome 160, evidence `production/qa/evidence/2026-12-18-adr-0009-tablet-run.md`)

## Decision Makers

Project owner (user) with Claude. Owner decisions 2026-12-16: slide animation driven by `requestAnimationFrame` with an injected clock (not WAAPI, not CSS transitions); `prefers-reduced-motion` makes motion take zero time; the board is a pure model plus a thin SVG view, not one jsdom-tested component.

## Summary

The board GDD leaves open how pointer input is read, how the SVG tree is organised and what drives the slide animation (GDD Open Questions 3 and 7; Required ADR #8). This ADR splits `core/board` into a DOM-free model (state machine, F1/F2/F3, command queue, scene) and a thin SVG view, reads mouse, touch and pen through Pointer Events with pointer capture, animates slides by time-based interpolation inside a `requestAnimationFrame` loop driven by an injected clock, and treats `prefers-reduced-motion` as a zero-duration slide.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1) |
| **Domain** | UI / Input / Animation |
| **Layer** | Core |
| **Knowledge Risk** | MEDIUM. The browser APIs used are long-established, but the engine reference sources only part of them (see below); toolchain pages are rated MEDIUM to HIGH in `VERSION.md`. |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`; `current-best-practices.md` (Touch, mouse and pen; Time and the hidden tab; Sharp canvas on every screen for `ResizeObserver`); `breaking-changes.md` (TypeScript 7 defaults and `types: []`; Vitest 5 `projects`); `deprecated-apis.md` (no row concerns this domain). `modules/` has no web domain page and none exists for this domain. |
| **Post-Cutoff APIs Used** | None from the browser. Toolchain: TypeScript 7 with `lib: DOM` for main-thread code; Vitest 5 `test.projects` (the existing `unit` project in `environment: 'node'`). |
| **Verification Required** | See "Verification before Accepted" in Validation Criteria. NOT SOURCEABLE in the engine reference: (1) `lostpointercapture` and `pointercancel` behaviour and ordering after `setPointerCapture` on the target tablets; (2) `button` filtering for mouse pointers; (3) `prefers-reduced-motion` and `matchMedia`; (4) `scroll` and `getBoundingClientRect` behaviour during a drag; (5) `ResizeObserver` used to cancel a gesture (the reference sources it only for canvas pixel sizing); (6) iPad Safari touch behaviour (`user-select`, `-webkit-touch-callout`, long-press `contextmenu`) beyond what the reference states; (7) touch-drag emulation in Playwright (the reference does not cover it, so touch checks are done on the device). jsdom and happy-dom are irrelevant by design: the model and the shell run with a fake view in Vitest's `node` environment; only the real view needs a browser. |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (Core layer, `createX(deps)`, typed synchronous bus, `EventMap`), ADR-0004 (`Rules` API: `legalMoves`, `apply`, `status`, `pieceAt`, `copy`, `toSan`), ADR-0008 (`BoardTuning` section and the F2/F3 build constraints). All Accepted 2026-12-18. |
| **Enables** | Stories for the board, and the board-facing stories of lesson-runner, ai-opponent and consequence-replay; `/ux-design` for the board component. |
| **Blocks** | The board epic and its stories (cannot start until this ADR is Accepted). |
| **Ordering Note** | Accept after ADR-0001, ADR-0004 and ADR-0008. Adds `element`, `dispose` and a `BoardDeps` type to the board interface in `architecture.md` (Migration Plan). |

## Context

### Problem Statement

`interactive-board.md` fixes what the board does (modes, states, F1 to F3, the command queue, 47 acceptance criteria) but not how it is built: which browser events carry a drag, what moves the pieces during a slide, how the code is split so that most criteria are unit tests, and how reduced motion is honoured. Core Rule 5, Edge Cases and Visual/Audio all mark these NOT SOURCEABLE and defer them to this ADR. Board stories cannot be written until they are decided.

### Constraints

- Rendering is SVG + DOM (decided 2026-12-10, `architecture.md`; TR-board-001).
- `core/board` may import only `foundation` modules (ADR-0001); it must never import the engine, and its public types carry no `cp`, `mate`, `score` or `loss` field (GDD AC 15).
- The event bus is synchronous and nested emits run depth-first (ADR-0001 §4). A listener of `move-played` may call a board command while the board is still inside its own method.
- All F2/F3 values come from `deps.tuning` (ADR-0008, `tuning_value_in_code`); no literals.
- Tests use fake timers and a fake clock (GDD AC 25, 41, 44, 45); there is no jsdom or happy-dom environment in the project today.
- Club tablets are the target device; their OS and browser are not recorded anywhere.
- The shared board is one instance for the whole app (GDD Core Rule 1); screens other than home never touch the screen tree (ADR-0001 §5).

### Requirements

- One input path for mouse, touch and pen with the same result (Core Rule 5); no page scroll while a piece is dragged (AC 30).
- The dragged piece's centre equals the pointer at every drawn frame (AC 36); lift feedback within 100 ms (AC 37).
- A second pointer is ignored while one drags (AC 21); a cancelled pointer is a drop on "no square" (AC 22).
- Slides last F2 time, are cut cleanly by `showFrame`, `setGame` and a new session, are queued FIFO for `applyExternalMove` (Core Rule 10; AC 25, 44, 45); `move-landed` fires on arrival and never for `instant` or a cut slide.
- Reduced motion must be honourable without changing event order (GDD Open Question 3).
- The model must be testable without a DOM.

## Decision

### 1. Structure: pure model, thin view, one shell

```
src/core/board/
  index.ts          createBoard(deps): Board        shell: wires model and an injected view, owns the frame loop and the event outbox
                    createSvgBoardView(): BoardView  the real view, built by app (tests inject a fake BoardView)
  model/            pure TypeScript: no document, window, SVG*, timers, performance, requestAnimationFrame
    geometry.ts       F1 pointToSquare / squareToXY, F2 moveDuration, F3 dragThreshold, easing
    state.ts          GDD state machine, gesture, selection, promotion picker, command queue, animations
    scene.ts          Scene (what to draw) derived from state and `now`
    annotations.ts    role validation, priority, de-duplication, log items
  view/             the only code that touches the DOM
    svg.ts            builds the SVG tree once; render(scene) updates it
    pointer.ts        Pointer Events -> PointerSample
```

The model is a state machine driven by three kinds of input and returning data:

```ts
interface PointerSample { id: number; type: 'down'|'move'|'up'|'cancel'; x: number; y: number;  // CSS px relative to the board's top-left
                          pointerType: 'mouse'|'touch'|'pen' }
interface Layout { boardPx: number }                                                            // F1; <= 0 disables the board
interface ModelOutput { scene: Scene; events: BoardEvent[]; logs: LogItem[]; needsFrame: boolean }
// every model call takes `now` as its first argument:
// commands (open, setGame, applyExternalMove, showFrame, setSelection, setMovableSide), setLayout(now, layout),
// pointer(now, sample) and advance(now) each return a ModelOutput
```

`BoardEvent` is the union of `move-played`, `move-landed` and `square-tapped` with the payloads already in the `EventMap`. The model calls `Rules` synchronously (an injected dependency, a fake in tests) and never reads a clock: every call receives `now`, so slide starts, the return animation (AC 41) and queued moves all have a time.

`Scene` is in orientation-independent board coordinates (file 0..7, rank 0..7, fractional while sliding) and lists: pieces with stable keys, marks (last move, check, legal-move dots and capture rings, selection), role fills, arrows, the dragged piece and its position, the promotion picker, and the layer order. The view maps it to the screen with the same `squareToXY` that input uses, so rendering and hit-testing cannot disagree (AC 13, 16).

### 2. Input: Pointer Events on one element, hit-testing by F1

- Listeners sit on the board's root `<svg>`: `pointerdown`, `pointermove`, `pointerup`, `pointercancel`, `lostpointercapture`. Every child has `pointer-events: none`, so all hit-testing is F1 and overlays (arrows, fills, the picker) can never steal events.
- The root has CSS `touch-action: none` (sourced) so the browser does not pan or zoom during a drag; the rest of the page scrolls normally. It also has `user-select: none` and `-webkit-touch-callout: none`, and the view suppresses `contextmenu` on the root, so a long press (touch or pen) never opens a menu or selects text (iPad Safari; NOT SOURCEABLE, checked on the device).
- On `pointerdown` the view ignores the event if a gesture is already active (extra pointer; AC 21) or if a mouse pointer's `button` is not the primary one; otherwise it calls `setPointerCapture(pointerId)` (sourced) inside `try/catch` (it throws when the pointer is no longer active; then no gesture starts) and starts the gesture. Only samples with the active pointer's id reach the model.
- **One gesture ends exactly once.** `pointerup` sends `up`; `pointercancel` sends `cancel`, a drop on "no square" (Edge Cases, AC 22); either clears the active gesture. Releasing capture then fires `lostpointercapture`, which is ignored when no gesture is active and sends `cancel` only when capture is lost while the gesture is still active.
- With capture, a mouse that leaves the board or the window keeps reporting to the board; releasing outside the board maps to "no square" by F1, which is the GDD's "con trỏ rời cửa sổ" case.
- The view reads `getBoundingClientRect()` once at `pointerdown`, caches it for the gesture and re-reads it on the next sample after a `scroll` (listened on `window` in the capture phase, since `scroll` does not bubble) or `resize`. The root has no border or padding; with the default `preserveAspectRatio` (`xMidYMid meet`) the board side is `boardPx = min(width, height)` and its origin is offset by `((width − boardPx) / 2, (height − boardPx) / 2)` inside the rect, and the view subtracts that offset before building the sample. A `ResizeObserver` on the root (NOT SOURCEABLE for this use) cancels an active gesture and updates the layout (Edge Cases); one stale sample may arrive before it fires, which F1 tolerates. Moving `board.element` between screens has the same effect.
- A pointer sample updates the dragged piece's transform in the same event handler (not in a frame callback), so the next paint shows the piece under the pointer (AC 36). The view must not rebuild the tree per sample: the scene's key list makes the update a transform change on one element.
- `select` mode: a gesture that ends under the F3 threshold emits `square-tapped(square)` for the square at the release point (none when outside the board); a drag and a cancelled gesture emit nothing and move nothing (AC 47; the last two are this ADR's reading and go into the GDD, Migration Plan). Lift offset for touch (GDD Open Question 4) is not decided here; the scene carries a drag offset fixed at 0 so adding one later is a tuning key plus ADR-0008 range, not a restructure.

### 3. Animation: time-based interpolation in a rAF loop with an injected clock

- `deps.clock.now()` and `deps.frame.request/cancel` (a thin `requestAnimationFrame` wrapper in `app`) are injected. The shell requests a frame only while the last `ModelOutput.needsFrame` is true; there is no idle loop.
- Every animation stores `start` and `duration`; progress is `clamp((now - start) / duration, 0, 1)`. The shell reads `clock.now()` inside each frame callback (not the callback's timestamp, which is the frame start and can be earlier than a `now` taken in an input handler). There is no per-frame delta, so the hidden-tab behaviour (callbacks pause, first frame has a huge delta; sourced) cannot overshoot: the first tick after a pause simply completes the slide.
- A queued `applyExternalMove` starts at `previous.start + previous.duration`, not at the tick that noticed the end, so AC 44's "starts at 230 ms" holds under frame jitter. After a long pause several queued moves may complete in one tick; their events still come out in queue order.
- Easing is a pure function in `geometry.ts` (ease-out, monotonic, no overshoot, 0 at 0 and 1 at 1), matching Game Feel "nhẹ, không nảy". It is a curve, not a tuning value.
- Castling and any multi-piece slide share one animation whose duration is the longer piece's F2 time (F2). `return_anim_ms` (wrong drop) is a separate ghost animation that never changes the state machine and is cut when the player presses that piece again (Core Rule 7; AC 41).
- **Events are returned, not emitted, by the model, and delivered through a non-reentrant outbox.** The shell commits the new state, renders the scene, appends `ModelOutput.events` to an outbox and drains it. If a listener calls a board command during the drain (the bus runs nested emits depth-first, ADR-0001 §4), that command's events are appended to the outbox and delivered after the events already in it, never inside the current emit. So a zero-duration slide whose `move-played` listener calls `applyExternalMove` still delivers `move-played₁, move-landed₁, move-played₂, move-landed₂` in that order, and every listener sees a consistent board.
- `move-played` is returned at slide start and `move-landed` at arrival; neither is returned for `instant`, and a cut slide returns no `move-landed` (Core Rule 10).

### 4. Reduced motion: zero duration, same events

`deps.reducedMotion(): boolean` is read when each animation is created. When true, every duration (play slide, view slide, return) is 0. This is the "0 ms is allowed" case of F2 (GDD F2, Biên), **not** `motion: 'instant'`: a zero-length slide still returns `move-played` then `move-landed` in the same call, so a bot's move keeps its sound and the listener contract is unchanged; `instant` keeps meaning "set the position, no landing". `app` builds the getter from the browser's `prefers-reduced-motion` media query (NOT SOURCEABLE; verified in the first board story). The board never queries `matchMedia` itself.

### 5. Rendering: one SVG, unit squares, fixed layers

- One `<svg>` created by the view with `viewBox="0 0 8 8"` (one unit is one square) and CSS `aspect-ratio: 1 / 1`. The host (home) sets its size; the board exposes `element` and never positions itself. Coordinates a to h and 1 to 8 are drawn in the edge squares with `textContent` (no `t()`; they are chess notation).
- Layers, bottom to top, each one `<g>`: squares; last-move marks; role fills (replace the last-move mark on the same square); legal-move dots and check marks; selection marks; pieces; arrows; overlay (dragged piece and promotion picker). This is Core Rule 11's order plus the overlay.
- Pieces are `<use>` references to symbols in a bundled piece-set module; its format and licence belong to the art bible (GDD Open Question 6). The model never sees artwork.
- The promotion picker is four piece elements on the four squares inward from the promotion square, so it stays inside the board (Edge Cases) and is hit-tested by F1 like everything else.
- Text, `innerHTML`: none. All marks are created with `createElementNS` and attributes (`untranslated_or_html_text`).
- Accessibility (keyboard play, screen reader names) is **not decided here** (GDD Open Question 2). One element per piece and per mark, with a `data-square` attribute, keeps roles and labels addable later. TR-board-002's keyboard part stays a GAP.

### Key Interfaces

```ts
// src/core/board/index.ts  (additions to the interface in architecture.md)
interface FrameScheduler { request(cb: () => void): number; cancel(id: number): void }   // shell reads clock.now() inside cb
interface BoardView {                        // real: createSvgBoardView(); tests: a fake recording scenes
  readonly element: SVGSVGElement;           // a fake may return a stub; only types need lib DOM
  render(scene: Scene): void;
  onSample(fn: (s: PointerSample) => void): void;
  onLayout(fn: (l: Layout) => void): void;   // also used to cancel a gesture on resize or re-mount
  dispose(): void;
}
interface BoardDeps {
  view: BoardView;                           // built by app

  rules: Rules;                              // ADR-0004; a fake in tests
  bus: EventBus;                             // ADR-0001
  tuning: BoardTuning;                       // ADR-0008, section 'board'
  clock: { now(): number };                  // performance.now() in app
  frame: FrameScheduler;                     // requestAnimationFrame in app
  reducedMotion: () => boolean;              // prefers-reduced-motion in app
  log: (msg: string, detail?: unknown) => void;
}
interface Board {
  readonly element: SVGSVGElement;           // = deps.view.element; mounted by home; no other module touches its children
  open(session: BoardSession): void;
  setGame(game: Game, motion: Motion): void;
  applyExternalMove(uci: string): void;
  showFrame(f: { fen: string; annotations: Annotation[]; lastMove?: string; checkSquare?: Square; motion: Motion }): void;
  setSelection(squares: Square[]): void;
  setMovableSide(s: BoardSession['movableSide']): void;
  dispose(): void;                           // removes listeners, cancels the frame request
}
function createBoard(deps: BoardDeps): Board;
```

`Board`, `BoardSession`, `Motion` and the event payloads keep the shapes in `architecture.md`. The GDD writes `showFrame` with positional arguments; the object form above is the one `architecture.md` already fixes.

### Implementation Guidelines

- Code under `src/core/board/model/` must never reference `document`, `window`, `navigator`, `SVG*`, `Element`, `performance`, `requestAnimationFrame` or `setTimeout`. A test scans the folder and fails on these tokens.
- The model must take every time value from its arguments; it must never keep a real clock.
- The model must return events and the shell must deliver them through a non-reentrant outbox only after the state is committed and rendered; the model must never call the bus, and the shell must never emit while it is already draining.
- `createBoard` must not create DOM nodes; the view is injected, so the shell runs in Vitest's `node` environment with a fake view.
- A gesture must end exactly once (`up` or `cancel`); a `lostpointercapture` after `up` or `cancel` must be ignored.
- The view must set `pointer-events: none` on every child of the root and must never attach a handler to a child.
- The view must never call `getBoundingClientRect()` per frame; once per gesture, plus after `scroll` or `resize`.
- Only the view may use `createElementNS` or touch the SVG; no module other than `board` may write into `board.element`.
- Every F2/F3 number comes from `deps.tuning`; the easing curve is the only constant of this kind in `geometry.ts`.
- A bad or unknown UCI, annotation role or tile name returns a `LogItem` (and is dropped); the board never throws and never shows an error to the player (Core Rule 7).

## Alternatives Considered

### Alternative 1: Web Animations API (`element.animate`)
- **Description**: one `Animation` per moving piece; `finished` promise drives `move-landed`; `cancel()` or `finish()` for cuts.
- **Pros**: less code; possibly off the main thread (not sourced).
- **Cons**: NOT SOURCEABLE in the engine reference; jsdom/happy-dom support unknown, so tests would need a mock or a real browser; promise resolution timing makes `move-landed` and the queue harder to order against synchronous bus emits; cut semantics (`cancel` vs `finish`) need separate bookkeeping.
- **Rejection Reason**: owner chose the injected-clock loop; it is deterministic under fake timers and needs nothing unsourced.

### Alternative 2: CSS transitions with `transitionend`
- **Pros**: least code.
- **Cons**: `transitionend` is not reliable for interrupted or hidden transitions (not sourced); timing cannot be driven by fake timers; `move-landed` could be lost.
- **Rejection Reason**: weakest fit for the "landed exactly once, never for a cut slide" rule.

### Alternative 3: One module, tested in jsdom/happy-dom
- **Pros**: simpler reading; one place.
- **Cons**: needs a DOM emulation environment not yet in the project (pointer events and layout support unmeasured); mixes geometry with I/O; most acceptance criteria are logic, so they would run slower and less deterministically.
- **Rejection Reason**: owner chose pure model plus thin view.

### Alternative 4: Separate mouse and touch handlers, or HTML5 drag-and-drop
- **Cons**: two code paths for one result (the engine reference says to use Pointer Events; sourced); HTML5 drag-and-drop gives no control over the drag image position and the F3 rules.
- **Rejection Reason**: Pointer Events cover mouse, touch and pen with one model.

### Alternative 5: Canvas 2D
- **Rejection Reason**: already decided against on 2026-12-10 (`architecture.md` rendering row: focus, aria, shapes for colour-blind users, crisp scaling). Not reopened here.

## Consequences

### Positive
- About 40 of the 47 board acceptance criteria become plain Vitest unit tests with a fake clock; no DOM needed.
- One input path; hit-testing and rendering share one coordinate function.
- Reduced motion is one rule in one place and keeps sound.
- No new dependency.

### Negative
- A small frame loop to maintain; no compositor offload (at most two pieces move at once).
- The view is only testable in a real browser (Playwright, and the club tablet for [Device] criteria).
- Rendering needs a `Scene` layer between model and SVG.
- Board events go through `ModelOutput`, which is more plumbing than emitting directly.

## Risks

- **Pointer capture behaviour on the club tablets is unverified** (`lostpointercapture`, `pointercancel` after OS gestures). Mitigation: Playwright spike on Chromium and WebKit before Accepted; AC 30 and AC 35 on the device.
- **Throttled `requestAnimationFrame` on low-power tablets.** Mitigation: time-based progress means slides may drop frames but land on time; AC 37 measures lift feedback on the device.
- **A zero-duration slide returns `move-played` and `move-landed` in one call.** A listener may assume the landing comes later. Mitigation: documented in the interface; a unit test with `reducedMotion = true` for ai-opponent's listener.
- **Reentrancy from a bus listener** (command called inside `move-played`, delivered depth-first by the bus). Mitigation: non-reentrant outbox; unit test (fake view, `node` environment) that calls `applyExternalMove` from a `move-played` listener with `reducedMotion = true` and checks the four-event order.
- **Cached bounding rect goes stale** (scroll during a mouse drag). Mitigation: re-read after `scroll` (window, capture phase) or `resize`; verify in Playwright.
- **The real view has no unit tests** (only Playwright and the device). Mitigation: keep it thin; it translates events and applies a scene, with no rules of its own.
- **Piece set and its licence are undecided** (GDD Open Question 6); the view depends on it only through one module.

## Open Questions

| # | Question | Who resolves | When |
|---|---|---|---|
| 1 | Keyboard control and screen-reader names (GDD Open Question 2; TR-board-002 keyboard part) | `design/accessibility-requirements.md`, `/ux-design` | Before Pre-Production |
| 2 | Lift the piece above the finger on touch (GDD Open Question 4) | MVP playtest on tablets; needs a tuning key and an ADR-0008 range | MVP playtest |
| 3 | Piece-set format and licence (GDD Open Question 6) | `/art-bible` | Before Production |
| 4 | Minimum board size and touch-target size (GDD Open Question 1) | Owner, on club tablets | Before MVP lock |

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| interactive-board.md | Core Rule 5 / Edge Cases: mouse, touch, pen; extra pointer ignored; cancelled pointer; no page scroll while dragging (AC 21, 22, 30) | §2 Pointer Events, capture, `touch-action: none`, cancel samples |
| interactive-board.md | F1, F3 and hit-testing (AC 16, 17, 20) | §1 `geometry.ts`; §2 hit-testing by F1; §5 shared `squareToXY` |
| interactive-board.md | F2 times, ≤ `ply_delay_ms`, castling, return animation (AC 18, 19, 41) | §3 time-based animations; durations from `deps.tuning` (ADR-0008 enforces the limits) |
| interactive-board.md | Core Rule 10 and States: FIFO external moves, jump on `showFrame`/`setGame`, `move-landed` never for `instant` or a cut (AC 25, 44, 45) | §1 model command queue; §3 events returned and emitted after commit |
| interactive-board.md | Drag centre equals pointer; lift ≤ 100 ms (AC 36, 37) | §2 same-handler transform update; Validation (device) |
| interactive-board.md | Core Rule 2 `select` mode and `square-tapped` (AC 47) | §2 tap rule; §1 modes in the model |
| interactive-board.md | Core Rule 11/12 layers, annotation roles, shapes for colour-blind users (AC 27, 28, 33, 34) | §5 layer order; `annotations.ts` validation |
| interactive-board.md | Open Question 3 `prefers-reduced-motion`; Open Question 7 SVG vs Canvas and input | §4; §5; §2 |
| interactive-board.md | AC 15: no engine import, no evaluation fields | Constraints; Validation Criteria guard test |
| chess-rules.md | Synchronous queries; wrong drop is silent | §1 `Rules` is injected and synchronous; returns `LogItem`, never an error to the player |
| consequence-replay.md | One-frame motion ≤ `ply_delay_ms`, `showFrame` with `motion` | §3; §4 |
| feedback-audio.md | `move-landed` with flags and `motion` | §3 events; §4 zero-duration slide keeps the landing |

## Performance Implications

- **CPU**: at most two moving pieces per frame, transform-only updates; no layout reads per frame; one `getBoundingClientRect()` per gesture. The frame loop runs only while animating.
- **Memory**: about 32 piece elements plus marks; no per-frame allocation beyond the `Scene` (reused keys).
- **Load Time**: no dependency added; the piece-set asset size is undecided (art bible).
- **Network**: none.

## Migration Plan

- New code under `src/core/board/`; the pixel-art sample code in `src/` is replaced in the first story (`architecture.md` Open Question 10, separate owner approval).
- Edit `architecture.md`: board section gains `element`, `dispose`, `BoardDeps`; the "Slide animation technology is NEEDS VERIFICATION" line points to this ADR.
- Edit `design/gdd/interactive-board.md`: Open Questions 3 and 7 marked answered; the NOT SOURCEABLE input lines in Core Rule 5 and Edge Cases get a pointer to this ADR; Core Rule 2 records the `select` rules (tap on release under the F3 threshold; a drag or a cancelled gesture emits nothing); F2 notes that reduced motion is the 0 ms case, not `instant`.
- `architecture.md` board section also gains `BoardView` and `createSvgBoardView`; `app` builds the view, the clock, the frame scheduler and the reduced-motion getter.
- `tr-registry.yaml` and `requirements-traceability.md`: TR-board-002 and TR-board-003 map to this ADR (keyboard part stays a GAP).
- ADR-0002's end-to-end test script gains the board Playwright folder (separate amendment).

## Validation Criteria

**Verification before Accepted** (the NOT SOURCEABLE items, each with evidence):
1. **Mouse, in Playwright** (Chromium, and WebKit where available; mouse input only, which `page.mouse` drives): with capture, move and up events still reach the board after the pointer leaves it and the window; a drop outside the board is "no square"; a right-button press starts no gesture; after a page `scroll` during a drag the next sample maps to the right square; a normal drop produces exactly one gesture end (no trailing cancel). **PASSED 2026-12-18** on Chrome 159 (`prototypes/board-pointer-spike/`, all five cases; negative controls without capture and without the rect re-read fail as expected). WebKit not run (not installed).
2. **Reduced motion**: the `app` getter returns true when the browser reports `prefers-reduced-motion: reduce` (Playwright media emulation, if available in 1.64; otherwise the OS setting on the device), and the board then lands moves in 0 ms with `move-landed` emitted. **PASSED 2026-12-18** (Playwright `reducedMotion: 'reduce'` supported in 1.64.1: `matchMedia` true, 0 ms, `move-played` + `move-landed`; `no-preference` control 250 ms).
3. **Touch and pen, on a club tablet** (manual checklist with retained notes in `production/qa/evidence/`; Playwright touch-drag emulation is not sourced, so it is not relied on): AC 30 (page does not scroll), AC 35 (19 of 20 drops), AC 37 (lift ≤ 100 ms in 19 of 20 presses); a second finger during a drag is ignored (AC 21); an OS gesture or incoming notification mid-drag returns the piece (AC 22); a long press shows no callout, menu or text selection. The tablet's OS and browser are recorded with the result. Without this device evidence the ADR stays Proposed. **RUN 2026-12-18, accepted by the owner with gaps** (Android 10, Chrome 160; tablet model not recorded; evidence `production/qa/evidence/2026-12-18-adr-0009-tablet-run.md`): AC 37 PASS (23/23 lifts, 11-34 ms); AC 30 PASS (0 scrolls in 22 drags); AC 21 PASS (13 extra pointers ignored); AC 22 PASS on one OS gesture; long press PASS (no menu, no selection). AC 35: 16 of 16 aimed drops on target (the 6 other drops were unaimed, per the owner), so fewer than the 20 the criterion names. Not run: pen (T7), the device reduced-motion setting (T8; item 2 covers it by emulation), iPad Safari. AC 35 and AC 37 stay `[Device]` criteria in the board stories.

**Guards** (watch each fail once, then restore):
- `tests/unit/board/model-purity.test.ts`: fails when a banned token appears in `model/`.
- `tests/unit/board/no-engine-fields.test.ts`: fails on `cp`, `mate`, `score` or `loss` as a field name in the board's public types or its `EventMap` payloads (AC 15).
- The layers test (ADR-0001) already fails on any import from `engine`.

**Unit tests** (model and shell with a fake view, fake clock, fake frame scheduler, fake or real `Rules`; Vitest `node` environment): GDD AC 1 to 14, 16 to 18, 20 to 29, 31, 36, 38 to 47; plus the outbox-order test and the `reducedMotion = true` test above.

## Related

- Depends on ADR-0001, ADR-0004, ADR-0008 (all Accepted 2026-12-18). Consumed by the board stories and by lesson-runner, ai-opponent and consequence-replay board calls.
- Design: `design/gdd/interactive-board.md`, `chess-rules.md`, `consequence-replay.md`, `feedback-audio.md`.
- Architecture: `docs/architecture/architecture.md` (board section, Required ADR #8), `docs/engine-reference/web/current-best-practices.md`.
