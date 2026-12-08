# Cross-GDD Review Report

Date: 2026-12-08
GDDs Reviewed: 15 of 15 present
Not read: none (chess-rules, interactive-board, i18n were read lightly by the design-theory pass; the consistency pass covered them)
Focus: full (consistency + design theory + scenario walkthrough)
Systems Covered: chess-rules, stockfish-integration, interactive-board, curriculum, mistake-detection, consequence-replay, lesson-runner, mastery-check, ai-opponent, post-game-analysis, local-storage, mistake-log, i18n, home-navigation, feedback-audio

> Method note: the skill specifies `game-designer` sub-agents; that agent preloads the
> `balance-check` skill, whose shell command needs approval, so both first spawns failed.
> Phases 2 and 3–4 ran on read-only `general-purpose` agents with the game-designer brief;
> the agents read the GDDs by section themselves (≈715 KB total). Blocking items were
> spot-checked in the main session.

---

## Consistency Issues

### Blocking (must resolve before architecture begins)

🔴 **C-01 — `takeBack` vs `beginTurn`: who starts the new pre-analysis**
- `mistake-detection.md` Edge Cases "Vòng đời", States footer, AC 38: `takeBack` itself starts `pre-analysing` for the new position.
- `ai-opponent.md` Core Rule 5 ("kể cả… sau `takeBack`"), Rule 7(b)→(d), AC 12: caller calls `beginTurn` again after `takeBack`.
- mistake-detection Core Rule 2 forbids a second request from the same owner while one is pending; its state table has no transition for `beginTurn` in `pre-analysing`. Tracked only as ai-opponent OQ 14.
- Options: (a) `takeBack` only resets, `beginTurn` starts (edit mistake-detection Vòng đời / States / AC 38); (b) `takeBack` starts (drop ai-opponent 7(d), edit AC 12); (c) keep both, `beginTurn` in `pre-analysing` for the same FEN is a no-op.

🔴 **C-02 — ai-opponent has no path for a rejected `coached-move` request**
- `consequence-replay.md` Core Rules 2, 8, 11: a rejected request creates no session and emits no end event.
- `ai-opponent.md` Core Rule 6 / States `replaying`: exits only on `retry-requested`, `dismissed`, or leaving; the bot is held → stuck game.
- `lesson-runner.md` (Edge Cases, AC 22) and `post-game-analysis.md` (Rule 7) both define the rejection path.
- Options: (a) ai-opponent treats rejection like `dismissed` (log; decide whether to write `flagged`; release bot); (b) consequence-replay emits a synthetic end event (contradicts its Rule 8).

🔴 **C-04 — Game ends on the learner's own move: cancel the check or wait for it**
- `ai-opponent.md` Core Rule 11 first step: "Hủy mọi yêu cầu `play` và kiểm tra đang chờ".
- `mistake-detection.md` States footer, Core Rule 10, AC 37: the learner's game-ending move runs `checking → reported` and has a result before the scan; `ai-opponent.md` AC 11 assumes the `submitMove` result arrives.
- Options: (a) ai-opponent waits for the pending `submitMove` result before `game-ended` / `scanGame`; (b) mistake-detection drops the exception and the scan re-checks that move.

### Warnings

⚠️ **C-03 — Board hand-back after a replay session.** `consequence-replay.md` Rule 8 closes the `view` session; reopening `play` is the caller's job. `ai-opponent.md` never reopens (Rule 7(c) only `setGame`; the `dismissed` path calls `applyExternalMove` with no board session). `lesson-runner.md` Rule 7 "mở lại bàn ở `play` (`setGame`)" is ambiguous; `interactive-board.md` Rule 10 defines `setGame` for `play` only. Options: callers open a new `play` session explicitly, or the board defines `setGame` as implicit reopen.

⚠️ **C-05 — post-game-analysis never emits the events mistake-log expects.** `mistake-log.md` Rule 6, Interactions, AC 23, OQ 11 expect `lesson-link-opened` / `replay-opened` with `gameId`; `post-game-analysis.md` has no emit rule, says "Không phụ thuộc: … Nhật ký lỗi", and its record omits `gameId`. Options: PGA adds emits + `gameId` + soft dependent row; or mistake-log drops `engagement` from MVP.

