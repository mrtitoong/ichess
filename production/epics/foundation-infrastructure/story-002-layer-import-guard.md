# Story 002: Layer import guard

> **Epic**: Foundation Infrastructure
> **Status**: Ready
> **Layer**: Foundation
> **Type**: Logic
> **Estimate**: M
> **Manifest Version**: 2026-12-18
> **Last Updated**: [set by /dev-story when implementation begins]

## Context

The layer rules of ADR-0001 are only as good as their enforcement. This story writes the Vitest test that scans every source file's import specifiers and fails on any import that breaks the rules, including the data-file rule added on 2026-12-17.

**GDD**: none (infrastructure epic; source `docs/architecture/architecture.md`)
**Requirement**: none in the TR registry (infrastructure epic with no GDD); traced to ADR-0001 §2, §3 and Validation Criteria item 1
*(Requirement text lives in `docs/architecture/tr-registry.yaml` — read fresh at review time)*

**ADR Governing Implementation**: ADR-0001: Layers, event bus and composition root
**ADR Decision Summary**: Calls go down the layers; same-layer imports only along a fixed edge list; `data/**/*.json` only from `src/app/**` or a `generated/` folder, with two narrower paths. A regex-based Vitest test enforces it.
**ADR Version**: 2026-12-17

**Engine**: Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5) | **Risk**: MEDIUM
**Engine Notes**: TS 7 has no JavaScript compiler API, so the scan uses regex, not an AST. The test finds the project root via `import.meta.dirname`, not the cwd.

**Control Manifest Rules (this layer)**:
- Required: keep the allowed-edge and `generated/` constants in `tests/unit/architecture/layers.test.ts` identical to ADR-0001 §2
- Required: a specifier resolving outside `src/` must resolve into `data/` and end in `.json`, imported only from `src/app/**` or a `generated/` folder
- Forbidden: dependency-cruiser or ESLint for import rules (ADR-0001 Alternative 5)

---

## Acceptance Criteria

*From ADR-0001 Validation Criteria item 1, scoped to this story:*

- [ ] `layers.test.ts` passes on the skeleton from story 001
- [ ] It fails on each planted case: an upward import, an unlisted same-layer import, a deep import, an upward `import type`, a non-literal dynamic import, a `feature/*` file importing `data/tuning/tuning.json`, `app` importing `data/curriculum/lessons/x.json`, any `src/` file importing `data/mistake-detection/topics.json`, and a `../../package.json` import
- [ ] It passes on a `generated/` file importing `data/curriculum/lessons/x.json`, and ignores an import written inside a comment

---

## Implementation Notes

*Derived from ADR-0001 §2, §3:*

- Read `src/**/*.{ts,js}`, strip comments, extract specifiers from static `import` / `import type` / `export … from` / `export * from`, dynamic `import('…')` (non-literal fails), `import.meta.glob(…)` patterns and `new URL('…', import.meta.url)`. Remove query suffixes (`?raw`, `?worker`); a directory import resolves to `index.ts`.
- Resolve relative paths to `<layer>/<module>`. `app` may import any module's `index.ts`; `events` and `shared-types` are importable from every layer; `import type` counts as an edge.
- Third-party packages: only `foundation/rules` may import `chess.js`; only `foundation/engine` may load `stockfish`.
- The allowed-edge table (8 edges), the `generated/` folder name and the two narrow paths are constants in the test.
- Planted cases live as fixtures the test scans in isolation (for example a fixture tree under `tests/unit/architecture/fixtures/`), never as real files under `src/`.

---

## Out of Scope

- Story 001: the folders being scanned
- Story 003: the bus itself

---

## Files

- `tests/unit/architecture/layers.test.ts`
- `tests/unit/architecture/fixtures/**`

---

## QA Test Cases

Test cases: `production/qa/qa-plan-sprint-001-2026-12-21.md`, section **FI-002 Layer import guard** (What to test, Edge cases to cover, and the Manual QA Checklist where listed).

---

## Test Evidence

**Story Type**: Logic
**Required evidence**:
- `tests/unit/architecture/layers.test.ts` — must exist and pass

**Status**: [ ] Not yet created

---

## Dependencies

- Depends on: `production/epics/foundation-infrastructure/story-001-project-skeleton.md`
- Unlocks: None
