# Review Log — i18n (`design/gdd/i18n.md`)

## Review — 2026-12-08 — Verdict: APPROVED
Review mode: lean · Workflow: standard
Scope signal: M
Specialists: none (lean)
Blocking items: 0 | Recommended: 3
Summary: First review. Structure complete (5/5 required at standard; Formulas not required, plural rules are ADR language data; Player Fantasy and Tuning Knobs advisory, absent). No registry entries for this system. All 11 declared dependents mention i18n with matching strength. Contract (t(key, params), lookup order, prod/dev missing-key split, build checks with closed dynamic families) is implementable; the gap is cross-doc ownership of `result.reason.` text.
Prior verdict resolved: First review
Findings:
- [RECOMMENDED] Interactions (prefix table): `result.reason.` text has no owner — i18n says end-game screen, chess-rules.md:365 says i18n + end-game screen, ai-opponent silent; name ai-opponent (text) and Luật cờ (code list)
- [RECOMMENDED] Interactions (prefix table): topic-catalogue key form unspecified ("khóa danh mục chủ đề"); pin with curriculum rule 3
- [RECOMMENDED] Open Questions 6: `mistake.` already used as owned (mistake-detection AC 40); confirm it and close `analysis.`, `mistakelog.` where possible
- [NICE] Visual/Audio, Game Feel, UI Requirements: identical paragraph repeated three times
- [NICE] Core Rule 4: no thousands separator — revisit when English lands (OQ 5)
Reviewed-Content-Hash: design/gdd/i18n.md eb06c5af212e9351120e3eae61866a455273bb4d
Reviewed-Content-Hash: design/registry/entities.yaml 2626bb74d7f130f81c272c1abef4946b25d6c43e
Reviewed-Content-Hash: .claude/skills/design-review/SKILL.md 4dcc8b81162613c757144532f1b72708ab3ba27f
Reviewed-Content-Hash: design/gdd/chess-rules.md 6389bba3926eaa33d2035001456c75ae099e82a4
Reviewed-Content-Hash: design/gdd/mistake-detection.md 9169d4fa9ad8e0ece9da51988e48062ab2f1d361
Reviewed-Content-Hash: design/gdd/curriculum.md d3f183e8d1275a521a980a6019c64e859f189147
Reviewed-Content-Hash: design/gdd/home-navigation.md c8f0b3a859ca5571b57390fb926f35faf551239e
Reviewed-Content-Hash: design/gdd/ai-opponent.md ae09ceedf2351773d6699b995877534ab665f93d
Reviewed-Content-Hash: design/gdd/lesson-runner.md 5cc8f353bdb8b3a998e2ee2b6cd47b24614677b9
Reviewed-Content-Hash: design/gdd/consequence-replay.md 47bad768d03436449baf7f96098534c57e5f9512
Reviewed-Content-Hash: design/gdd/interactive-board.md e4db6d79f8ad61da358c17eebf35b821a5281e92
Reviewed-Content-Hash: design/gdd/mastery-check.md 5265b54898f2ca7b7ca53a202308e0c660ad6585
