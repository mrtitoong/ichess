# Story 005: Crash and restart

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

A worker crash after loading should cost at most the running request: the engine restarts through the transport factory while `engine_restart_max` allows, keeps the queued requests, and gives up into `failed` only when restarts run out or the restart itself fails.

**GDD**: `design/gdd/stockfish-integration.md`
**Requirement**: `TR-stockfish-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status
**ADR Decision Summary**: A crash in `searching`/`stopping` fails the running request with `engine-unavailable`, terminates the transport and, if restarts remain (per page load), creates a new one (`restarting`), keeping queued requests. `restarting → ready` on `readyok`; `restarting → failed` on load error, crash or `engine_load_timeout_ms`. A crash while `ready` restarts if allowed and fails no request. With no restarts left: `failed`, all queued requests fail.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: Whether a real browser Worker crash surfaces as an `error` event is still open (ADR-0003 Engine Compatibility); story 010 checks it in the browser.

**Control Manifest Rules (this layer)**:
- Required: restart on a crash while searching, stopping or ready only while `engine_restart_max` allows (per page load)
- Required: resolve every request exactly once

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md`, scoped to this story:*

- [ ] AC 3: **GIVEN** đang `searching` và còn 2 yêu cầu chờ, **WHEN** worker crash lần 1, **THEN** yêu cầu đang chạy thất bại với `engine-unavailable`; sau khi khởi động lại xong, 2 yêu cầu chờ vẫn chạy và trả kết quả.
- [ ] AC 4: **GIVEN** đã khởi động lại 1 lần, **WHEN** worker crash lần 2, **THEN** trạng thái ở lại `failed` và mọi yêu cầu đang chờ thất bại với `engine-unavailable`.
- [ ] AC 27: **GIVEN** worker crash lần 1 khi đang `searching` và còn 1 yêu cầu chờ, **THEN** trạng thái đi qua `restarting` (không qua `failed`), yêu cầu chờ không bị hủy, và sau `ready` nó trả kết quả. **GIVEN** worker giả không bao giờ trả `readyok` khi `restarting` quá 10 000 ms, **THEN** trạng thái là `failed` và yêu cầu chờ thất bại với `engine-unavailable`.

---

## Implementation Notes

*Derived from ADR-0003 §7:*

- AC 4 assumes `engine_restart_max` = 1 (the GDD default); tests set it through `makeTuning()`, never hard-code it in the module.
- Also cover the owner decision of 2026-12-10: a crash while `ready` restarts (counting toward the max) and fails no request.

---

## Out of Scope

- Story 001: load-time failure (no restart from `loading`)
- Story 010: crash and restart in a real browser

---

## Files

- `src/foundation/engine/engine-core.ts`
- `tests/unit/engine/crash-restart.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-005 Crash and restart** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/engine/crash-restart.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-001-engine-core-load.md`
- Unlocks: `production/epics/stockfish-integration/story-010-browser-packaging-e2e.md`
