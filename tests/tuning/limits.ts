// FI-005 Tuning validator (story-005, ADR-0008 §4).
//
// The pure build-time checker for `data/tuning/tuning.json`. Lives under
// tests/ and is never imported by src/: there is no runtime validator
// (ADR-0008 Alternative 2). Story 006 wires it into the build.
//
// LIMITS is the only code copy of the GDDs' safe-range columns. Change a range
// or constraint only together with its GDD passage, and add a LIMITS entry or a
// CONSTRAINTS item in the same change as a new tuning key.

/** One validation failure. Every finding is an error; there are no warnings. */
export type Finding = {
  /** Section of `tuning.json`, e.g. `board`; `''` for the top level. */
  section: string;
  /** Key inside the section, e.g. `anim_max_ms`, or `levels[2].depth`; `''` for a whole section. */
  key: string;
  /** Which check failed: `type`, `missing`, `unknown`, `finite`, `int`, `range`, `empty`, `duplicate-name`, or a constraint id. */
  check: string;
  /** Human-readable reason, naming every key involved. */
  message: string;
};

/** Numeric kind of a tuning value. `int` must be an integer; both must be finite. */
export type NumberKind = 'int' | 'float';

/**
 * One static range. `range: 'safe'` copies a GDD safe-range column; `range:
 * 'structural'` marks a key with no sourced range, checked for a structural
 * minimum only and listed in `unsourced`. A missing `min` or `max` means that
 * side is bounded only by a `CONSTRAINTS` item (or not at all).
 *
 * @example
 * const e = LIMITS.find((l) => l.key === 'pass_pct');
 * // { section: 'mastery', key: 'pass_pct', kind: 'int', min: 51, max: 100, range: 'safe', source: '...' }
 */
export type LimitEntry = {
  readonly section: string;
  readonly key: string;
  readonly kind: NumberKind;
  readonly min?: number;
  readonly max?: number;
  readonly range: 'safe' | 'structural';
  /** GDD (or ADR) heading the range is copied from. */
  readonly source: string;
};

/** A key reference used by constraints: `section.key`. */
export type KeyRef = { readonly section: string; readonly key: string };

/**
 * One cross-key build constraint. `keys[0]` is the key a finding is reported
 * against; the message names every key in `keys` with its value.
 *
 * @example
 * const c = CONSTRAINTS.find((x) => x.id === 'lock-lt-open')!;
 * c.holds((ref) => (ref.key === 'lock_wait_ms' ? 1500 : 5000)); // true
 */
export type Constraint = {
  readonly id: string;
  readonly keys: readonly KeyRef[];
  /** The rule as text, e.g. `storage.lock_wait_ms < storage.open_timeout_ms`. */
  readonly rule: string;
  readonly source: string;
  readonly holds: (value: (ref: KeyRef) => number) => boolean;
};

/** Result of {@link validateTuning}. */
export type TuningReport = { errors: Finding[]; unsourced: string[] };

const IB_F2 = 'interactive-board.md ## Formulas / ### F2. Thời gian trượt của một nước';
const IB_F3 = 'interactive-board.md ## Formulas / ### F3. Ngưỡng phân biệt chạm và kéo';
const CR_CONST = 'consequence-replay.md ### Hằng số và ràng buộc';
const MD_CONST = 'mistake-detection.md ### Hằng số';
const MC_F1 = 'mastery-check.md ## Formulas / ### 1. Kết quả kiểm tra';
const AI_CONST = 'ai-opponent.md ### Hằng số';
const ML_CONST = 'mistake-log.md ### Hằng số';
const SF_F3 = 'stockfish-integration.md ## Formulas / ### F3. Chọn nước của bot (`play`)';
const SF_CONST = 'stockfish-integration.md ### Hằng số phân tích và vòng đời (NOT SOURCEABLE: structural minimum only)';
const LS_RULES = 'local-storage.md ### Core Rules 7-8; ADR-0005 (NOT SOURCEABLE: structural minimum only)';

/**
 * Static ranges for every numeric tuning key, in `tuning.json` section order.
 * `engine.levels` is not here: its per-level fields are in {@link LEVEL_LIMITS}.
 */
