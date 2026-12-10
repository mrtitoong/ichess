# Cross-GDD Review Report

Date: 2026-12-10
GDDs Reviewed: 15 of 15 present
Not read: none (partial-section gaps listed under Coverage)
Focus: full (consistency + design theory + scenario walkthrough)
Systems Covered: chess-rules, stockfish-integration, interactive-board, curriculum, mistake-detection, consequence-replay, lesson-runner, mastery-check, ai-opponent, post-game-analysis, local-storage, mistake-log, i18n, home-navigation, feedback-audio
Prior reviews: gdd-cross-review-2026-12-08.md (FAIL), gdd-cross-review-2026-12-09.md (CONCERNS, since-last-review, 8 of 15)

> Method note: four `game-designer` sub-agents ran in parallel. The GDD set is about 740 KB, too large to paste into prompts as the skill specifies, so each agent got file paths plus section line ranges and read by range. Phase 2 was split by outbound references: agent A covered chess-rules, stockfish-integration, interactive-board, curriculum, mistake-detection, consequence-replay, lesson-runner and mastery-check; agent B covered ai-opponent, post-game-analysis, local-storage, mistake-log, i18n, home-navigation and feedback-audio. Every contract between two GDDs was therefore checked from at least one side. Phase 3 and Phase 4 each had their own agent. Key findings (P2A-01, P2B-01, P2B-04, P4-01, P4-04, P4-13) were re-verified against GDD text in the main session. P2B-03 was downgraded from Warning to Info: `play` never returns `illegal-engine-move`, because it falls back to the next legal candidate (stockfish-integration line 290, AC 21).

---

## Consistency Issues

### Blocking
None. The fixes for C-01 to C-06, C-10, C-11 and C-12 still hold on both sides; none has regressed. C-09 has partly regressed (P2B-07).

### Warnings

⚠️ **P2A-01 — mistake-detection promises Post-game analysis a filtered output that does not exist**
- `mistake-detection.md` Core Rule 12 (lines 195–197): "Phân tích sau ván nhận các lỗi không bị ẩn kèm chủ đề; Nhật ký lỗi nhận đủ…"
- The same promise appears in its Dependencies table (line 477) and in AC 12 (line 581).
- `ai-opponent.md` Core Rule 11 sends one `scan-finished` payload to every receiver. `post-game-analysis.md` Rule 3 filters that payload itself. PGA Rule 8 also needs the unfiltered data, for "x of n moves analysed" and the `unassessed` count.
- Options:
  - (a) Reword mistake-detection: both consumers get the full result and each filters it.
  - (b) Name the filtered output separately and add `unassessedCount` and n to it.

⚠️ **P2B-01 — A retried move can still be in the final move list**
- `ai-opponent.md` Edge Cases, line 292: if the learner retries and then plays the same move again, another `flagged` entry is added.
- The same file, lines 301–302, says "Mục `retried = true` không trùng vì nước đó không còn trong chuỗi cuối". That is false in this case.
- `post-game-analysis.md` Rule 12 turns every `retried = true` entry into a "đã sửa" line. The move then shows twice: once as a mistake from the scan, and once as "đã sửa".
- mistake-log is not affected: it de-duplicates by (`ply`, `m`).
- Options:
  - (a) PGA skips `retried` entries whose `m` equals `moves[ply]`.
  - (b) ai-opponent redefines `retried` and fixes lines 301–302.

⚠️ **P2B-02 — `nothing-to-show` and `unavailable` mean different things in two GDDs**
- In `consequence-replay.md` (lines 271–283) they are end reasons: the session opened, then ended, with `shown = false`.
- `post-game-analysis.md` Rule 7 (lines 86–88) treats them as "không mở được".
- Rule 13 (lines 120–121) leaves undefined whether `replay-opened` is sent when `shown = false`. That event feeds mistake-log `engagement`.

