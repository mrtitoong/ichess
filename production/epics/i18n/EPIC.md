# Epic: i18n

> **Layer**: Foundation
> **GDD**: design/gdd/i18n.md
> **Architecture Module**: `i18n` (#13)
> **Status**: Ready
> **Stories**: 6 stories — see the Stories table below

## Overview

Turns string keys into the text the learner sees. Every visible string (lesson text, prompts, habit names, replay questions, button labels, mistake types, results, notices) goes through `t(key, params)`; no system writes display text in code. Each system owns the keys under its prefix (`lesson.*`, `replay.*`, `storage.*`) and their wording; this module owns the key naming rule, per-prefix string files per language, parameter insertion, plural rules (`Intl.PluralRules`), build-time key checks with generated key types, and the missing-key rule at run time (hide the text, never show a raw key). MVP ships Vietnamese only with no language switch, structured so English later needs only new string files. Open point for the stories: which of `app` or `foundation/i18n/generated` imports the non-lesson tables (left to ADR-0007 by ADR-0001).

## Governing ADRs

| ADR | Decision Summary | Engine Risk |
|-----|------------------|-------------|
| ADR-0007: i18n — in-house `t()`, per-prefix string files, generated key types | In-house `t()`, typed keys and `I18nParams`, build-time key checks, DEV vs PROD missing-key behaviour | MEDIUM |
| ADR-0006: Curriculum data format, loading and build-time checks | Vitest `content` project, generated files before every script, lesson key collection | MEDIUM |
| ADR-0001: Layers, event bus and composition root | i18n is a Foundation leaf; data imports only from `app` or `generated/` | MEDIUM |
| ADR-0002: Build, packaging and release | Build scripts the key checks run in | HIGH |

## GDD Requirements

| TR-ID | Requirement | ADR Coverage |
|-------|-------------|--------------|
| TR-i18n-001 | String keys, file format, plural rules, build-time key checks | ADR-0007 ✅ |

## Stories

| # | Story | Type | Status | ADR |
|---|-------|------|--------|-----|
| 001 | createI18n, lookup and parameters | Logic | Ready | ADR-0007, ADR-0001 |
| 002 | Plurals, escapes and plain text | Logic | Ready | ADR-0007 |
| 003 | Missing keys, fallback and the dev marker | Logic | Ready | ADR-0007 |
| 004 | Generated key types and tables | Integration | Ready | ADR-0007, ADR-0001 |
| 005 | String file checks and the content project | Logic | Ready | ADR-0007, ADR-0006 |
| 006 | gen script and the dist marker check | Integration | Ready | ADR-0007, ADR-0006, ADR-0002 |

Owner decisions 2026-12-21: non-lesson `vi` tables are imported by `src/foundation/i18n/generated/tables.generated.ts` (settles the open point above; ADR-0007 amendment proposed); this epic creates the Vitest `content` project and `tools/gen.mjs` first, and the curriculum epic extends them.

GDD ACs outside this epic: AC 6 [UI], AC 11, AC 20 → home-navigation epic; AC 13 and ADR-0007 Validation 6 → curriculum epic; AC 21 → lesson-runner / consequence-replay epics.

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every acceptance criterion of design/gdd/i18n.md verified
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/`
  (a lead sign-off too for Visual/Feel)