export const LIMITS: readonly LimitEntry[] = [
  // board (interactive-board F2, F3)
  { section: 'board', key: 'anim_base_ms', kind: 'int', min: 0, max: 400, range: 'safe', source: IB_F2 },
  { section: 'board', key: 'anim_per_square_ms', kind: 'int', min: 0, max: 100, range: 'safe', source: IB_F2 },
  // upper bound ply_delay_ms: animmax-le-ply
  { section: 'board', key: 'anim_max_ms', kind: 'int', min: 0, range: 'safe', source: IB_F2 },
  // upper bound ply_delay_ms: view-le-ply
  { section: 'board', key: 'view_anim_ms', kind: 'int', min: 0, range: 'safe', source: IB_F2 },
  // upper bound anim_max_ms: return-le-animmax
  { section: 'board', key: 'return_anim_ms', kind: 'int', min: 0, range: 'safe', source: IB_F2 },
  { section: 'board', key: 'drag_threshold_min_px', kind: 'int', min: 1, max: 10, range: 'safe', source: IB_F3 },
  { section: 'board', key: 'drag_ratio', kind: 'float', min: 0.05, max: 0.4, range: 'safe', source: IB_F3 },

  // replay (consequence-replay Constants)
  // upper bound via replay-auto-gate
  { section: 'replay', key: 'replay_max_plies', kind: 'int', min: 3, range: 'safe', source: CR_CONST },
  { section: 'replay', key: 'consequence_material_min', kind: 'int', min: 1, max: 9, range: 'safe', source: CR_CONST },
  { section: 'replay', key: 'start_pause_ms', kind: 'int', min: 0, max: 2000, range: 'safe', source: CR_CONST },
  // lower bound view_anim_ms: view-le-ply
  { section: 'replay', key: 'ply_delay_ms', kind: 'int', max: 2000, range: 'safe', source: CR_CONST },
  { section: 'replay', key: 'auto_play_max_ms', kind: 'int', min: 3000, max: 10000, range: 'safe', source: CR_CONST },

  // mistakeDetection (mistake-detection Constants)
  { section: 'mistakeDetection', key: 'mistake_loss_min_cp', kind: 'int', min: 100, max: 300, range: 'safe', source: MD_CONST },
  { section: 'mistakeDetection', key: 'hang_material_min', kind: 'int', min: 1, max: 9, range: 'safe', source: MD_CONST },
  { section: 'mistakeDetection', key: 'capture_gain_min', kind: 'int', min: 1, max: 9, range: 'safe', source: MD_CONST },
  { section: 'mistakeDetection', key: 'verdict_min_depth', kind: 'int', min: 6, max: 14, range: 'safe', source: MD_CONST },

  // mastery (mastery-check F1)
  { section: 'mastery', key: 'pass_pct', kind: 'int', min: 51, max: 100, range: 'safe', source: MC_F1 },

  // aiOpponent (ai-opponent Constants); 0 only via makeTuning overrides, never the data file
  { section: 'aiOpponent', key: 'bot_min_think_ms', kind: 'int', min: 300, max: 2000, range: 'safe', source: AI_CONST },
  { section: 'aiOpponent', key: 'coach_max_stops_per_game', kind: 'int', min: 1, max: 10, range: 'safe', source: AI_CONST },

  // mistakeLog (mistake-log Constants)
  { section: 'mistakeLog', key: 'window_games', kind: 'int', min: 3, max: 10, range: 'safe', source: ML_CONST },
  { section: 'mistakeLog', key: 'min_learner_moves', kind: 'int', min: 1, max: 20, range: 'safe', source: ML_CONST },
  { section: 'mistakeLog', key: 'max_games', kind: 'int', min: 50, max: 1000, range: 'safe', source: ML_CONST },
  { section: 'mistakeLog', key: 'continue_pct', kind: 'int', min: 1, max: 100, range: 'safe', source: ML_CONST },
  // upper bound continue_pct - 1: pivot-lt-continue
  { section: 'mistakeLog', key: 'pivot_pct', kind: 'int', min: 0, range: 'safe', source: ML_CONST },
  { section: 'mistakeLog', key: 'min_learners', kind: 'int', min: 1, max: 50, range: 'safe', source: ML_CONST },

  // engine (stockfish-integration Constants) — NOT SOURCEABLE
  { section: 'engine', key: 'analysis_depth', kind: 'int', min: 1, range: 'structural', source: SF_CONST },
  { section: 'engine', key: 'analysis_time_cap_ms', kind: 'int', min: 1, range: 'structural', source: SF_CONST },
  { section: 'engine', key: 'play_time_cap_ms', kind: 'int', min: 1, range: 'structural', source: SF_CONST },
  { section: 'engine', key: 'engine_load_timeout_ms', kind: 'int', min: 1, range: 'structural', source: SF_CONST },
  { section: 'engine', key: 'engine_restart_max', kind: 'int', min: 0, range: 'structural', source: SF_CONST },

  // storage (local-storage rules 7, 8; ADR-0005) — NOT SOURCEABLE
  { section: 'storage', key: 'open_timeout_ms', kind: 'int', min: 1, range: 'structural', source: LS_RULES },
  { section: 'storage', key: 'lock_wait_ms', kind: 'int', min: 1, range: 'structural', source: LS_RULES },
];

