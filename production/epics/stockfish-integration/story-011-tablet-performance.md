# Story 011: Club tablet performance

> **Epic**: Stockfish Integration
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Integration
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

The engine's depth-14 budget was measured only on one dev PC (150–800 ms per search). This story measures it on the club tablet: time to `ready`, a depth-14 search, and how often a fixed set of 50 midgame positions hits the time cap.

**GDD**: `design/gdd/stockfish-integration.md`
**Requirement**: `TR-stockfish-001`
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0003: Stockfish engine: packaging, worker protocol and licence status; ADR-0002: Build, packaging and release
**ADR Decision Summary**: Analysis runs at `analysis_depth` 14 capped by `analysis_time_cap_ms`; if the cap is hit too often, the levers are data (`analysis_depth`, level depth/N in `tuning.json`) or a GDD change, not engine code.
**ADR Version**: ADR-0003 2026-12-10; ADR-0002 2026-12-10

**Engine**: Web (served `dist/`, club tablet browser) | **Risk**: HIGH
**Engine Notes**: Tablet timing is NOT SOURCEABLE (GDD OQ 2); this is the first measurement. The 5% threshold in AC 24 is an estimate with no source.

**Control Manifest Rules (this layer)**:
- Guardrail: engine runs off the main thread; extra transfer 1.85 MB loaded in the background at app start
- Required: serve `dist/` over http (never `file://`)

---

## Acceptance Criteria

*From GDD `design/gdd/stockfish-integration.md` and ADR-0002 Validation Criteria, scoped to this story:*

- [ ] AC 24: **GIVEN** máy tính bảng của CLB và bộ 50 vị trí trung cuộc cố định `tests/fixtures/stockfish/midgame-50.json` (tác giả soạn từ bài Bậc 1–2, phải tạo trước khi đo), **WHEN** `analyse` từng vị trí, **THEN** không quá 5% kết quả có `truncated = true`.
- [ ] ADR-0002 Validation: on the club tablet, time to `ready` and the time of one depth-14 search are measured and recorded, with the tablet model and browser version.

---

## Implementation Notes

*Derived from ADR-0002 Validation Criteria and ADR-0003 §9:*

- **Content dependency:** `tests/fixtures/stockfish/midgame-50.json` is authored by the owner or lesson author from level 1–2 lessons (GDD AC 24). The story cannot run until it exists.
- The run is manual on the device (like the ADR-0009 tablet run): serve `dist/` on the LAN, open a measurement page or test hook, record numbers.
- If more than 5% truncate, report it; do not change caps in code. Raise a tuning or GDD change with the owner.
- Record evidence in `production/qa/evidence/` (format of `2026-12-18-adr-0009-tablet-run.md`).

---

## Out of Scope

- ai-opponent epic: coached-path latency (ai-opponent AC 29) on PC and tablet

---

## Files

- `tests/fixtures/stockfish/midgame-50.json` (authored content)
- `production/qa/evidence/[date]-engine-tablet-run.md`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-002-2026-12-22.md`, section **SF-011 Club tablet performance** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Integration
**Required evidence**:
- Documented device run in `production/qa/evidence/[date]-engine-tablet-run.md` (tablet model, browser, time to `ready`, depth-14 time, truncated count out of 50)

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/stockfish-integration/story-010-browser-packaging-e2e.md`; the authored fixture `tests/fixtures/stockfish/midgame-50.json`
- Unlocks: None