⚠️ **C-06 — Home consumes events ai-opponent does not address to it.** `home-navigation.md` Rule 3 (`game-ended`), Edge Cases / AC 9 (`scan-finished`); `ai-opponent.md` Rule 11 sends both only to PGA and mistake-log. Options: add Home as a consumer, or Home derives "analysis ready" from PGA.

⚠️ **C-07 — OQs answered elsewhere, still open in owner docs.** stockfish-integration OQ 9; consequence-replay OQ 3, 4, 8, 14, 15, 20; mistake-detection OQ 6 (its Game Feel still cites it); interactive-board OQ 10 (partly), 11, 13. Text-only fix: mark answered with pointers.

⚠️ **C-08 — Stale "chưa có GDD" / "tạm" labels.** stockfish-integration l.141, 146; interactive-board l.83, 86, 212; consequence-replay l.343–347; post-game-analysis l.121, 123, 226; mistake-log l.43, 138, 380; home-navigation l.128.

⚠️ **C-09 — Dependency asymmetries.** Home ↔ local-storage labelled Cứng vs Mềm; `home-navigation.md` "Hệ phụ thuộc vào hệ này: không có ở MVP" while feedback-audio, PGA, local-storage, mistake-log depend on it; `curriculum.md` lacks mistake-log and Home rows; `chess-rules.md` lacks lesson-runner and PGA rows and takeback in its ai-opponent row; `feedback-audio.md` "không có" dependents vs ai-opponent's soft row; `local-storage.md` omits `settings` in Overview / Interactions / dependents; `stockfish-integration.md` ai-opponent row omits owner, level list, engine state; systems-index missing soft edges #5→i18n, #9→Âm thanh phản hồi, #10→Home.

⚠️ **C-10 — i18n end-reason ownership.** `i18n.md` `result.reason.` is a closed list of Luật cờ codes; `ai-opponent.md` UI Requirements claims end-reason text including `abandoned` / `aborted` (not Luật cờ codes → fails i18n AC 14). Prefixes `mistake.`, `game.`, `analysis.`, `mistakelog.` still *(đề xuất)* (i18n OQ 6). Options: ai-opponent owns `game.result.*`; or Luật cờ codes gain `abandoned` / `aborted`.

⚠️ **C-11 — Scan-progress consumer.** `mistake-detection.md` Game Feel / UI Requirements give i/n "cho Phân tích sau ván"; ai-opponent shows it (`scanning`).

⚠️ **C-12 — Orientation between lesson exercises.** `lesson-runner.md` Rule 4 / AC 3 per-exercise; `interactive-board.md` Rules 1, 13 only at session open; no matching board OQ. Workaround in lesson-runner (new board session per exercise).

### Info
- **C-13** Storage namespaces consistent (`mastery`/`lessonId`, `mistakelog`/`gameId`, `settings`/`audio`); feedback-audio declares no schema version for `settings`; a `read-only` `settings` would trigger local-storage's progress-loss warning.
- **C-14** `mistake-detection.md` Vòng đời still says "xin thua hoặc hết giờ"; `feedback-audio.md` "Bàn chuyển `instant`" wording.
- **C-15** Ply index base stated only in `mistake-log.md` F1; `result` field names differ (`pv_before`/`pv_after`/`mates` vs "`b` kèm PV / `r` kèm PV"); PGA OQ 3 (`themes` element for `primary`) derivable from mistake-detection Rule 7.

---

## Game Design Issues

### Blocking

🔴 **D-01 — Retried coached mistakes never reach a lesson (Pillar 2)**
- `ai-opponent.md` Overview: replay "chỉ đường về bài học"; no system does: consequence-replay returns `themes` but ai-opponent does not use them, and `post-game-analysis.md` Rule 1 does not use `flagged`; a retried move is not in the final move list.
- Result: after the coach stopped the game several times, post-game can show "Không tìm thấy lỗi nào…" (S-06). PGA OQ 4 tracks a "bạn đã tự sửa" group, deferred to playtest.
- Options: (a) PGA lists `flagged` `retried = true` as "đã sửa"; (b) replay shows mistake name + lesson; (c) remove the promise from ai-opponent Overview and accept the gap.