⚠️ **P2B-04 — An i18n key breaks the key format** *(30-second edit)*
- `local-storage.md` line 246 and `i18n.md` line 110 both use `storage.otherTab.message`.
- `i18n.md` Rule 1 allows lowercase only, and AC 17 fails the build on an uppercase key. So i18n AC 17 and local-storage AC 21 cannot both pass.
- Fix: rename to `storage.other-tab.message` in both files.

⚠️ **P2B-05 — local-storage contradicts i18n on missing text** *(30-second edit)*
- `local-storage.md` Dependencies, line 207, "Thiếu thì" column: "Hiện chữ tiếng Việt mặc định".
- `i18n.md` Rule 6: production returns an empty string and the caller hides the element.
- Fix: align the local-storage cell with i18n Rule 6.

⚠️ **P2B-06 — The persistence result is said to be exported, but nothing carries it**
- `local-storage.md` Rule 9 (lines 89–90), Edge Cases line 188 and Interactions line 130 all say the persistent-storage result is "xuất kèm".
- `mistake-log.md` Rule 9 and AC 27 list the export fields, and none of them is this result.
- `status()` returns only the store state.
- Options:
  - (a) Expose the result (for example in `status()`) and add an export field.
  - (b) Drop "xuất kèm".

⚠️ **P2B-07 — Home's dependency on local-storage is hard in one place, soft in another** *(partial regression of C-09)*
- `home-navigation.md`: the Quick reference (line 17) lists it as a hard dependency; the Dependencies table (line 188) says "Mềm".
- systems-index row #14 has no "(mềm)".
- Home Rule 1 waits for the store to open, which behaves like a hard dependency.
- Fix: pick one and align all three places.

### Info
- **P2A-02** systems-index row #6 lacks the soft i18n edge. Row #7 lacks i18n (hard) and Kiểm tra thành thạo (soft, `check-graded`).
- **P2A-03** Stale Cross-References and wording:
  - `chess-rules.md` line 388: index "thiếu…".
  - `lesson-runner.md` line 428: "chế độ `select` sẽ thêm".
  - `mastery-check.md` line 376: cites mistake-log Rule 11; `learnedTimestamps` is in Rule 5.
  - `curriculum.md` lines 513–515 point to an OQ that is already resolved; lines 552–553 say "Khi viết từng GDD còn lại…".
  - `stockfish-integration.md` lines 310–312 give post-game `evaluate` as an example, but PGA never calls the engine.
- **P2A-04** In `lesson-runner.md` Rule 5, `moves` start at the exercise FEN. Stockfish Rule 2 says `moves` start at the last capture or pawn move. Nothing breaks.
- **P2A-05** `interactive-board.md` Rule 1 mode enum lists `play`/`view` but not `select`.
- **P2A-06** PGA lists lesson-runner as a soft dependent, but the link goes through Home. PGA acknowledges this at lines 253–254.
- **P2A-07** mistake-detection Rule 10.4 says it returns results "cho … Xem hậu quả". consequence-replay says the caller passes them in.
- **P2B-03** (downgraded) ai-opponent Rule 12 does not handle `invalid-fen` from `play`. ai-opponent builds the FEN through Luật cờ, so this is near-unreachable. A catch-all rule would close it.
- **P2B-08** Cross-References tables are missing rows:
  - local-storage has no row for feedback-audio, home-navigation or i18n.
  - home-navigation has no row for feedback-audio.
