# ADR-0008: Tuning data and build-time constant checks

## Status

Accepted

## Date

2026-12-11

## Last Verified

2026-12-11 (TypeScript 7.0.2 JSON-import typing and Vitest 5.0.5 `--project` measured in a scratch project; everything else read from the ADRs and GDDs named below); 2026-12-18 (spike `prototypes/tuning-gate-spike/`: Verification Required 1-3)

## Decision Makers

Project owner (user) with Claude. Owner decisions 2026-12-11: one shared ADR for all non-curriculum tuning constants; one `tuning.json` with a section per module; safe ranges and cross-constraints in a code table; every declared range and constraint fails the build, in `build` and `build:single`; the mistake-detection topic table goes in its own file; the Stockfish level table goes in `tuning.json`.

## Summary

Tuning constants (animation times, replay pacing, mistake thresholds, pass percentage, bot think time, log windows, engine caps, storage timeouts, the Stockfish level table) are "read from data" in every GDD and ADR, but no document says where the file is, how modules receive the values, or how the GDDs' "build fails" rules are enforced. This ADR puts all of them in one `data/tuning/tuning.json` with one section per module, hands each module its own typed section from the composition root, and fails `npm run build` and `npm run build:single` through a Vitest `tuning` project that checks structure, safe ranges and cross-section constraints held in a code table.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5) |
| **Domain** | Core (Data / Build) |
| **Layer** | Foundation |
| **Knowledge Risk** | LOW. Reuses ADR-0006's Vitest 5 `projects` pattern; the two APIs it adds were measured on 2026-12-11 (see Last Verified). Toolchain pages are rated MEDIUM to HIGH in `VERSION.md`, so re-validate if Vitest or TypeScript is upgraded. |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`; `breaking-changes.md` (Vitest 4 `projects`, Vitest 5 `.vitest/` folder and no parent config lookup, TypeScript 7 defaults `types: []` and `moduleResolution: bundler`); `deprecated-apis.md` (Toolchain rows: Vitest `workspace`, `poolOptions`); `modules/` has no web domain page, none exists for this domain |
| **Post-Cutoff APIs Used** | Vitest 5 `test.projects` and `vitest run --project <name>`; TypeScript 7 `resolveJsonModule` under `moduleResolution: bundler` |
| **Verification Required** | (1) The third project `tuning` runs alone and together with `unit` and `content` from npm scripts on Windows `cmd` (same first-story check as ADR-0006). (2) A deliberately bad value in `tuning.json` fails `npm run build` and `npm run build:single`, then is restored (watch the gate fail). (3) The JSON-to-interface assignment compiles under the real `tsconfig.json`, including the `levels` array and `readonly` fields (measured only with a flat scratch config). **Confirmed 2026-12-18** (`prototypes/tuning-gate-spike/`): (1) `tuning` alone and with `unit` and `content` via npm scripts in `cmd.exe`, exit 0; (2) `lock_wait_ms` 6000 fails `npm run build` on `lock-lt-open` with no `dist/` written, restored build passes; (3) the assignment compiles with `readonly` sections and `readonly EngineLevel[]`; a missing key, a wrong type and a level entry missing a field fail `tsc`; an extra key does not (left to `validateTuning`, Decision 4). |

> Measured 2026-12-11 (scratch project, `tsc` 7.0.2, `bundler` resolution, `resolveJsonModule`): assigning an imported JSON file to an interface compiles when it matches, fails with TS2322 naming the missing property when a key is missing, fails when a type differs (number vs string), and **does not fail when the JSON has an extra key**. Vitest 5.0.5 `--help` lists `-p, --project <name>`. Extra-key detection therefore belongs to the validator.

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (shared-types holds types only; composition root and `createX(deps)`; `module_instance_outside_app`), ADR-0002 (`vite.config.ts`, npm scripts), ADR-0006 (Vitest `projects`, `gen` script, content project; this ADR adds a third project and edits its script list), ADR-0003 (constants and level table now have a location), ADR-0005 (storage constants split). All Accepted 2026-12-18. |
| **Enables** | Board ADR (animation constants source); the stories for board, mistake-detection, consequence-replay, mastery, ai-opponent, mistake-log, engine and storage that read a tuning section. |
| **Blocks** | The first Feature story and the board F2/F3 stories (review 2026-12-11: "before the first Feature story"). |
| **Ordering Note** | Amends ADR-0003, ADR-0005, ADR-0006, ADR-0002 and two GDD passages (Migration Plan). Those edits are a separate approved pass; until they are applied the older text and this ADR disagree on the points listed there. **Checked 2026-12-18: all applied** (mistake-detection Core Rule 7 and OQ 9, ADR-0003, ADR-0005, ADR-0006, ADR-0002, `architecture.md`, registry). |

