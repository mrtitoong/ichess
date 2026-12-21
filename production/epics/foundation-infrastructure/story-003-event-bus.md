# Story 003: Event bus and EventMap

> **Epic**: Foundation Infrastructure
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

Notifications travel up and sideways through one typed synchronous bus. This story builds `createEventBus` in `foundation/events` and the `EventMap` home in `foundation/shared-types`, which every module that emits an event will extend.

**GDD**: none (infrastructure epic; source `docs/architecture/architecture.md` §API Boundaries/events)
**Requirement**: none in the TR registry (infrastructure epic with no GDD); traced to ADR-0001 §4 and Validation Criteria items 2-3
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0001: Layers, event bus and composition root
**ADR Decision Summary**: One synchronous bus per app, created by `app` and injected. Delivery in registration order, nested emits depth-first, depth limit logged and dropped, every listener isolated by try/catch; payloads defined once in `EventMap` with flat keys and deeply read-only fields.
**ADR Version**: 2026-12-17

**Engine**: Web (TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: MEDIUM
**Engine Notes**: `tsc --noEmit` must pass with the `EventMap` generics under TS 7 `strict`.

**Control Manifest Rules (this layer)**:
- Required: synchronous bus; `emit` returns after every listener ran, in registration order; nested emits depth-first; depth above `maxDepth` (default 16) logged and dropped; each listener in its own try/catch; `emit` never throws
- Required: `EventMap` keys are kebab-case (naming decided 2026-12-21); payloads deeply read-only (`readonly` fields, `ReadonlyArray`)
- Forbidden: asynchronous bus, DOM `EventTarget`/`CustomEvent`, breadth-first nested emits, a global bus
- Guardrail: listeners synchronous and light; nesting depth ≤ 16

---

## Acceptance Criteria

*From ADR-0001 §4 and Validation Criteria item 3, scoped to this story:*

- [ ] Delivery: listeners run in registration order; a listener added during an emit is not called by it; a listener removed during an emit is skipped if it has not run; registering the same function twice for one event counts once; `on` returns an unsubscribe
- [ ] Nesting: a nested emit is delivered before the outer emit continues; a depth above `maxDepth` is passed to `log` and that emit is dropped; the depth counter recovers after a throw (decremented in `finally`)
- [ ] Errors: a throwing listener is logged with the event name and the remaining listeners still run; a listener returning a rejected thenable is logged; a throwing `log` never makes `emit` throw
- [ ] `EventMap` lives in `src/foundation/shared-types/` with flat kebab-case keys and deeply read-only payloads; `tsc --noEmit` passes under `strict`

---

## Implementation Notes

*Derived from ADR-0001 §4:*

```ts
interface EventBus {
  emit<K extends keyof EventMap>(type: K, payload: EventMap[K]): void;
  on<K extends keyof EventMap>(type: K, fn: (payload: EventMap[K]) => void): () => void;
}
function createEventBus(deps: { log: (msg: string, err: unknown) => void; maxDepth?: number }): EventBus;
```

- **Which `EventMap` keys this story adds:** only those from `architecture.md` §API Boundaries/events whose payloads need no type owned by a later epic: `square-tapped` (`Square` is a shared-types alias per ADR-0001 §1), `practice-complete`, `retry-requested`, `dismissed`, `cancelled`, `lesson-link-opened`, `replay-opened`. Keys whose payloads need `MoveFlags`, `GameRecord`, `ScanResult`, `StorageStatus` or a TBD shape (`move-played`, `move-landed`, `exercise-result`, `check-graded`, `game-ended`, `scan-finished`, `storage-status`) are added by the first story that emits them, in the same file. Bus tests use the keys added here.
- No module-level state in `foundation/events`; `app` creates the one instance (wiring it into `main.ts` is enough; no module consumes it yet).
- Handlers use `on<Event>` camelCase names (naming decided 2026-12-21).

---

## Out of Scope

- Story 002: the import guard
- Later epics: payload types and keys owned by rules, storage, board, ai-opponent, lesson-runner, mastery, mistake-detection

---

## Files

- `src/foundation/events/index.ts`
- `src/foundation/events/event-bus.ts`
- `src/foundation/shared-types/index.ts`
- `src/foundation/shared-types/events.ts`
- `src/app/main.ts`
- `tests/unit/events/event-bus.test.ts`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **FI-003 Event bus + EventMap** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/events/event-bus.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`
- Unlocks: None within this epic (every emitting module in later epics)