### Warnings
- ⚠️ **D-02 — Abandoning a check probes answers without practising.** `lesson-runner.md` Rule 11 (leave → `abandoned`), `mastery-check.md` Rule 6 (`abandoned` ignored, `checkReady` kept), per-question "Đúng"/"Chưa đúng". **Decision 2026-12-08: Warning, accepted for MVP (club coach supervises), like the existing skip-all exploit; track in mastery-check OQ 2.**
- ⚠️ **D-03 — Revealing wrong check answers.** `mastery-check.md` UI "Không liệt kê câu sai" vs `lesson-runner.md` per-question result during the check and on the summary.
- ⚠️ **D-04 — Shared club tablet merges learners** (unlocks inherited, metric windows mixed; `mistake-log.md` F4 counts one device as one learner). local-storage OQ 1; at minimum a club protocol rule.
- ⚠️ **D-05 — Metric baseline.** Home main button sends learners to the next lesson before 5 games, so most themes have no before-window; free bot level biases `missed-capture` counts; windows mix coached and real-play.
- ⚠️ **D-06 — Most common mistake links to a locked lesson.** `hanging-piece` → `defend-piece`, last lesson of Bậc 1.
- ⚠️ **D-07 — Replay shows the answer then offers Thử lại** for `missed-capture` / `missed-mate-in-1` (`consequence-replay.md` Rule 3) — tension with Pillar 4 and the "best move" anti-pillar.
- ⚠️ **D-08 — Real play shows legal-move dots** (`ai-opponent.md` Rule 3) — leaks pins / attacked squares (Pillar 5).
- ⚠️ **D-09 — Attention budget after a wrong lesson move**: ~4 information areas, ~8 buttons for young children; habit text shown twice; Thử lại only at the last frame.
- ⚠️ **D-10 — Concept promises "thấy mình tiến bộ từng tuần"**; MVP shows no progress signal beyond lesson ticks (`mistake-log.md` Rule 7).
- ⚠️ **D-11 — Check difficulty shifts when the engine is down** (5 → 4/4; 3 → `ungraded`); no build rule requiring ≥ 3 engine-free check questions.

### Info
- **D-12** Coached bot worst case 4550 ms vs 1500 ms real play; lessons' `play-to-goal` has no `bot_min_think_ms`.
- **D-13** Placement test is Full Vision; acceptable for MVP; note in playtest protocol.
- **D-14** After practice, Home suggests a coached game before the check.

---

## Cross-System Scenario Issues

Scenarios walked: 4
1. Lesson find-move mistake → replay → retry → practice-complete → check → unlock
2. Coached game: hang a piece → replay → retry/dismiss → bot → learner mates → scan → post-game → lesson link
3. Real-play game ended by resign vs closing the tab
4. Engine fails mid-session on a shared club tablet with storage blocked

### Blockers
- 🔴 **S-07 — Scenario 2 — ai-opponent, post-game-analysis:** "Xem phân tích" during `scanning` undefined: the button is not locked, PGA opens only after `scan-finished`, leaving during `scanning` cancels the scan without confirmation → partial analysis and the game is excluded from the metric.
- 🔴 **S-06 — Scenario 2:** same as D-01 (contradictory messaging: coach stopped the game, post-game says no mistakes).

### Warnings
- ⚠️ **S-02 — Scenario 1:** same as D-02 (accepted as Warning).
- ⚠️ **S-15 — Scenario 4:** no system owns a "tải lại sẽ mất tiến độ" warning when the engine is `failed` and storage `unavailable`.
- ⚠️ **S-01 — Scenario 1:** success chime on `practice-complete` even when every exercise was skipped.
- ⚠️ **S-08 — Scenario 2:** a dismissed in-game mistake can be overruled by the scan.
- ⚠️ **S-10 — Scenario 2:** PGA says returning from a lesson goes back to the analysis list; Home sends every lesson exit to Home.
- ⚠️ **S-12 — Scenario 3:** closing the tab leaves no record while in-app leaving is recorded; rage-quit games vanish from the metric.
- ⚠️ **S-16 — Scenario 4:** a check made `ungraded` by the engine is a dead end until reload, which loses progress.
- ⚠️ **S-17 — Scenario 4:** same as D-04.