- **P2B-09** `feedback-audio.md` Overview (line 22) still says `move-played`; the event is `move-landed`. `interactive-board.md` line 48 still gives the old reason for `move-played`.
- **P2B-10** `feedback-audio.md` line 142 says "kho `degraded` / `failed`". `failed` is a return value of `put`, not a store state.
- **P2B-11** `home-navigation.md` lines 206–207 cite feedback-audio "quy tắc 7"; the silent-Home rule is Rule 6.
- **P2B-12** The Status header (line 3) is stale in local-storage, i18n, home-navigation, feedback-audio ("pending /design-review") and mistake-log ("chưa rà soát"). systems-index says all are Approved.
- **P2B-13** mistake-log OQ 5 partly relies on PGA OQ 4, which has been answered.
- **P2B-14** The mistake-log metric counts every theme in `themes`; PGA links lessons by `primary` only. Confirm this measurement choice is intended.
- **P2B-15** mistake-detection's wording says PGA receives only non-hidden mistakes. Same root as P2A-01.
- **P2B-16** The PGN `Result` header is undefined for `resign`, `abandoned` and `aborted` games. mistake-log allows `pgn` to be omitted.
- **P2B-17** `home-navigation.md` Rule 10 mentions a "nút rời đi" on the game result screen. ai-opponent's UI does not list one.
- **P2B-18** No GDD among the play-loop set uses the `result.reason.*` key family any more; i18n Rule 7d may warn that it is unused. `chess-rules.md` line 370 still cites it. Either name a user of the prefix or retire it.
- **Known, still open:** C-13; C-15 (the `mates` / `pv_before` / `pv_after` field names).

---

## Game Design Issues

### Blocking
None. Every system serves at least one pillar, and no system violates an anti-pillar: no scores, streaks, random rewards, engine scores, timers, or red or a sound for losing.

### Warnings

⚠️ **P3-01 — The weakest bot and the coach together stop the game with no limit** (NEW)
- `stockfish-integration.md` level table, line 257: `beginner-1` is built to hang pieces (blunderChance 0.50, N 12).
- `mistake-detection.md` F5: every missed capture of a minor piece or larger is flagged `missed-capture`, and in a coached game each flag stops the game.
- `ai-opponent.md` Rule 1 lets the learner pick any level freely; Rule 6 puts no limit on replay sessions per game.
- A learner who has just finished lesson 1 can be stopped many times in one game, including for themes not taught yet. This works against the concept's own risk "trẻ nhỏ thấy bị phạt" (game-concept line 230).
- Partly tracked as a playtest question (ai-opponent OQ 6, OQ 11), but not as an interaction between systems.
- Options:
  - (a) Cap coach stops per game or per theme and leave the rest to post-game.
  - (b) In coached mode, stop only for themes whose lesson is open.
  - (c) Lower `beginner-1` blunders, or bias them away from free captures.
  - (d) Accept and measure stops per game by level in the playtest.

⚠️ **P3-02 — A `play-to-goal` check question makes the check partly luck** (NEW)
- No rule keeps `play-to-goal` out of `checkExercises` (`curriculum.md` Rule 8 line 202, Formulas 3).
- The bot is random (stockfish-integration F3).
- With 3–4 gradable questions, every question must be correct (mastery-check F1), so a lucky or unlucky bot move can decide the verdict, and each retake re-rolls the bot.
- Options:
  - (a) Build rule: no `play-to-goal` in checks.
  - (b) A fixed rng seed for each check question.
  - (c) A deterministic bot level for checks.
  - (d) Accept and record it in mastery OQ 1/2.

⚠️ **P3-06 — Retries make post-game analysis longer and more punitive-looking** (NEW)
- `post-game-analysis.md` Rule 12 (lines 107–115): every retry is its own "đã sửa" line and counts toward the block total, even a retry that was itself a mistake.
- Four retries give four lines. The more a learner uses the coach, the longer the analysis gets.
- This conflicts with the GDD's own rule "Số lỗi trình bày như điểm trừ" (not allowed, line 264).
- Options:
  - (a) One line per ply showing the final outcome.
  - (b) Label intermediate retries "đã thử lại".
  - (c) Keep as designed.

