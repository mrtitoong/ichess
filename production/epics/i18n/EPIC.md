# Epic: i18n

> **Layer**: Foundation
> **GDD**: design/gdd/i18n.md
> **Architecture Module**: `i18n` (#13)
> **Status**: Ready
> **Stories**: Not yet created — run `/create-stories i18n`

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

## Definition of Done

- Every story implemented, reviewed and closed with `/story-done`
- Every acceptance criterion of design/gdd/i18n.md verified
- Logic and Integration stories have passing tests in the test root
- Visual/Feel and UI stories have retained screenshots in `production/qa/evidence/`
  (a lead sign-off too for Visual/Feel)
