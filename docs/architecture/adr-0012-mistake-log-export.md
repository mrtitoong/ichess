# ADR-0012: Mistake-Log Data Export

## Status
Accepted (2026-12-18, project owner, after spike `prototypes/export-spike/` and the PGN-at-game-end amendment)

## Date
2026-12-17

## Last Verified
2026-12-17 (MDN pages named under References Consulted read on this date; engine-reference has no download or file page); 2026-12-18 (spike `prototypes/export-spike/`: export-time replay cost, Blob + `<a download>` in Chrome 159)

## Decision Makers
Project owner (2026-12-17: Blob plus `<a download>` behind an injected `FileSaver`; no copy-by-hand fallback; file name with device and time; pretty-printed JSON). Claude (draft). Lead-programmer engine review 2026-12-17: 5 blocking items fixed in this text (`pgn` replay and headers, `deviceId` minted at hydrate, epoch `wallClock`, full storage-status mapping, repeated-tap wording); minor notes folded in. TD-ADR skipped (lean mode). Amendment 2026-12-17 (architecture-review 17d, Conflicts 2 and 3): owner kept replay at export and added `drawMode: 'auto'` and `rules.external` for externally ended games; `GameResult` / `ExternalEvent` shapes flagged NOT SOURCEABLE; boundary grep matches whole identifiers. Amendment 2026-12-18: shapes now defined in ADR-0004 (with `by`); result-to-event mapping written; no reviewer agent run. **Amendment 2026-12-18 (owner, before acceptance):** spike `prototypes/export-spike/` measured the export-time replay at about 1.45 s for 200 games in Chrome (over AC 32), so `pgn` is built by ai-opponent from the live game at game end and stored in the record; export no longer replays, and the mapping above is dropped. GDDs synced: ai-opponent (record `pgn`, AC 20), mistake-log (rules 2, 9, AC 27, 32, Dependencies), chess-rules (rule 9, Interactions, Dependencies).

## Summary
mistake-log rule 9 needs a "Xuất dữ liệu" action on the `coach` screen that saves one JSON file per device so the product team can pool before/after measurements by hand. The decision: mistake-log builds the file synchronously as pure data (`buildExport()`, pretty-printed JSON, name `ichess-mistakelog-<device8>-<YYYYMMDD-HHmm>.json` in UTC), and one `FileSaver` built in `app` saves it with a Blob, an object URL and a hidden `<a download>` click inside the tap.

## Engine Compatibility