## Context

### Problem Statement

Eight GDDs list constants whose source is "data file" and which designers will change during playtests. Four of them also require the build to reject bad values: interactive-board (AC 19, 20), mistake-detection (AC 15), consequence-replay (AC 33, 38) and mastery-check (AC 17). ADR-0003 says the engine constants and level table are "read from data, never hard-coded"; ADR-0005 says storage constants "live in one config file"; ADR-0006 covers only the curriculum limits in `curriculum.json`. Nothing decides the file location, the delivery path into modules, who owns a constraint that spans two systems (board `view_anim_ms` against replay `ply_delay_ms`; mistake-detection `verdict_min_depth` against engine `analysis_depth`), or how the gate runs. The architecture review of 2026-12-11 listed this as one cross-cutting gap.

### Current State

- `data/config.json` and `src/dev/tune` come from the web template's pixel-art sample (`seed`, `volume`, `speed`, each `{value, min, max, step}`). No design document uses them; their removal is architecture Open Question 10.
- `vite.config.ts` has a plain `test.include` and no `projects` yet (ADR-0006 adds `unit` and `content`).
- mistake-detection Core Rule 7 puts its topic table and four constants in "one data file of the system" and Open Question 9 hands the path to architecture.

### Constraints

- Modules are built only in `src/app/` with injected dependencies; no module-level mutable state, no module reads a file or the network at construction (ADR-0001 §5).
- `shared-types` imports nothing and holds types and constants only.
- TypeScript 7 has no JavaScript compiler API, so a gate cannot parse source with `typescript`; checks run as Vitest tests over plain data.
- npm scripts run under Windows `cmd`: no inline `VAR=value` prefixes (ADR-0006).
- Values change during playtests; limits must not change with them (GDD rule: tuning knobs state their safe range).
- No range may be invented: where a GDD gives none, the gap is named, not filled (architecture principle 4).

### Requirements

- One place for every tuning value, with GDD names as keys.
- Every GDD range and cross-constraint fails the build with a message naming the key.
- Modules receive their values by injection; tests can pass out-of-range values on purpose (`bot_min_think_ms` = 0 "for tests only").
- Unit tests must not depend on the values in the data file.

## Decision

### 1. What counts as a tuning value

A number, or the Stockfish level table, that a GDD lists with source "data file" and that a designer may change without changing any interface contract. These are **not** tuning values and stay in code or in their own data: identity constants (database name, lock name, `durability`, `MATE_CP`, event names), curriculum limits (`curriculum.json`, ADR-0006), piece values, and the mistake-detection topic table.

### 2. Files

```
data/tuning/tuning.json              values only, one section per module
data/mistake-detection/topics.json   topic table (mistake type -> topic code), owned by mistake-detection
```