/**
 * Ranges for the fields of each `engine.levels` entry, from the Variables
 * table of stockfish-integration F3 (the per-level fields). `name` is checked
 * structurally (non-empty string, unique) and is not listed here.
 */
export const LEVEL_LIMITS: readonly LimitEntry[] = [
  { section: 'engine.levels', key: 'N', kind: 'int', min: 1, max: 20, range: 'safe', source: SF_F3 },
  { section: 'engine.levels', key: 'maxLossCp', kind: 'int', min: 0, max: 500, range: 'safe', source: SF_F3 },
  { section: 'engine.levels', key: 'blunderChance', kind: 'float', min: 0, max: 1, range: 'safe', source: SF_F3 },
  { section: 'engine.levels', key: 'depth', kind: 'int', min: 1, max: 20, range: 'safe', source: SF_F3 },
];

/** Fields every `engine.levels` entry must have, exactly. */
export const LEVEL_FIELDS: readonly string[] = ['name', ...LEVEL_LIMITS.map((l) => l.key)];

/** Non-numeric keys per section (only `engine.levels`), part of "exactly the declared keys". */
const EXTRA_KEYS: Readonly<Record<string, readonly string[]>> = { engine: ['levels'] };

/** The declared sections, in `tuning.json` order. */
export const SECTIONS: readonly string[] = [...new Set(LIMITS.map((l) => l.section))];

const ref = (section: string, key: string): KeyRef => ({ section, key });

/** Cross-key build constraints (ADR-0008 §4), each sourced from a GDD or ADR passage. */
export const CONSTRAINTS: readonly Constraint[] = [
  {
    id: 'view-le-ply',
    keys: [ref('board', 'view_anim_ms'), ref('replay', 'ply_delay_ms')],
    rule: 'board.view_anim_ms <= replay.ply_delay_ms',
    source: `${IB_F2}; ${CR_CONST}`,
    holds: (v) => v(ref('board', 'view_anim_ms')) <= v(ref('replay', 'ply_delay_ms')),
  },
  {
    id: 'animmax-le-ply',
    keys: [ref('board', 'anim_max_ms'), ref('replay', 'ply_delay_ms')],
    rule: 'board.anim_max_ms <= replay.ply_delay_ms',
    source: `${IB_F2}; interactive-board.md AC 19`,
    holds: (v) => v(ref('board', 'anim_max_ms')) <= v(ref('replay', 'ply_delay_ms')),
  },
  {
    id: 'return-le-animmax',
    keys: [ref('board', 'return_anim_ms'), ref('board', 'anim_max_ms')],
    rule: 'board.return_anim_ms <= board.anim_max_ms',
    source: `${IB_F2}; interactive-board.md AC 19`,
    holds: (v) => v(ref('board', 'return_anim_ms')) <= v(ref('board', 'anim_max_ms')),
  },
  {
    id: 'replay-auto-gate',
    keys: [
      ref('replay', 'replay_max_plies'),
      ref('replay', 'ply_delay_ms'),
      ref('replay', 'start_pause_ms'),
      ref('replay', 'auto_play_max_ms'),
    ],
    rule: 'replay.replay_max_plies * replay.ply_delay_ms + replay.start_pause_ms <= replay.auto_play_max_ms',
    source: `${CR_CONST}; consequence-replay.md AC 38`,
    holds: (v) =>
      v(ref('replay', 'replay_max_plies')) * v(ref('replay', 'ply_delay_ms')) + v(ref('replay', 'start_pause_ms')) <=
      v(ref('replay', 'auto_play_max_ms')),
  },
  {
    id: 'loss-vs-material',
    keys: [
      ref('mistakeDetection', 'mistake_loss_min_cp'),
      ref('mistakeDetection', 'hang_material_min'),
      ref('mistakeDetection', 'capture_gain_min'),
    ],
    rule: 'mistakeDetection.mistake_loss_min_cp <= 100 * min(mistakeDetection.hang_material_min, mistakeDetection.capture_gain_min)',
    source: 'mistake-detection.md ### Ràng buộc giữa các ngưỡng; mistake-detection.md AC 15',
    holds: (v) =>
      v(ref('mistakeDetection', 'mistake_loss_min_cp')) <=
      100 * Math.min(v(ref('mistakeDetection', 'hang_material_min')), v(ref('mistakeDetection', 'capture_gain_min'))),
  },
  {
    id: 'verdict-le-depth',
    keys: [ref('mistakeDetection', 'verdict_min_depth'), ref('engine', 'analysis_depth')],
    rule: 'mistakeDetection.verdict_min_depth <= engine.analysis_depth',
    source: `${MD_CONST}; mistake-detection.md AC 15`,
    holds: (v) => v(ref('mistakeDetection', 'verdict_min_depth')) <= v(ref('engine', 'analysis_depth')),
  },
  {
    id: 'pivot-lt-continue',
    keys: [ref('mistakeLog', 'pivot_pct'), ref('mistakeLog', 'continue_pct')],
    rule: 'mistakeLog.pivot_pct < mistakeLog.continue_pct',
    source: ML_CONST,
    holds: (v) => v(ref('mistakeLog', 'pivot_pct')) < v(ref('mistakeLog', 'continue_pct')),
  },
  {
    id: 'lock-lt-open',
    keys: [ref('storage', 'lock_wait_ms'), ref('storage', 'open_timeout_ms')],
    rule: 'storage.lock_wait_ms < storage.open_timeout_ms',
    source: 'ADR-0005 Decision (opening); local-storage.md Core Rules 7-8',
    holds: (v) => v(ref('storage', 'lock_wait_ms')) < v(ref('storage', 'open_timeout_ms')),
  },
];

