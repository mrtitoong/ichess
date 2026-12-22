# Story 010: Browser packaging, WorkerTransport and E2E

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: L
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Ships the engine in the real app: the pinned engine files are copied into `public/` by a version-checked script that runs before `vite build`, `app` computes the worker URL and injects it, and `WorkerTransport` runs the engine in a classic Web Worker. Playwright proves it on a served build, from a sub-path, and when the wasm is missing.

**GDD**: `design/gdd/stockfish-integration.md`
**Requirement**: `TR-stockfish-001`, `TR-stockfish-002`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0002: Build, packaging and release; ADR-0003: Stockfish engine: packaging, worker protocol and licence status
**ADR Decision Summary**: `stockfish-19-lite-single.{js,wasm}` are copied byte-for-byte from `node_modules/stockfish/bin/` into `public/` by a `tools/` script that checks the version against `package.json`, run before `vite build`. The worker is a classic worker: `new Worker(new URL(import.meta.env.BASE_URL + 'stockfish-19-lite-single.js', document.baseURI))`; only `app` computes the URL. `build:single` stays engine-less.
**ADR Version**: ADR-0002 2026-12-10; ADR-0003 2026-12-10

**Engine**: Web (Vite 8.3.4, Playwright 1.64.1; stockfish 19.0.1 lite-single) | **Risk**: HIGH
**Engine Notes**: Worker + wasm under Vite 8 is outside the engine reference; the browser spike (`prototypes/stockfish-spike/`) worked with `public/` + classic worker by URL. Whether a crash surfaces as a Worker `error` event is still open: this story is its first check.

**Control Manifest Rules (this layer)**:
- Required: copy the engine files byte-for-byte with a version-checked `tools/` script, before `vite build`; classic worker by URL computed only in `app`
- Required: name every engine spec `*.served.spec.ts` (or `*.subpath.spec.ts`)
- Forbidden: letting Vite bundle the worker (`?worker`, `new URL(..., import.meta.url)`); renaming, importing, minifying the engine files; COOP/COEP; running an engine check against `dist-single/`
- **Release gate:** no release outside club-internal use until the owner records the GPL-3.0 licence decision (ADR-0003 §8)

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md` and ADR-0002/ADR-0003 Validation Criteria, scoped to this story:*

- [ ] AC 1: **GIVEN** app được phục vụ **không có** header COOP/COEP, **WHEN** mở trang, **THEN** engine chuyển sang `ready` trong vòng 10 000 ms mà không có yêu cầu nào được gửi; the same holds from the sub-path host, and one `analyse` answers in both.
- [ ] ADR-0002 break check: delete `dist/stockfish-19-lite-single.wasm` after the build; the served engine spec fails; restored, it passes.
- [ ] ADR-0003 Validation 4: in the served build, a forced worker crash leads to `restarting` then `ready`; a second crash leads to `failed`.
- [ ] `build` runs the copy script before `vite build` (inserted at the position ADR-0006 §6 gives), the script fails on a version mismatch with `package.json`, and `dist-single/` still holds only `index.html`.

---

## Implementation Notes

*Derived from ADR-0002 Decision 2-10 and ADR-0003 §3:*

- `WorkerTransport`: `postMessage(line)`; `onmessage` → lines; Worker `error` / `messageerror` → crash.
- The `engine` wrapper receives the URL by injection; it never reads `document` or `import.meta.env`.
- How to force a crash in the browser for Validation 4 is not sourced; choose a method (for example a test-only transport hook or terminating the worker), record it in the completion notes, and if no crash surfaces as an event, report it rather than weakening the check.
- Build chain: this story inserts the engine copy step (owner decision 2026-12-21: build chain added step by step).
- Hosting notes for the release checklist: `.wasm` served as `application/wasm`; page URL must end in `/` or `.../index.html`.

---

## Out of Scope

- Story 011: tablet measurements
- Release checklist: `.wasm` MIME on the real host, Firefox and Safari (iPadOS) checks (ADR-0002 Validation)

---

## Files

- `tools/copy-stockfish.mjs`
- `package.json`
- `src/foundation/engine/worker-transport.ts`
- `src/app/main.ts`
- `tests/integration/engine.served.spec.ts`
- `tests/integration/engine.subpath.spec.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-010 Browser packaging, WorkerTransport and E2E** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- `tests/integration/engine.served.spec.ts` and `engine.subpath.spec.ts` passing under `npm run test:e2e`; the break check recorded in the completion notes

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-005-crash-restart.md`, `production/epics/foundation-infrastructure/story-004-playwright-projects.md`
- Unlocks: `production/epics/stockfish-integration/story-011-tablet-performance.md`