⚠️ **Known items still true:**
- D-02: abandoning a check to probe answers. Accepted for MVP. P4-03 adds that the probe costs nothing at all.
- D-03: the check reveals which answers were wrong. Also, `feedback.correct` plays after each correct check answer (`feedback-audio.md` Rule 5, line 71).
- D-07: Thử lại after a replay that showed the answer.
- D-08: legal-move dots in real play.
- D-09: attention budget after a wrong lesson move. The habit name appears twice, and Xong / Thử lại lead to the same place.
- D-11 and D-12 also remain.
- Not re-evaluated: D-04, D-10, D-13, D-14.

### Info
- **P3-07** `ai-opponent.md` Overview (line 24) still promises the coach "gọi tên lỗi và chỉ đường về bài học" in-game. The lesson link exists only in post-game. This is a leftover of D-01.
- **P3-08** The lesson path is the dominant loop, and no other system competes with it. Nothing supports the concept's "chuyển từ có thầy kèm sang đấu thật" (game-concept line 67). Acceptable for MVP; revisit with the mastery map or Elo.
- **P3-12** The check summary shows fractions ("Đúng 2/4 — cần 4/4"). This is score-like but neutral; leave it to the UX playtest.

---

## Cross-System Scenario Issues

Scenarios walked: 5
1. First session end to end: open, Home, practice (correct and wrong, replay), practice-complete, check (pass and fail), unlock, Home.
2. Mistake measurement chain: lesson learned, 5+ games, scan, mistake-log windows, export.
3. Engine trouble across lesson, coached game, scan and Home.
4. Interruption: reload, tab close, second tab, save failure.
5. Analysis → lesson → back, with audio and missing i18n keys.

### Blockers
None.

### Warnings

⚠️ **P4-01 — Scenario 1: mixed messages after a failed check** (mastery-check, lesson-runner, home-navigation)
- The fail summary says "Luyện lại rồi thử lại nhé".
- `home-navigation.md` Rule 3 sets `lastActivity = lesson` on `check-complete`, so Rule 4.2 makes the Home primary button "Thử một ván có thầy kèm".
- Options:
  - (a) Set `lesson` only on `practice-complete` and on a passed check.
  - (b) Add a "Luyện lại: X" primary after a fail.
  - (c) Change the fail wording.

⚠️ **P4-04 — Scenario 2: leaving the result screen during a scan drops the game from the metric** (ai-opponent, mistake-log, home-navigation; remainder of S-07)
- `ai-opponent.md` Rule 10: leaving while `scanning` cancels the scan without asking. mistake-log Rule 3 then keeps the `cancelled` entry out of the measurement windows.
- `home-navigation.md` Edge Cases (lines 151–152) and AC 9 describe Home showing while a scan is still running. That state is effectively unreachable.
- Options:
  - (a) Let the scan keep running in the background.
  - (b) Ask for confirmation before leaving.
  - (c) Accept, and rewrite the Home edge case and AC 9.

⚠️ **P4-05 — Scenario 2: the before and after windows mix coached and real-play games** (known D-05, new detail)
- Home Rule 4.2 sends the learner into a coached game after every lesson, so the after-window leans toward coached games.
- In a coached game, a retry undoes the mistake and changes the rest of the game, which can inflate R.
- Options:
  - (a) Compute pairs per mode.
  - (b) Count only one mode.
  - (c) Document the bias next to the "no control group" note.

⚠️ **P4-07 — Scenario 3: an engine crash the engine recovers from still ends the game** (stockfish-integration, ai-opponent, lesson-runner)
- Stockfish restarts once and keeps queued requests (Edge Cases lines 284–286).
- ai-opponent Rule 12 aborts the game on any `engine-unavailable`, and lesson-runner Rule 9 marks the exercise `unavailable`.
- Options:
  - (a) A distinct error for a recoverable crash.
  - (b) Callers retry `play` once.
  - (c) Accept, since crashes are rare.