/** Names of the keys with no sourced range, in LIMITS order. */
const UNSOURCED: readonly string[] = LIMITS.filter((l) => l.range === 'structural').map((l) => l.key);

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function describeValue(x: unknown): string {
  if (typeof x === 'string') return JSON.stringify(x);
  if (typeof x === 'number') return String(x);
  if (x === null) return 'null';
  return Array.isArray(x) ? 'array' : typeof x;
}

/**
 * Checks one numeric value against its entry. Returns true when the value is
 * a finite number of the right kind (so constraints may use it), whatever its range.
 */
function checkNumber(value: unknown, limit: LimitEntry, section: string, key: string, out: Finding[]): boolean {
  const where = `${section}.${key}`;
  if (typeof value !== 'number') {
    out.push({ section, key, check: 'type', message: `${where} must be a number, got ${describeValue(value)}` });
    return false;
  }
  if (!Number.isFinite(value)) {
    out.push({ section, key, check: 'finite', message: `${where} must be a finite number, got ${value}` });
    return false;
  }
  if (limit.kind === 'int' && !Number.isInteger(value)) {
    out.push({ section, key, check: 'int', message: `${where} must be an integer, got ${value}` });
    return false;
  }
  const belowMin = limit.min !== undefined && value < limit.min;
  const aboveMax = limit.max !== undefined && value > limit.max;
  if (belowMin || aboveMax) {
    const lo = limit.min ?? '-inf';
    const hi = limit.max ?? '+inf';
    out.push({
      section,
      key,
      check: 'range',
      message: `${where} = ${value} is outside ${lo}..${hi} (${limit.range}; ${limit.source})`,
    });
  }
  return true;
}

function checkKeys(obj: Record<string, unknown>, declared: readonly string[], section: string, prefix: string, out: Finding[]): void {
  for (const key of declared) {
    if (!(key in obj)) out.push({ section, key: prefix + key, check: 'missing', message: `${section}.${prefix}${key} is missing` });
  }
  for (const key of Object.keys(obj)) {
    if (!declared.includes(key)) {
      out.push({ section, key: prefix + key, check: 'unknown', message: `${section}.${prefix}${key} is not a declared key` });
    }
  }
}