`tuning.json` sections (key names are the GDDs' own names, snake_case, so a GDD name finds its key with one search; this deliberately differs from `naming.constants: SCREAMING_SNAKE`, which is for code constants, not data keys):

| Section | Keys | GDD source |
|---|---|---|
| `board` | `anim_base_ms`, `anim_per_square_ms`, `anim_max_ms`, `view_anim_ms`, `return_anim_ms`, `drag_threshold_min_px`, `drag_ratio` | interactive-board F2, F3 |
| `replay` | `replay_max_plies`, `consequence_material_min`, `start_pause_ms`, `ply_delay_ms`, `auto_play_max_ms` | consequence-replay Constants |
| `mistakeDetection` | `mistake_loss_min_cp`, `hang_material_min`, `capture_gain_min`, `verdict_min_depth` | mistake-detection Constants |
| `mastery` | `pass_pct` | mastery-check F1 |
| `aiOpponent` | `bot_min_think_ms`, `coach_max_stops_per_game` | ai-opponent Constants |
| `mistakeLog` | `window_games`, `min_learner_moves`, `max_games`, `continue_pct`, `pivot_pct`, `min_learners` | mistake-log Constants |
| `engine` | `analysis_depth`, `analysis_time_cap_ms`, `play_time_cap_ms`, `engine_load_timeout_ms`, `engine_restart_max`, `levels` | stockfish-integration Constants, F2 to F4 |
| `storage` | `open_timeout_ms`, `lock_wait_ms` | local-storage rules 7, 8; ADR-0005 |

`engine.levels` is an array (explicit order, and a duplicate name is visible to the validator, unlike a duplicate object key which `JSON.parse` hides) of `{ name, N, maxLossCp, blunderChance, depth }`, field names as in stockfish-integration F2 to F4.

Initial values are the defaults in each GDD's Constants table; this ADR does not repeat the numbers, so the GDD stays the single place a default is written until the first story copies it. After that, `tuning.json` is the live value and the GDD records the rationale.

### 3. Types and delivery

- `src/foundation/shared-types/tuning.ts` declares `TuningConfig` and one `readonly` interface per section (`BoardTuning`, `ReplayTuning`, ...). Types only, so it fits shared-types and every layer may import it.
- `src/app/main.ts` imports `data/tuning/tuning.json` and writes `const tuning: TuningConfig = tuningJson;` (an assignment, **not** a cast). `tsc` then rejects a missing key or a wrong type (measured); the validator rejects the rest. Each factory receives only its section: `createBoard({ ..., tuning: tuning.board })`.
- A module never imports the JSON file, never fetches it and never re-validates it at runtime (same stance as ADR-0006 for lessons). It never keeps a default for a missing key.
- Tests build their input with `tests/fixtures/tuning.ts`: `makeTuning(overrides?)` returns a complete valid `TuningConfig` that does **not** read `tuning.json`. A tuner editing a value cannot break a unit test, and a test may override with an out-of-range value on purpose. The validator's own unit test asserts that `makeTuning()` is valid.

### 4. The gate

```
tests/tuning/limits.ts              LIMITS table, CONSTRAINTS list, validateTuning()
tests/tuning/tuning.test.ts         project `tuning`: loads data/tuning/tuning.json, expects no errors
tests/unit/tuning/validate.test.ts  project `unit`: synthetic configs, one test per range and constraint
tests/fixtures/tuning.ts            makeTuning()
```

```ts
type Finding = { section: string; key: string; check: string; message: string };
function validateTuning(config: unknown): { errors: Finding[]; unsourced: string[] };
```

Checks, all errors (no warnings):

1. **Structure**: exactly the declared sections; exactly the declared keys in each (a missing key and an unknown key both fail); every value is a finite number of the declared kind (`int` must be an integer); `engine.levels` has at least one entry, unique non-empty names, and every field present.
2. **Range** from the `LIMITS` table: `{ section, key, kind, min, max, source }` with `source` naming the GDD heading.
3. **Constraint** from the `CONSTRAINTS` list, each with an id, a message naming both keys and a GDD or ADR source:

| Id | Rule | Source |
|---|---|---|
| `view-le-ply` | `board.view_anim_ms` <= `replay.ply_delay_ms` | interactive-board F2; consequence-replay Constants |
| `animmax-le-ply` | `board.anim_max_ms` <= `replay.ply_delay_ms` | interactive-board F2, AC 19 |
| `return-le-animmax` | `board.return_anim_ms` <= `board.anim_max_ms` | interactive-board F2, AC 19 |
| `replay-auto-gate` | `replay_max_plies * ply_delay_ms + start_pause_ms` <= `auto_play_max_ms` | consequence-replay Constants, AC 38 |
| `loss-vs-material` | `mistake_loss_min_cp` <= 100 * min(`hang_material_min`, `capture_gain_min`) | mistake-detection "Rang buoc giua cac nguong", AC 15 |
| `verdict-le-depth` | `mistakeDetection.verdict_min_depth` <= `engine.analysis_depth` | mistake-detection Constants, AC 15 |
| `pivot-lt-continue` | `mistakeLog.pivot_pct` < `continue_pct` | mistake-log Constants |
| `lock-lt-open` | `storage.lock_wait_ms` < `open_timeout_ms` | ADR-0005 (Decision, opening) |

Static ranges come from the GDD "safe range" columns and are not repeated here; the `LIMITS` table is their only code copy. Three notes on them:

- `replay_max_plies` has its lower bound (3) in `LIMITS` and its upper bound through `replay-auto-gate`; `ply_delay_ms` has its upper bound (2000) in `LIMITS` and its lower bound through `view-le-ply`; `pivot_pct` likewise through `pivot-lt-continue`.
- `bot_min_think_ms` has range 300 to 2000; the GDD's "0 only for tests" is served by `makeTuning({ aiOpponent: { bot_min_think_ms: 0 } })`, never by the data file.
- **NOT SOURCEABLE: no safe range in any GDD or ADR** for `analysis_depth`, `analysis_time_cap_ms`, `play_time_cap_ms`, `engine_load_timeout_ms`, `engine_restart_max` (stockfish-integration Constants give values and reasons only) and `open_timeout_ms`, `lock_wait_ms` (ADR-0005 marks 5000 and 1500 as provisional, NOT SOURCEABLE). For these seven keys `LIMITS` holds only a structural minimum that the meaning forces (integer; at least 1, and at least 0 for `engine_restart_max`), marked `range: 'structural'`. `validateTuning` returns their names in `unsourced`, and the gate test prints them, so a green run states which keys were not range-checked. Closing the gap means adding a range to the owning GDD (or an amendment to ADR-0003 / ADR-0005) and then to `LIMITS`; it does not block this ADR because no sourced range exists to fail on.

Changing a value is a data edit. Changing a range or constraint is a code edit that must match a GDD edit; editing `tuning.json` can never widen its own gate.

### 5. Wiring (amends ADR-0002 and ADR-0006 script lists)

`vite.config.ts`'s `test.projects` (ADR-0006) gets a third entry named `tuning` with `include: ['tests/tuning/**/*.test.ts']`, built the same way as ADR-0006's `content` entry. The `unit` project's `include` (`tests/unit/**/*.test.ts`) does not match `tests/tuning/`, so nothing runs twice and `test:unit` never reads the data file.

```
"test:tuning":  "npm run gen && vitest run --project tuning",
"build":        "npm run gen && node tools/content/check.mjs --release && vitest run --project tuning && <ADR-0002 engine copy script> && tsc --noEmit && tsc --noEmit -p tsconfig.node.json && vite build && node tools/i18n/check-dist.mjs dist",
"build:single": "npm run gen && vitest run --project tuning && tsc --noEmit && tsc --noEmit -p tsconfig.node.json && vite build --mode single && node tools/i18n/check-dist.mjs dist-single"
```

`test:e2e` and `smoke` already call `build:single` and inherit the gate. `npm run dev` does not run it (accepted, see Risks). The gate runs before `vite build`, so a bad value never produces a `dist/`.

### Architecture Diagram

```
data/tuning/tuning.json ──import──► src/app/main.ts ──► const tuning: TuningConfig = json   (tsc: keys + types)
        │                                   │
        │                                   ├─ tuning.board ───────► createBoard({tuning})
        │                                   ├─ tuning.replay ──────► createConsequenceReplay({tuning})
        │                                   └─ ... one section per module
        │
        └──► vitest --project tuning ──► tests/tuning/limits.ts validateTuning()
                                           structure · LIMITS ranges · CONSTRAINTS
                                           errors fail build / build:single; `unsourced` is printed

tests/fixtures/tuning.ts makeTuning(overrides)  ──► module unit tests (never the data file)
data/mistake-detection/topics.json ──► ADR-0006 content project (build-time only)
```

### Key Interfaces

```ts
// src/foundation/shared-types/tuning.ts (types only)
export interface TuningConfig {
  readonly board: BoardTuning;            readonly replay: ReplayTuning;
  readonly mistakeDetection: MistakeDetectionTuning;   readonly mastery: MasteryTuning;
  readonly aiOpponent: AiOpponentTuning;  readonly mistakeLog: MistakeLogTuning;
  readonly engine: EngineTuning;          readonly storage: StorageTuning;
}
export interface EngineLevel { readonly name: string; readonly N: number; readonly maxLossCp: number;
                               readonly blunderChance: number; readonly depth: number; }

// tests/tuning/limits.ts (never imported by src/)
export function validateTuning(config: unknown): { errors: Finding[]; unsourced: string[] };
// tests/fixtures/tuning.ts
export function makeTuning(overrides?: DeepPartial<TuningConfig>): TuningConfig;
```

### Implementation Guidelines

- Must keep every GDD-listed tuning value in `data/tuning/tuning.json`; must never hard-code one in a module, a test of that module, or `app`.
- Must pass each module its section by injection (`deps.tuning`); a module must never import `tuning.json`, fetch it, or read it from another module.
- Must assign the JSON to `TuningConfig` with a type annotation, never with `as`.
- Must never import anything under `tests/` from `src/`; the distinctive token `lock-lt-open` must not appear in `dist/` or `dist-single/`.
- Must add a `LIMITS` entry or a `CONSTRAINTS` item in the same change as a new tuning key; the structure check fails an undeclared key, so the data file cannot gain a key silently.
- Must change a range or constraint only together with its GDD passage.
- Module unit tests must use `makeTuning()`; they must never read `tuning.json`.
- Must never set an environment variable with an inline `VAR=value` prefix in `package.json` (ADR-0006).

## Alternatives Considered

### Alternative 1: TypeScript constants module (`as const` plus a range table)
- **Description**: `src/foundation/tuning/constants.ts`; ranges checked by plain unit tests.
- **Pros**: Types for free; no JSON import; no new project.
- **Cons**: Contradicts "data file" in every GDD; values and limits sit in the same editable code; a non-programmer cannot tune; the first story would rewrite every GDD's source column.
- **Estimated Effort**: Slightly lower than chosen.
- **Rejection Reason**: Violates the GDDs' stated source and the "gameplay values are data" coding standard.

### Alternative 2: JSON plus a runtime validator at startup
- **Description**: `app` validates `tuning.json` when the page loads and refuses to start (or logs) on a bad value.
- **Pros**: Also catches a bad value on `npm run dev`.
- **Cons**: Ships validation code and the limits table to every learner; a failure at the club means a broken app instead of a failed build; contradicts ADR-0006's "runtime does not re-validate".
- **Estimated Effort**: Higher (error UI path).
- **Rejection Reason**: The build is the right place to fail; the values are fixed at build time.

### Alternative 3: Adopt the template's `data/config.json` format `{ value, min, max, step }`
- **Description**: Each value carries its own range in the file, as the template's tweak panel expects.
- **Pros**: Self-documenting; the dev panel works unchanged.
- **Cons**: Whoever edits a value can also widen its range; no sections, arrays or cross-constraints; `step` is UI-only; the panel is template sample code slated for removal (Open Question 10).
- **Estimated Effort**: Similar.
- **Rejection Reason**: Owner decision 2026-12-11: limits live in code so tuning cannot widen its own gate.

### Alternative 4: One file per module (`data/tuning/<module>.json`)
- **Description**: Like ADR-0006's one lesson per file.
- **Pros**: Fewer merge clashes; ownership is visible.
- **Cons**: Cross-module constraints must load several files; no file owns a shared name such as `ply_delay_ms`; the team is one person, so the clash benefit is nil.
- **Estimated Effort**: Higher (loader plus per-file project wiring).
- **Rejection Reason**: Owner decision 2026-12-11.

### Alternative 5: Tests only, one assertion per GDD AC
- **Description**: No table; each named build rule becomes one hand-written test.
- **Pros**: Smallest code.
- **Cons**: A range no AC mentions (for example `bot_min_think_ms` 300 to 2000) is never enforced; an undeclared key is never noticed.
- **Estimated Effort**: Lowest.
- **Rejection Reason**: Leaves declared ranges unchecked.

## Consequences

### Positive
- Every GDD "build fails" rule for these constants is one test with a named finding; TR-board-004, TR-mistake-detection-002, TR-consequence-replay-002 and TR-mastery-002 get a design.
- One place to tune; one typed object per module; unit tests are insulated from tuning.
- A new key cannot enter the data file without a declared limit.
- The report says which keys were not range-checked.

### Negative
- Ranges exist in two places (GDD prose and `LIMITS`) and drift is possible; each `LIMITS` entry cites its GDD heading and every range edit must touch both.
- Seven keys have no sourced range (Decision 4); they are checked for type and minimum only.
- `npm run dev` does not run the gate, so a bad value shows only in `test:tuning` or the next build.
- The build now depends on code under `tests/`.
- `tuning.json` keys are snake_case, unlike `naming.constants`.

### Neutral
- GDD Constants tables keep the design rationale and the default; the data file holds the live value after the first story.
- `data/config.json` and the template tweak panel are untouched and unused.

## Risks

- **Unsourced ranges (7 keys).** A badly chosen engine cap passes the gate. Mitigation: names printed on every run; Open Question 1 asks the owner to add a range to the GDD when playtest or club-tablet measurement gives one.
- **Drift between GDD defaults and `tuning.json`.** After the first story the GDD default and the live value can differ. Mitigation: the GDD Constants table says "default; live value in `data/tuning/tuning.json`" (Migration Plan); `/consistency-check` can compare on request.
- **Drift between GDD ranges and `LIMITS`.** Mitigation: `source` field per entry; `/propagate-design-change` lists this ADR when a GDD range changes.
- **Gate not run in dev.** Accepted; `npm run build` and `build:single` (and therefore `test:e2e` and `smoke`) always run it.
- **JSON typing under the real tsconfig** (arrays, readonly) was measured only in a flat scratch project. Mitigation: Verification Required item 3, first story.
- **Vitest third project.** Same mechanism as ADR-0006's second; if that fails on Windows `cmd`, this fails with it. Mitigation: shared first-story check.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| interactive-board.md | F2 constants from data; build fails when `anim_max_ms` or `view_anim_ms` > `ply_delay_ms`, or `return_anim_ms` > `anim_max_ms` (AC 19); F3 `drag_ratio` 0.5 fails (AC 20) | `board` section; constraints `animmax-le-ply`, `view-le-ply`, `return-le-animmax`; range on `drag_ratio`. Input feedback <= 100 ms is a runtime measurement, not covered (Open Question 3). |
| mistake-detection.md | Four constants from data; build rejects 400 > 300 and `verdict_min_depth` 15 > `analysis_depth` 14 (AC 15); Open Question 9 (path and format) | `mistakeDetection` section; `loss-vs-material`, `verdict-le-depth`; topic table in `data/mistake-detection/topics.json` (answers Open Question 9). |
| consequence-replay.md | Constants from data; build rejects `replay_max_plies` < 3, `consequence_material_min` = 0, and auto-play over `auto_play_max_ms` (AC 33, 38) | `replay` section; ranges and `replay-auto-gate`. |
| mastery-check.md | `pass_pct` from data; build fails outside 51 to 100 (AC 17) | `mastery` section; range on `pass_pct`. |
| ai-opponent.md | `bot_min_think_ms` 300 to 2000 (0 only for tests); `coach_max_stops_per_game` 1 to 10 | `aiOpponent` section; `makeTuning` override for the test-only 0. |
| stockfish-integration.md | Level table and engine constants read from data (ADR-0003) | `engine` section with `levels`; ranges for level fields; the five engine constants are NOT SOURCEABLE for ranges (named in `unsourced`). |
| mistake-log.md | Six constants from data, `pivot_pct` below `continue_pct` | `mistakeLog` section; range and `pivot-lt-continue`. |
| local-storage.md | `open_timeout_ms`, `lock_wait_ms` as config (ADR-0005); `lock_wait_ms` < `open_timeout_ms` | `storage` section; `lock-lt-open`; ranges NOT SOURCEABLE. |

## Performance Implications
- **CPU**: The gate is arithmetic over about 45 numbers and a 4-row table (est. milliseconds, not measured); nothing runs in the app.
- **Memory**: The bundle gains the JSON, about 2 KB (estimate, not measured). No validator code is shipped.
- **Load Time**: No extra request; the JSON is bundled.
- **Network**: None.

## Migration Plan

Nothing exists yet, so there is no code to migrate. The first story creates `data/tuning/tuning.json` from the GDD defaults, `shared-types/tuning.ts`, `tests/tuning/*`, `tests/unit/tuning/*`, `tests/fixtures/tuning.ts`, the third Vitest project and the script edits.

**Amendments to apply in a separate approved pass** (until then the older text disagrees with this ADR):
- `design/gdd/mistake-detection.md` Core Rule 7 ("one data file ... with the four constants" becomes: table in `data/mistake-detection/topics.json`, the four constants in `data/tuning/tuning.json`) and Open Question 9 (answered by this ADR).
- ADR-0003: "the level table and constants ... read from data" gets the location `data/tuning/tuning.json`, section `engine`.
- ADR-0005 Implementation Guidelines line "Constants (`open_timeout_ms`, `lock_wait_ms`, lock name, database name, `durability`) live in one config file": the two timeouts move to `tuning.json` `storage`; lock name, database name and `durability` become named constants in `src/foundation/storage/` (identity constants, not tuning).
- ADR-0006 Decision 4 `ctx`: level names for `strength` come from `data/tuning/tuning.json` `engine.levels`; the mistake-detection topic table path is `data/mistake-detection/topics.json`; Decision 6 script list gets the lines of Decision 5 above.
- ADR-0002 Key Interfaces "Build scripts" line: `test:tuning` added, with a pointer to ADR-0006 §6 as amended here (ADR-0002 has no script list in a Decision; ADR-0006 §6 holds the merged list).
- `docs/architecture/architecture.md`: Required ADRs table (new row), Open Question 10 note about `data/config.json`, ADR audit.
- `docs/registry/architecture.yaml`: new stances (proposed after the ADR is written).

**Rollback plan**: Remove the `vitest run --project tuning` step from the two scripts; the values keep working as plain data and modules keep receiving their sections. Each module's unit tests are unaffected because they use `makeTuning()`.

## Validation Criteria

1. For every `LIMITS` entry and every constraint in the table: one unit test fails with a finding that names the key, one step beyond the boundary, and passes at the boundary (covers board AC 19, 20; mistake-detection AC 15; consequence-replay AC 33, 38; mastery AC 17).
2. Structure tests: a missing key, an unknown key, a string where a number is expected, a float where an int is expected, `NaN` and a duplicate level name each fail.
3. `makeTuning()` passes the validator; the real `tuning.json` passes it.
4. A deliberately bad value in `tuning.json` fails `npm run build` and `npm run build:single` before any `dist/` is written; then restored.
5. `dist/` and `dist-single/` do not contain the string `lock-lt-open`.
6. `npm run test:tuning` and the two build scripts pass under Windows `cmd`.
7. The gate output lists exactly the seven unsourced keys of Decision 4 until a range is added.

## Related

- Depends on ADR-0001, ADR-0002, ADR-0006 (pattern and scripts), ADR-0003 and ADR-0005 (constants); amends them as listed.
- Enables the board ADR (architecture Required ADR #8).
- GDDs: `interactive-board.md` (F2, F3), `mistake-detection.md` (Core Rule 7, Constants, OQ 9), `consequence-replay.md` (Constants), `mastery-check.md` (F1), `ai-opponent.md`, `stockfish-integration.md`, `mistake-log.md`, `local-storage.md`.
- Review: `docs/architecture/architecture-review-2026-12-11.md` (Coverage Gaps).

## Open Questions

| # | Question | Resolve in | Before |
|---|---|---|---|
| 1 | Safe ranges for `analysis_depth`, `analysis_time_cap_ms`, `play_time_cap_ms`, `engine_load_timeout_ms`, `engine_restart_max`, `open_timeout_ms`, `lock_wait_ms` (none sourced) | Owner, with club-tablet measurement; then GDD/ADR amendment | Any release |
| 2 | `max_games` range (50 to 1000) is the GDD's tentative range and unmeasured | ADR-0005 device measurement | Release |
| 3 | Board input feedback <= 100 ms (TR-board-004) is a runtime measurement, not a data constraint | Board ADR / [Device] check | Board code |
| 4 | Fate of `data/config.json` and the template tweak panel | Architecture Open Question 10 | First story |
