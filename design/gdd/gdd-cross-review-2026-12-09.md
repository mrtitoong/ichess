# Cross-GDD Review Report

Date: 2026-12-09
GDDs Reviewed: 8 of 15 present
Not read: chess-rules, stockfish-integration, interactive-board, curriculum, consequence-replay, mastery-check, local-storage (unchanged since 2026-12-08, not re-read)
Focus: since-last-review (consistency + design theory + scenario walkthrough)
Systems Covered: ai-opponent, mistake-detection, post-game-analysis (changed); feedback-audio, home-navigation, mistake-log, i18n, lesson-runner (declared dependencies)
Prior review: design/gdd/gdd-cross-review-2026-12-08.md (FAIL)

> Method note: no sub-agents were spawned. The skill passes GDD content into the agent prompts, which for this scope is about 250 KB. All three passes ran in the main session.
> Read in full: ai-opponent, mistake-detection, post-game-analysis (read in full during the three /design-review runs of this session).
> Read selectively (grep and ranges, contracts and dependency rows only): home-navigation, mistake-log, feedback-audio, i18n, lesson-runner.
> What this does not establish: pairwise consistency among the five selectively-read GDDs, and anything unrelated to the three changed files.

---

## Consistency Issues

### Blocking
None. The 2026-12-08 blockers are closed on both sides of each contract:
- C-01 `takeBack` only resets, `beginTurn` starts the pre-analysis: mistake-detection Core Rule 10 and AC 38 agree with ai-opponent Core Rule 7(d) and AC 12.
- C-02 rejected `coached-move` request: ai-opponent Core Rule 6 treats it as `dismissed`; AC 31.
- C-04 game ended by the learner's own move: ai-opponent Core Rule 11 waits for the `submitMove` result; AC 32 agrees with mistake-detection AC 37.

### Warnings
- N-01 post-game-analysis vs home-navigation, return path from a lesson (remainder of S-10). Home Core Rule 10 sends every exit from a lesson session to the Home screen and the learner re-enters the analysis through the secondary link "Xem lại ván vừa rồi". post-game-analysis Game Feel and Core Rule 6 say "Quay lại từ bài học về đúng danh sách đã xem". The end state is the same (the list is rebuilt from memory) but it is two taps, not one. Wording only; no AC covers the path.
- Warnings from 2026-12-08 closed in commit a2ca790 and spot-checked by grep: C-03, C-05, C-06, C-07, C-08, C-09 (curriculum, Home, feedback-audio rows; systems-index soft edges #5, #9, #10), C-10, C-11, C-14.

### Info
- C-13 and C-15 from 2026-12-08 are untouched and unrelated to this run's changes.
- Found and fixed in this session: while applying a recommendation from the /design-review of mistake-detection, a rule was added to Core Rule 12 saying that if the `result` passed to `scanGame` differs from the replayed result, the replayed result is used and `scan-result-mismatch` is logged. That is wrong: `result` can be `resign`, `abandoned` or `aborted`, which replaying the moves cannot reproduce, so every resigned or abandoned game would be flagged and its real result overwritten. Core Rule 12 now says `result` is passed through unchanged and never compared. The mistake-detection review log carries a correction note.

---

## Game Design Issues

### Blocking
None. D-01 (retried coached mistakes never reach a lesson) is closed: post-game-analysis Core Rule 12 lists "đã sửa" lines inside the topic block with the lesson link, mistake-log counts `flagged` entries with `retried = true`, AC 28.

### Warnings
- D-02 to D-11 from 2026-12-08 are unchanged. They belong to consequence-replay, lesson-runner, mastery-check, local-storage and Home, none of which changed, and were not re-evaluated. D-02 stays accepted for MVP.
- Pillars are defined in `design/gdd/game-concept.md` (no separate game-pillars.md). The three changed GDDs align with Pillars 1, 2 and 5 and violate no anti-pillar: no scores, no red for loss or abandoned, no sound for loss.
- New material in this cycle (ai-opponent AC 34 preset mode, "đã sửa" lines, post-game-analysis Core Rule 13 events) adds no competing progression loop.

---

## Cross-System Scenario Issues

Scenarios walked: 2
1. Coached game: hang a piece, replay, retry or dismiss, bot moves, learner mates, scan, analysis, lesson link
2. Resign while `checking`, scan of the game

### Blockers
None. S-06 (coach stopped the game, analysis says no mistakes) is gone because of D-01. S-07 ("Xem phân tích" during `scanning`) is gone because of the lock in ai-opponent and Core Rule 2 of post-game-analysis.

### Warnings
- S-08 (a mistake dismissed in-game can be overruled by the scan) is unchanged.
- N-01 appears again in scenario 1, at the step returning from the lesson.

### Info
- Scenario 2 is where the `result` defect above was found.

---

## GDDs Flagged for Revision

| GDD | Reason | Type | Priority |
|-----|--------|------|----------|
| post-game-analysis.md | N-01: "quay lại từ bài học về danh sách" disagrees with Home (exits go to the Home screen) | Consistency (wording) | Warning |

User decision: not marked Needs Revision in systems-index (wording only, does not block architecture).

---

## Verdict: CONCERNS

Warnings present, nothing blocking. Scope: since-last-review, 8 of 15 GDDs, no sub-agents. This establishes that the changes after the 2026-12-08 review broke no contract; it does not establish that all 15 GDDs are consistent with each other.

### Recommended before architecture
1. Fix N-01 wording in post-game-analysis (Game Feel and Core Rule 6), or state in Home that a lesson opened from the analysis returns to it.
2. Optionally run a full `/review-all-gdds` once in a fresh session before `/create-architecture`, since this run did not re-read seven GDDs.

### Update 2026-12-09 (same session)
N-01 fixed: post-game-analysis Core Rule 6 and Game Feel now say a lesson opened from the analysis exits to the Home screen and the learner re-enters through "Xem lại ván vừa rồi" (two taps). Verdict stays CONCERNS only because of the reduced scope (8 of 15 GDDs, no sub-agents); no open warning remains from this run.