| Field | Value |
|-------|-------|
| **Engine** | Web (Vite 8.3.4, TypeScript 7.0.2, Vitest 5.0.5, Playwright 1.64.1) |
| **Domain** | Core (data export, browser file download) |
| **Layer** | Feature |
| **Knowledge Risk** | MEDIUM: MDN marks the `Blob()` constructor, `URL.createObjectURL()` and the `<a>` element Baseline widely available, with the `<a>` page adding "Some parts of this feature may have varying levels of support" (the `download` attribute's own row was not read), but `docs/engine-reference/web/` has no page on them, so every fact here comes from MDN; how a tablet browser handles a download (prompt, auto-save, Files app on iPadOS) is NOT SOURCEABLE |
| **References Consulted** | `docs/engine-reference/web/VERSION.md`, `breaking-changes.md`, `deprecated-apis.md` (nothing on downloads; nothing deprecated applies). MDN, read 2026-12-17: `<a>` element (`download` attribute), `URL.createObjectURL()`, `Blob()` constructor, `Window.showSaveFilePicker()`, `Navigator.share()`, `Navigator.canShare()` |
| **Post-Cutoff APIs Used** | None. MDN: `Blob()`, `URL.createObjectURL()` and `<a>` available across browsers since July 2015 |
| **Verification Required** | Manual, before the first data-collection round: on each club device (Chrome on the Android tablet, any iPad if one is used), coach → "Xuất dữ liệu" puts a file with the expected name in the device's downloads, and it opens as valid JSON. Integration: the `served` Playwright project catches the download and parses it |

## ADR Dependencies

| Field | Value |
|-------|-------|
| **Depends On** | ADR-0001 (Accepted; layers, `createX(deps)`, only `app` touches browser globals for a Feature module). ADR-0004 (Accepted; `rules.pgn(g, headers)`, now called by ai-opponent at game end, not by this module). ADR-0005 (Accepted; `storage` status for the not-persisted warning, `IdSource` for `deviceId`, `tabGuard` carried in the export). ADR-0007 (Accepted; i18n keys for the export button, warning and error lines). ADR-0008 (Accepted; `mistakeLog` tuning section, whose constants the file carries). ADR-0011 (Accepted; the Home-owned `coach` screen that holds the button). All accepted 2026-12-18. |
| **Enables** | home-navigation AC 16; mistake-log AC 27, 28, 32 |
| **Blocks** | No story exists yet. When `/create-epics` writes the mistake-log and Home epics, their export stories (TR-mistake-log-001, export part) stay blocked until this ADR is Accepted |
| **Ordering Note** | The record-keeping and metric parts of TR-mistake-log-001 (rules 1-8, F1-F3) are governed by the GDD and ADR-0005; this ADR covers only the export file and how it is saved. Consent before export (mistake-log OQ 7) is a product question outside this ADR. The ai-opponent story that builds the game record must include `pgn` (Decision 1, amended 2026-12-18); the export story depends on it. |

## Context

### Problem Statement
mistake-log rule 9 says one action creates one downloaded JSON file; its Edge Cases say a blocked or failed download is reported at the export action and changes no data. home-navigation puts that action on the `coach` screen (rule 8, AC 16). The MVP has no network (mistake-log rule 10), so the file is the only way measurements leave a device. Nothing yet says how the file is built, named or saved, or which module may touch the browser to do it.

### Constraints
- Feature modules never touch browser globals; `app` builds adapters and injects them (ADR-0001 §5; the same pattern as `HistoryPort` in ADR-0011 and `SoundPlayer` in ADR-0010).
- The app is served over http, possibly plain `http://` and from a sub-path (ADR-0002, ADR-0005: on plain http some APIs are missing); it is never opened from `file://` for real use.
- Learners never see a number (mistake-log rule 7, AC 30); only the export action has its own text keys.
- Export deletes nothing; two exports in a row differ only in `exportedAt` (AC 28).
- MDN: the `download` attribute works for same-origin `blob:` URLs; "How browsers treat downloads varies by browser, user settings, and other factors"; none of the pages read says a page can detect that a download failed or was blocked.

### Requirements
- One tap makes one JSON file with every field of rule 9 and AC 27, valid with zero games (AC 28).
- The file name tells devices and export times apart when files from several devices are gathered in one folder.
- Building and saving 200 games of 40 learner plies takes ≤ 1000 ms on a PC (AC 32). Measured 2026-12-18: replaying at export would take about 1.45 s, so the PGN is stored at game end (Decision 1).
- The export logic runs in Vitest under Node with no browser.
- A failure the page can see (an exception while saving) is shown at the export action; data is unchanged.

## Decision

### 1. mistake-log builds the file as pure data, synchronously
- `mistakeLog.buildExport()` returns `{ fileName, text, notPersisted }`. It makes no storage call and changes no state. It reads in-memory records (hydrated at start, ADR-0005), `deps.wallClock` for `exportedAt`, `deps.tuning.mistakeLog` for the constants, `deps.storage.status()` and `deps.storage.tabGuard()`, and each record's stored `pgn` (no `rules` call, amended 2026-12-18).
- **`deps.wallClock: { nowMs(): number }`** is epoch milliseconds (`Date.now` wrapped by `app`). It is not the monotonic `clock` of ADR-0001 and ADR-0009 (`performance.now()`), which has no date. mistake-log also uses it for `endedAt` (GDD rule 2: "đồng hồ máy").
- **`deviceId` exists before any export.** mistake-log's `hydrate` reads it from its namespace; if absent, it takes `deps.idSource.newId()` once and writes it with the next `put` (ADR-0005 §6; GDD rule 9 "sinh một lần khi dùng lần đầu", where first use is the first start). With storage unavailable the id lives in memory for that session only, and the next session gets a new one (local-storage.md line 190 already names this loss).
- **`pgn` per game (amended 2026-12-18):** taken as stored in the record. ai-opponent builds it from the live game with `rules.pgn(g, headers)` just before it emits `game-ended` (ai-opponent rule on the game record), and mistake-log stores it unchanged with the record. `buildExport` does no replay and calls no `rules` function; a record without `pgn` is exported without the field. Reason: replaying 200 games at export took about 1.45 s in Chrome 159 on the PC with raw chess.js 1.4.0 (a lower bound for the wrapper), over AC 32 (spike `prototypes/export-spike/`). This also removes the replay's draw-mode assumption and the result-to-`ExternalEvent` mapping: the live game already carries its real result, and an `abandoned` / `aborted` game, still in play by the rules, gets PGN Result `*`.
  - Header contract (applied by ai-opponent): Event `ichess`, Date from the game's end in UTC (`YYYY.MM.DD`), White and Black each `learner` or `engine-<level>` by the learner's colour. No name, email or other identifier (rule 10). If `rules.pgn` returns an error, the record has no `pgn` and one line is logged.
- It is **synchronous**, so the whole export runs inside the tap's task and the click on the link follows the user's tap directly. No `await` between the tap and `FileSaver.saveText`.
- The payload is exactly mistake-log rule 9 and AC 27: `schema: 'ichess-mistakelog'`, `schemaVersion: 1`, `exportedAt` (ISO 8601 UTC), `deviceId`, `tabGuard` (ADR-0005), the constants, `learnedTimestamps`, the games (with `pgn`, omitted for a game whose `rules.pgn` fails), `droppedGames`, `corruptEntries`, the pairs, `B`, `A`, `R`, and `warnings`. No verdict field, no name or email.
- `warnings` is a list of codes. `notPersisted` mirrors `'not-persisted'` so Home can show the warning line. `'not-persisted'` is present when, at export time:

  | `storage.status()` | mistake-log retry list (rule 8) | `'not-persisted'` |
  |---|---|---|
  | `ready` | empty | no |
  | `ready` | not empty | yes |
  | `degraded` (a write failed, local-storage rule 4) | any | yes |
  | `unavailable` (running in memory) | any | yes |
  | `opening` or `other-tab` | any | yes (not reachable: `coach` opens only from `home`, which is shown after `open()` resolves, and `other-tab` shows the blocked screen, ADR-0011 `show`) |
- `schemaVersion` versions the export file and is independent of the storage schema (ADR-0005). Any change to a field's name, type or meaning raises it; adding a field does not.

### 2. File name and text
- Name: `ichess-mistakelog-<device8>-<YYYYMMDD-HHmm>.json`, where `<device8>` is the first 8 characters of `deviceId` after removing every character outside `[a-z0-9]` (lowercased), and the time is `exportedAt` in UTC. Example: `ichess-mistakelog-3f9a1c2b-20261217-0745.json`.
- Text: `JSON.stringify(payload, null, 2)` followed by one `\n`. Encoded as UTF-8 by `Blob` (MDN: a string part is stored as UTF-8), no byte-order mark.

### 3. One `FileSaver`, built in `app`
- `app` builds the only `FileSaver` (`src/app/file-saver.ts`) and injects it into `home`. It is the only code that creates a `Blob` for download, calls `URL.createObjectURL` or `revokeObjectURL`, or creates a link with `download`.
- `saveText(name, text, 'application/json')`: `new Blob([text], { type })`, `URL.createObjectURL(blob)`, create a hidden `<a>` with `href` and `download = name`, append it to `document.body`, `click()`, remove it, and revoke the URL after `REVOKE_DELAY_MS` (60 000 ms, a code constant; a judgement, not sourced: revoking at once may cancel the download in some browsers, which is NOT SOURCEABLE).
- It never throws. Any exception returns `{ ok: false, reason: 'error' }` and is logged; a missing `URL.createObjectURL` or `document` returns `{ ok: false, reason: 'unsupported' }`.
- `{ ok: true }` means only that the click was made. MDN does not say a page can detect a blocked, cancelled or failed download, so `saveText` cannot report one.

### 4. Home wires the tap
- The `coach` screen's button handler calls `mistakeLog.buildExport()` and then `fileSaver.saveText(...)` in the same handler.
- `ok: false` shows the export error line (i18n key). `ok: true` shows a line telling the coach where to look for the file and to try again if it is not there (wording owned by i18n and `/ux-design`). `notPersisted` adds the "not saved for long" warning line (mistake-log Edge Cases).
- No guard against repeated taps: the handler is synchronous, so a second tap is a separate later export, which is allowed and harmless (AC 28).
- If mistake-log is not available, Home hides the `coach` screen (home-navigation Dependencies: "Thiếu thì ẩn màn `coach`").

### Architecture Diagram
```
 coach screen (home) ── tap ──► mistakeLog.buildExport()  ── pure, sync ──► { fileName, text, notPersisted }
        │                              ▲ clock · deps.tuning · in-memory records (with stored pgn)
        └────────────────────────────► fileSaver.saveText(fileName, text, 'application/json')
                                              │ (built by app; only code using Blob URL / <a download>)
                                              ▼
                               Blob ─► createObjectURL ─► hidden <a download> click ─► revoke after 60 s
        ◄── { ok } ─── shows: error line | "look in downloads" line (+ not-persisted warning)
```

### Key Interfaces
```ts
/** Built by app; the only code that creates object URLs or download links. Never throws. */
interface FileSaver {
  /** ok:true means the download was started, not that the file was saved. */
  saveText(fileName: string, text: string, mimeType: 'application/json'):
    { ok: true } | { ok: false; reason: 'unsupported' | 'error' };
}

interface MistakeLogExport {
  fileName: string;        // ichess-mistakelog-<device8>-<YYYYMMDD-HHmm>.json (UTC)
  text: string;            // JSON.stringify(payload, null, 2) + '\n'
  notPersisted: boolean;   // payload.warnings includes 'not-persisted'
}

interface MistakeLog {
  // ...record keeping and metric queries (GDD rules 1-8), unchanged by this ADR
  /** Synchronous; no storage call, no state change. */
  buildExport(): MistakeLogExport;
}

/** The deps this ADR relies on; other deps of mistake-log are set by its own stories. */
interface MistakeLogDeps {
  storage: Storage;                   // ADR-0005: put, loadAll, status(), tabGuard()
  idSource: IdSource;                 // ADR-0005 §6: deviceId, once
  wallClock: { nowMs(): number };     // epoch ms, Date.now wrapped by app
  tuning: MistakeLogTuning;           // ADR-0008 mistakeLog section
  log: (m: string) => void;
}
```

### Implementation Guidelines
- Must build the export synchronously; must never put an `await` between the export tap and `saveText`.
- Must never use `Blob` for download, `URL.createObjectURL`, `URL.revokeObjectURL`, `download` links, `showSaveFilePicker` or `navigator.share` outside `src/app/file-saver.ts`.
- Must keep `src/feature/mistake-log/` free of the whole identifiers `window`, `document`, `navigator`, `Blob` and `URL.createObjectURL` (word-boundary grep unit test, as ADR-0010 and ADR-0011 do; `window_games` is allowed).
- Must take every constant in the file from `deps.tuning.mistakeLog`, never a literal (ADR-0008).
- Must never write a verdict, a name, an email or any identifier other than `deviceId` into the file.
- Must never delete or change stored data while exporting.
- Must raise `schemaVersion` when a field's name, type or meaning changes.
- Must not treat `{ ok: true }` as proof the file was saved; the UI text must not claim it was.

## Alternatives Considered

### Alternative 1: `showSaveFilePicker` (a "Save as" dialog)
- **Description**: Ask the user where to save and write through a file handle.
- **Pros**: The user picks the folder; a cancel is reported (`AbortError`).
- **Cons**: MDN: "Limited availability", not Baseline, experimental, secure contexts only; the app may run on plain http (ADR-0005).
- **Rejection Reason**: Not available on the browsers and hosts this app targets.

### Alternative 2: Web Share with a file (`navigator.share({ files })`)
- **Description**: Open the share sheet with the JSON file, so the coach can send it by chat or save it to Files.
- **Pros**: Natural on tablets; sends the file straight to the team.
- **Cons**: MDN: "Limited availability", secure contexts only; its list of shareable types names images, PDF, audio, video and text, not JSON; on Windows the promise resolves when the popup opens.
- **Rejection Reason**: Not reliably available, and JSON sharing is not listed.

### Alternative 3: `data:` URL instead of a Blob URL
- **Description**: Put the JSON into a `data:application/json,...` link.
- **Pros**: No object URL to revoke.
- **Cons**: The whole file becomes one URL string; size limits on `data:` URLs are NOT SOURCEABLE, and 200 games may be large.
- **Rejection Reason**: The Blob URL is sourced to work with `download` and has no URL-length question.

### Alternative 4: Show the JSON in a box to copy by hand, as a fallback
- **Description**: When saving fails, show the text in a text area.
- **Pros**: Works when downloads are blocked by device policy.
- **Cons**: A large text area on a tablet; copying 200 games by hand is error-prone; one more screen state.
- **Rejection Reason**: Owner chose no fallback (2026-12-17). Can be added later without changing `buildExport`.

## Consequences

### Positive
- Export works on every Baseline browser over http, with no new dependency and no host setting.
- The export logic is pure and synchronous, fully testable in Node; only one small adapter touches the browser.
- Files from many devices can share one folder without name clashes and sort by time.

### Negative
- The app cannot tell whether the file was really saved; a blocked or cancelled download looks like success. The mistake-log Edge Case "báo lỗi khi tải xuống bị chặn" is met only for failures the page can see (exceptions).
- A synchronous export of 200 games blocks the page for up to the AC 32 budget (estimate) on the `coach` screen; on a slow tablet it may be longer (unmeasured).
- No copy-by-hand fallback when a device blocks downloads.

## Risks
- **Tablet download behaviour** (NOT SOURCEABLE): where the file lands, whether the user is asked first, and whether iPadOS Safari saves a `blob:` download to Files. Mitigation: manual check on each club device before the first data-collection round (Verification Required).
- **Revoking the URL too early** (NOT SOURCEABLE): mitigated by the 60 s delay; the cost is one object URL held for a minute.
- **Silent failure**: the success line tells the coach to check downloads and retry; exports are repeatable and delete nothing.
- **Result shapes** (resolved 2026-12-18): `GameResult` and `ExternalEvent` are defined in ADR-0004 Key Interfaces; the mapping is in Decision 1. Residual risk: a record written without `by` loses only its `pgn`.
- **Export time** (resolved 2026-12-18): replay at export measured about 1.45 s in Chrome on the PC (spike `prototypes/export-spike/`), so `pgn` is stored at game end and export is metric plus `JSON.stringify`. Cost moved: one `rules.pgn` per game in ai-opponent at game end (a few ms) and about 1-2 KB more per stored game, which counts against `max_games` and the quota (local-storage Open Question, measured on the tablets).
- **Playwright download handling**: how Playwright 1.64.1 reports a download is not covered by `docs/engine-reference/web/`; the integration test is written against the Playwright docs at that time.

## GDD Requirements Addressed

| GDD System | Requirement | How This ADR Addresses It |
|------------|-------------|--------------------------|
| mistake-log.md | Rule 9 (TR-mistake-log-001, export part): one JSON file with schema version, `exportedAt`, `deviceId`, constants, `learnedTimestamps`, games with `pgn`, `droppedGames`, the per-device metric, no verdict | Decision 1 payload; Decision 2 file |
| mistake-log.md | Rule 10: no name or email; data leaves the device only when the user exports; nothing over the network | Implementation Guidelines; `FileSaver` saves locally only |
| mistake-log.md | Edge Cases: storage unavailable → export still works and warns "chưa được lưu lâu dài"; blocked download → error at the export action, data unchanged; export deletes nothing; zero games → valid file | `warnings` / `notPersisted`; `FileSaver` result (exceptions only, see Negative); no writes during export |
| mistake-log.md | AC 27, 28, 32 | Validation Criteria |
| home-navigation.md | Rule 8 and AC 16: "Xuất dữ liệu" on the `coach` screen downloads the JSON; Home has no direct export button; missing mistake-log hides `coach` | Decision 4 |
| local-storage.md | Export carries the store's guarantees (`tabGuard`) and works when storage is unavailable | Decision 1 (`tabGuard`, `warnings`) |

## Performance Implications
- **CPU**: The metric plus one `JSON.stringify` on the export tap (about 1 ms for 470 KB of JSON in the spike); budget ≤ 1000 ms for 200 games on a PC (AC 32). One `rules.pgn` per game runs in ai-opponent at game end, off the tap.
- **Memory**: The text and one Blob of the same size while saving; the Blob URL is released after 60 s.
- **Load Time**: None.
- **Network**: None.

## Migration Plan
No export code exists yet (`src/` holds only the template). Order: acceptance, then the mistake-log epic builds `buildExport`, and the Home epic builds `src/app/file-saver.ts` and the `coach` screen wiring. `architecture.md` follow-ups: mistake-log row (Exposes `buildExport`), home row (`FileSaver` injected), Required ADR list and the TR-mistake-log-001 row.

## Validation Criteria
- **Unit** (`tests/unit/mistake-log/export.test.ts`, fake `wallClock`, fake storage, `makeTuning()`, no `rules` dependency): AC 27 field list; each game's `pgn` is the record's stored string, unchanged; a record without `pgn` is exported without the field; every row of the `'not-persisted'` table; `deviceId` taken from `idSource` once at hydrate and the same in two exports; AC 28 zero games, `pending` game, two exports differ only in `exportedAt`; `buildExport` returns synchronously (not a Promise) and makes no storage call; file name matches `^ichess-mistakelog-[a-z0-9]{1,8}-\d{8}-\d{4}\.json$` and uses UTC; text equals `JSON.stringify(payload, null, 2) + '\n'`; `warnings` holds `'not-persisted'` when storage is unavailable or the retry list is not empty, and not otherwise; no verdict, name or email key anywhere in the payload.
- **Unit** (`tests/unit/app/file-saver.test.ts`, hand-written fakes of `document`, the link element and `URL` injected into the saver, since the project has no jsdom or happy-dom, ADR-0009): one link with `download` set to the name, clicked once, removed; revoke scheduled once at 60 s; an exception returns `{ ok: false, reason: 'error' }`; missing `createObjectURL` returns `'unsupported'`.
- **Unit** (`tests/unit/architecture/export-boundary.test.ts`): `createObjectURL`, `revokeObjectURL`, `.download =`, `'download'` (as in `setAttribute('download', ...)`), `showSaveFilePicker`, `navigator.share` appear only in `src/app/file-saver.ts`; `src/feature/mistake-log/` has no match for `\bwindow\b`, `\bdocument\b`, `\bnavigator\b` or `\bBlob\b` (whole identifiers: a substring match would flag the `window_games` constant).
- **Perf** (AC 32): 200 games × 40 learner plies, `buildExport` ≤ 1000 ms on the PC.
- **Integration, `served` project** (planned by ADR-0002, not yet in `playwright.config.ts`): home-navigation AC 16: coach → "Xuất dữ liệu" produces one download whose name matches the pattern and whose content parses with `schemaVersion: 1`.
- **Manual**: Verification Required, on each club device.

## Related
- ADR-0001 §5 (adapters built by `app`), ADR-0004 (`pgn`), ADR-0005 (storage status, `tabGuard`, `IdSource`), ADR-0007 (text keys), ADR-0008 (`mistakeLog` constants), ADR-0010 and ADR-0011 (same injected-adapter pattern; `coach` screen)
- `design/gdd/mistake-log.md` rules 7-10, Edge Cases, AC 27-32, OQ 7
- `design/gdd/home-navigation.md` rule 8, AC 16, Dependencies