⚠️ **P4-08 — Scenario 3: with the engine failed, the Home primary button leads to a check that cannot be graded** (home-navigation, mastery-check; known S-16)
- With the engine `failed`, Home skips Rule 4.2 and falls to Rule 4.3, which picks "Làm bài kiểm tra". The check comes out `ungraded` again whenever it has 3 or more `play-to-goal` items.

⚠️ **P4-10 — Scenario 4: the save warning can clear while a record is still unsaved** (local-storage, mastery-check, mistake-log, home-navigation)
- Callers retry "ở lần đổi kế tiếp" (mastery-check line 253, mistake-log Rule 8).
- One successful write to any other key moves the store from `degraded` to `ready`, which removes the warning.
- Result: lesson A's `passedAt` can be lost on reload, or `firstPracticedAt` can move `t`.
- Options:
  - (a) Callers re-send every unsaved record on each write.
  - (b) The store stays `degraded` until every failed record has been written.

⚠️ **P4-11 — Scenario 4: opening the store has no timeout** (local-storage, home-navigation)
- Home Rule 1 waits until the store opens. local-storage defines no time limit; Game Feel says "chưa có số".
- A hung open leaves the learner on the loading screen forever.
- Options: add an open-timeout knob that falls back to `unavailable`, or record it as an OQ for the ADR. The browser behaviour behind this is NOT SOURCEABLE from `docs/engine-reference/web/`.

⚠️ **P4-13 — Scenario 5: Home has no way to tell Post-game analysis that it refused to open a lesson** (post-game-analysis, home-navigation, mistake-log)
- PGA Edge Cases line 203 shows "Chưa mở được bài này" when the lesson is refused.
- Home Rule 10 only logs the refusal and returns nothing, so that message never has a trigger.
- `lesson-link-opened` is emitted on button press, so mistake-log records an opening that never happened.
- Options:
  - (a) Home returns a result.
  - (b) PGA checks `canPractice` itself before sending.
  - (c) Drop the edge case.

### Info
- **P4-02** After the learner leaves the practice summary, the check never becomes the Home primary button. mastery-check UI says this is intended.
- **P4-03** Abandon-and-retake on the check costs nothing. Known D-02, accepted for MVP; add it to the playtest watch list.
- **P4-06** The `unassessedCount = 0` eligibility rule may thin the dataset on weak tablets. Track the eligible-game rate in the pilot.
- **P4-09** Engine-failure wording is split across five systems. There is no contradiction, but one owner would keep the tone consistent.
- **P4-12** A tab blocked by `other-tab` still loads Stockfish.
- **P4-14** Missing lesson-name keys are handled differently: Home shows "Bài ‹n›", PGA and the runner hide the text, and local-storage line 207 shows default text (see P2B-05).
- **P4-15** `feedback-audio.md` Rule 6 "Luôn im lặng" for a wrong move is easy to misread: move sounds still play. Reword it as "no `feedback.*` tone".
- **S-08** (unchanged): a mistake dismissed in-game can be overruled by the scan.

---

## GDDs Flagged for Revision

| GDD | Reason | Type | Priority |
|-----|--------|------|----------|
| mistake-detection.md | P2A-01 filtered output promised to PGA | Consistency | Warning |
| post-game-analysis.md | P2B-01, P2B-02, P4-13; P3-06 retry lines | Consistency / Design | Warning |
| ai-opponent.md | P2B-01 (lines 301–302), P4-04, P4-07; P3-07 Overview wording | Consistency / Scenario | Warning |
| local-storage.md | P2B-04, P2B-05, P2B-06, P4-10, P4-11 | Consistency / Scenario | Warning |
| home-navigation.md | P2B-07, P4-01, P4-04 (Edge Cases + AC 9) | Consistency / Scenario | Warning |
| curriculum.md / mastery-check.md | P3-02 `play-to-goal` in checks | Design Theory | Warning |
| stockfish-integration.md / ai-opponent.md / mistake-detection.md | P3-01 coach stops at `beginner-1` | Design Theory | Warning |

