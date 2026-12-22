# Story 004: Shared FIFO queue and owner supersede

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Several systems share one engine. One FIFO queue serves them all, one search at a time; a newer request from the same owner replaces the older one, and an owner can cancel its own queued request.

**GDD**: `design/gdd/stockfish-integration.md`
**Requirement**: `TR-stockfish-003`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status
**ADR Decision Summary**: One FIFO shared by all owners. A new request from an owner removes that owner's queued request or, if running, sends a cancel `stop` and enters `stopping`; the old request resolves `cancelled` at once. A cancel stop's `bestmove` is dropped; the next request is sent only after it arrives. Cancelling clears the cap timer.
**ADR Version**: 2026-12-10

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: HIGH
**Engine Notes**: Fake transport and fake clock only.

**Control Manifest Rules (this layer)**:
- Required: one FIFO queue shared by all owners and one search at a time; supersede per owner; a cancel stop's `bestmove` is dropped, a cap stop's belongs to the current request
- Forbidden: one worker per owner, a per-owner queue, priority logic

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md`, scoped to this story:*

- [ ] AC 22: **GIVEN** owner A đang chạy r1, **WHEN** A gửi r2, **THEN** engine nhận `stop`, r1 kết thúc với trạng thái `cancelled`, và r2 trả kết quả của chính nó. `bestmove` muộn của r1 không được giao cho bất kỳ yêu cầu nào.
- [ ] AC 23: **GIVEN** owner A gửi rA và owner B gửi rB trong lúc engine đang bận, **THEN** rA chạy xong rồi mới đến rB, và không yêu cầu nào bị hủy.
- [ ] AC 32: **GIVEN** owner A có r1 đang chờ trong hàng đợi (chưa chạy), **WHEN** A chủ động hủy r1, **THEN** r1 kết thúc `cancelled` mà không có lệnh `go` nào gửi cho r1, và yêu cầu kế tiếp chạy bình thường.

---

## Implementation Notes

*Derived from ADR-0003 §5:*

- Each request gets an id; late lines for a cancelled id are dropped.
- `cancel(owner)` removes the owner's queued request or stops its running one.
- No engine-side delay, minimum think time or priority on the coached path (§9).

---

## Out of Scope

- Story 005: crash while requests are queued

---

## Files

- `src/foundation/engine/queue.ts`
- `src/foundation/engine/engine-core.ts`
- `tests/unit/engine/queue.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-004 Shared FIFO queue and owner supersede** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/engine/queue.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-001-engine-core-load.md`
- Unlocks: None