function checkLevels(levels: unknown, out: Finding[]): void {
  const section = 'engine';
  if (!Array.isArray(levels)) {
    out.push({ section, key: 'levels', check: 'type', message: `engine.levels must be an array, got ${describeValue(levels)}` });
    return;
  }
  if (levels.length === 0) {
    out.push({ section, key: 'levels', check: 'empty', message: 'engine.levels must have at least one entry' });
    return;
  }
  const seen = new Set<string>();
  levels.forEach((level: unknown, i: number) => {
    const prefix = `levels[${i}].`;
    if (!isRecord(level)) {
      out.push({ section, key: `levels[${i}]`, check: 'type', message: `engine.levels[${i}] must be an object, got ${describeValue(level)}` });
      return;
    }
    checkKeys(level, LEVEL_FIELDS, section, prefix, out);
    if ('name' in level) {
      const name = level.name;
      if (typeof name !== 'string' || name.trim() === '') {
        out.push({ section, key: `${prefix}name`, check: 'type', message: `engine.${prefix}name must be a non-empty string, got ${describeValue(name)}` });
      } else if (seen.has(name)) {
        out.push({ section, key: `${prefix}name`, check: 'duplicate-name', message: `engine.${prefix}name "${name}" duplicates an earlier level name` });
      } else {
        seen.add(name);
      }
    }
    for (const limit of LEVEL_LIMITS) {
      if (limit.key in level) checkNumber(level[limit.key], limit, section, prefix + limit.key, out);
    }
  });
}

/**
 * Validates a parsed `tuning.json`. Pure: no I/O, no throwing on bad input.
 *
 * Checks, in order: (1) structure — exactly the declared sections and keys,
 * every value a finite number of its kind, `engine.levels` rules; (2) static
 * ranges from {@link LIMITS} and {@link LEVEL_LIMITS}; (3) every
 * {@link CONSTRAINTS} item whose keys all hold usable numbers. All findings
 * are errors. `unsourced` always lists the keys whose range is structural only.
 *
 * @example
 * const { errors, unsourced } = validateTuning(JSON.parse(text));
 * if (errors.length > 0) throw new Error(errors.map((f) => f.message).join('\n'));
 * // unsourced: ['analysis_depth', 'analysis_time_cap_ms', ...]
 */
export function validateTuning(config: unknown): TuningReport {
  const errors: Finding[] = [];
  const unsourced = [...UNSOURCED];

  if (!isRecord(config)) {
    errors.push({ section: '', key: '', check: 'type', message: `tuning config must be an object, got ${describeValue(config)}` });
    return { errors, unsourced };
  }

  for (const section of SECTIONS) {
    if (!(section in config)) errors.push({ section, key: '', check: 'missing', message: `section ${section} is missing` });
  }
  for (const section of Object.keys(config)) {
    if (!SECTIONS.includes(section)) errors.push({ section, key: '', check: 'unknown', message: `section ${section} is not a declared section` });
  }

  const usable = new Map<string, number>();
  for (const section of SECTIONS) {
    const body = config[section];
    if (body === undefined) continue;
    if (!isRecord(body)) {
      errors.push({ section, key: '', check: 'type', message: `section ${section} must be an object, got ${describeValue(body)}` });
      continue;
    }
    const limits = LIMITS.filter((l) => l.section === section);
    checkKeys(body, [...limits.map((l) => l.key), ...(EXTRA_KEYS[section] ?? [])], section, '', errors);
    for (const limit of limits) {
      if (!(limit.key in body)) continue;
      const value = body[limit.key];
      if (checkNumber(value, limit, section, limit.key, errors)) usable.set(`${section}.${limit.key}`, value as number);
    }
    if (section === 'engine' && 'levels' in body) checkLevels(body.levels, errors);
  }

  for (const c of CONSTRAINTS) {
    const name = (r: KeyRef): string => `${r.section}.${r.key}`;
    if (!c.keys.every((r) => usable.has(name(r)))) continue;
    const value = (r: KeyRef): number => usable.get(name(r)) as number;
    if (!c.holds(value)) {
      const values = c.keys.map((r) => `${name(r)} = ${value(r)}`).join(', ');
      errors.push({
        section: c.keys[0].section,
        key: c.keys[0].key,
        check: c.id,
        message: `${c.id}: ${c.rule} is violated (${values}; ${c.source})`,
      });
    }
  }

  return { errors, unsourced };
}