User decision 2026-12-10: systems-index not updated to Needs Revision. All items are warnings, none blocks architecture.

---

## Verdict: CONCERNS

Warnings are present; nothing blocks. All three passes ran and all 15 GDDs were read.

### Coverage (what this run does not establish)
- **Phase 2:**
  - lesson-runner Edge Cases and AC, and mastery-check Edge Cases and AC, were not read by the consistency agents. They were read only partly through the Phase 3 and Phase 4 agents, so some 2f pairs involving them were not checked.
  - chess-rules Edge Cases were only grepped.
  - consequence-replay's reciprocal rows for ai-opponent and post-game-analysis were not re-verified (closed under C-09 on 2026-12-08).
- **Phase 3:**
  - Overview and Game Feel were not read for chess-rules, interactive-board, local-storage, i18n, home-navigation, feedback-audio, or mistake-log Formulas. These are infrastructure systems, so the pillar check is affected less.
  - D-04, D-10, D-13 and D-14 were not re-evaluated.
- **Phase 4:**
  - chess-rules and curriculum were not read directly; the agent relied on what other GDDs say about them.
  - Two steps were not traced: consequence-replay's end-event order in `check` mode, and when feedback-audio reads `muted` during `opening`.

### Recommended before architecture
1. Quick text fixes: P2B-04, P2B-05, P2B-09, P2B-11, P2B-12, P2A-02, P2A-03, P2A-05.
2. Contract wording: P2A-01, P2B-01, P2B-02, P2B-07, P4-13.
3. User design decisions: P3-01, P3-02, P3-06, P4-01, P4-04, P4-10, P4-11. P4-11 can go to the storage ADR as an OQ.

---

### Update 2026-12-10 (same session) — resolutions applied

User approved three changesets. Each edit in the GDDs carries "(cross-review 2026-12-10, <ID>)".

- **Text fixes:** P2B-04 (key renamed to `storage.other-tab.message`), P2B-05, P2B-09 (also `interactive-board.md` line 48), P2B-11, P2B-12 (Status headers → Approved), P2A-02 (index rows #6, #7), P2A-03, P2A-05 (also board Core Rule 2 heading "Ba chế độ").
- **Contract wording:**
  - P2A-01: every consumer gets the full scan result and filters it itself.
  - P2B-01: a retry that repeats the original move is not a "đã sửa" line (PGA AC 30).
  - P2B-02: `replay-opened` is sent only when the session ends with `shown = true`.
  - P2B-07: Home → local-storage is a soft dependency.
  - P4-13: Home returns `opened` / `refused`, and `lesson-link-opened` is sent only on `opened`.
- **Design decisions:**
  - P3-01: `coach_max_stops_per_game` = 3 (provisional; registry entry; ai-opponent AC 35).
  - P3-02: no `play-to-goal` in `checkExercises` (build rule; curriculum AC 55). This also closes D-11 and P4-08.
  - P3-06: one "đã sửa" line per ply.
  - P4-01: `lastActivity = none` after a failed or ungraded check (Home AC 26).
  - P4-04: the scan continues in the background after leaving the result screen; setup's Bắt đầu is locked until it ends.
  - P4-10: callers keep a set of unsaved records and re-send it on each write; the store stays `degraded` until every failed key is rewritten.
  - P4-11: `open_timeout_ms` (provisional 5000; registry entry; local-storage AC 28).

**Still open (not addressed in this pass):**
- Info items P2A-04, P2A-06, P2A-07, P2B-03, P2B-06, P2B-08, P2B-10, P2B-13 to P2B-18, P4-02, P4-03, P4-05 to P4-07, P4-09, P4-12, P4-14, P4-15.
- Known items D-02, D-03, D-07, D-08, D-09, D-12, S-08, C-13, C-15.

Verdict stays **CONCERNS**: the remaining items are warnings and info, and none blocks architecture.