### Info
- **S-04** Habit text twice in a wrong lesson move. **S-05** Closing on the final "Đúng" screen loses the practice. **S-11** No indicator during `checking`. **S-13** Resign confirmation undecided. **S-18** Browser clear-on-exit silently loses the 4-week dataset.

---

## GDDs Flagged for Revision

| GDD | Reason | Type | Priority |
|-----|--------|------|----------|
| ai-opponent.md | C-01, C-02, C-04, S-07, D-01 (Overview); also C-03, C-06, C-10 | Consistency | Blocking |
| mistake-detection.md | C-01, C-04; also C-07, C-11, C-14 | Consistency | Blocking |
| post-game-analysis.md | D-01 / S-06, S-07; also C-05, C-08 | Design + Consistency | Blocking |
| consequence-replay.md | C-02 (confirm), C-07, C-08, D-07 | Consistency | Warning |
| lesson-runner.md | C-03, D-03, D-09 | Design | Warning |
| mastery-check.md | D-02 (OQ 2), D-03, D-11 | Design | Warning |
| interactive-board.md | C-03, C-07, C-08, C-12 | Consistency | Warning |
| home-navigation.md | C-06, C-08, C-09, S-10 | Consistency | Warning |
| mistake-log.md | C-05, C-08, D-04, D-05 | Consistency + Design | Warning |
| stockfish-integration, curriculum, chess-rules, local-storage, i18n, feedback-audio | C-07 / C-08 / C-09 / C-10 / C-13; D-11 build rule | Consistency (sync) | Warning |

---

## Verdict: FAIL

The cross-system core is sound — registry values, latency budgets, Stockfish owners, `endGame` reasons, `gameId` / `flagged` records, lesson events, `move-landed`, and the Pillar 5 lock all agree, and no anti-pillar is violated. Four contracts are contradictory or undefined (C-01, C-02, C-04, S-07) and D-01 is a Pillar 2 gap needing a design decision.

### Required actions before re-running
1. Decide and apply C-01, C-02, C-04, S-07 in ai-opponent.md, mistake-detection.md, post-game-analysis.md (and consequence-replay.md for C-02 if option b).
2. Decide D-01 (a / b / c) and apply in post-game-analysis.md and/or ai-opponent.md / consequence-replay.md.
3. One text-only sync pass for C-05…C-12 (no design decisions except C-10 key ownership and the Home ↔ storage label in C-09).
4. Then `/design-review` the three Needs Revision GDDs and re-run `/review-all-gdds` (or `since-last-review`).

## Checks that came out clean
- Registry values everywhere (analysis/play caps 1500, `bot_min_think_ms` 800, `verdict_min_depth` 8 ≤ `analysis_depth` 14, `view_anim_ms` 600 ≤ `ply_delay_ms` 1000, `pass_pct` 80, check 3–5, practice 5–8, piece values).
- Latency budget chain (ai-opponent F1 4550 ms = mistake-detection Game Feel + `play_time_cap_ms`; AC 29 ≤ 4600).
- Stockfish owner names and queue/cancel semantics.
- `endGame` reasons, `scanGame({startFen, moves, learner, result})`, `cancelScan()`.
- `gameId`, record fields, `flagged` shape; `scan-finished` once vs defensive replace.
- `not-allowed-in-real-play` fail-safe gating; lesson-runner always `gameMode = none`.
- `exercise-result`, `practice-complete` / `check-complete` on Tiếp, `abandoned`, synchronous `check-graded`.
- `move-landed` contract; no game-end sound.
- `flagged` vs scan dedupe (scan wins; one count per ply per theme).
- Mastery queries (`L`, `getLessonState`, `learnedTimestamps`, `canPractice` / `canTakeCheck` / `nextLesson`).
- No streaks, ads, random rewards, scores or celebration effects; no sound on mistake / loss / failed check; red reserved for threats; neutral "Chưa đúng".
- One primary loop (lesson → coached game → analysis → lesson); mistake log invisible and non-competing; consistent teacher tone.
