// FI-005 Tuning validator (story-005, ADR-0008 §4).
import { describe, expect, it } from 'vitest';
import { CONSTRAINTS, LEVEL_LIMITS, LIMITS, validateTuning } from '../../tuning/limits';
import type { Finding, LimitEntry } from '../../tuning/limits';

type Config = Record<string, Record<string, unknown>>;
type Level = Record<string, unknown>;

/**
 * A valid synthetic config: the GDD default values, each inside its range.
 * Local to this story; `makeTuning()` replaces it in story 006.
 */
function baseTuning(): Config {
  return {
    board: {
      anim_base_ms: 150,
      anim_per_square_ms: 40,
      anim_max_ms: 400,
      view_anim_ms: 600,
      return_anim_ms: 150,
      drag_threshold_min_px: 4,
      drag_ratio: 0.15,
    },
    replay: {
      replay_max_plies: 4,
      consequence_material_min: 1,
      start_pause_ms: 600,
      ply_delay_ms: 1000,
      auto_play_max_ms: 6000,
    },
    mistakeDetection: { mistake_loss_min_cp: 200, hang_material_min: 3, capture_gain_min: 3, verdict_min_depth: 8 },
    mastery: { pass_pct: 80 },
    aiOpponent: { bot_min_think_ms: 800, coach_max_stops_per_game: 3 },
    mistakeLog: { window_games: 5, min_learner_moves: 5, max_games: 200, continue_pct: 30, pivot_pct: 1, min_learners: 5 },
    engine: {
      analysis_depth: 14,
      analysis_time_cap_ms: 1500,
      play_time_cap_ms: 1500,
      engine_load_timeout_ms: 10000,
      engine_restart_max: 1,
      levels: [
        { name: 'beginner-1', N: 12, maxLossCp: 200, blunderChance: 0.5, depth: 4 },
        { name: 'beginner-2', N: 8, maxLossCp: 120, blunderChance: 0.3, depth: 6 },
        { name: 'beginner-3', N: 5, maxLossCp: 60, blunderChance: 0.15, depth: 8 },
        { name: 'beginner-4', N: 3, maxLossCp: 30, blunderChance: 0.05, depth: 10 },
      ],
    },
    storage: { open_timeout_ms: 5000, lock_wait_ms: 1500 },
  };
}

const levels = (c: Config): Level[] => c.engine.levels as Level[];
const num = (c: Config, section: string, key: string): number => c[section][key] as number;

/** "One step" past a bound: 1 for ints, 0.01 for floats (finer than any float bound in LIMITS). */
const step = (l: LimitEntry): number => (l.kind === 'int' ? 1 : 0.01);

/** Every (bound, beyond) case for a table of limits; bounds read from the table, never retyped. */
function boundCases(table: readonly LimitEntry[]): [string, LimitEntry, number, number][] {
  const cases: [string, LimitEntry, number, number][] = [];
  for (const l of table) {
    if (l.min !== undefined) cases.push([`${l.section}.${l.key} min`, l, l.min, l.min - step(l)]);
    if (l.max !== undefined) cases.push([`${l.section}.${l.key} max`, l, l.max, l.max + step(l)]);
  }
  return cases;
}

const rangeFindings = (errors: Finding[]): Finding[] => errors.filter((f) => f.check === 'range');

describe('validateTuning: baseline', () => {
  it('a config of in-range values returns no errors', () => {
    // Arrange
    const config = baseTuning();
    // Act
    const { errors } = validateTuning(config);
    // Assert
    expect(errors).toEqual([]);
  });

  it('unsourced lists exactly the seven keys without a sourced range', () => {
    // Arrange
    const expected = [
      'analysis_depth',
      'analysis_time_cap_ms',
      'play_time_cap_ms',
      'engine_load_timeout_ms',
      'engine_restart_max',
      'open_timeout_ms',
      'lock_wait_ms',
    ];
    // Act
    const { unsourced } = validateTuning(baseTuning());
    // Assert
    expect([...unsourced].sort()).toEqual([...expected].sort());
    expect(unsourced).toHaveLength(7);
  });

  it('every structural entry is marked structural and every other entry is safe', () => {
    // Arrange
    const { unsourced } = validateTuning(baseTuning());
    // Act
    const structural = LIMITS.filter((l) => l.range === 'structural').map((l) => l.key);
    // Assert
    expect(structural).toEqual(unsourced);
    for (const l of LIMITS) expect(l.source.length).toBeGreaterThan(0);
  });
});

describe('validateTuning: LIMITS ranges', () => {
  it.each(boundCases(LIMITS))('%s at the boundary passes and one step beyond fails naming the key', (_name, l, bound, beyond) => {
    // Arrange
    const atBound = baseTuning();
    atBound[l.section][l.key] = bound;
    const past = baseTuning();
    past[l.section][l.key] = beyond;
    // Act
    const ok = validateTuning(atBound).errors;
    const bad = validateTuning(past).errors;
    // Assert (constraints at a boundary are covered by their own cases below)
    expect(rangeFindings(ok)).toEqual([]);
    expect(rangeFindings(bad)).toEqual([expect.objectContaining({ section: l.section, key: l.key, check: 'range' })]);
    expect(rangeFindings(bad)[0].message).toContain(l.key);
  });
});

describe('validateTuning: engine.levels ranges', () => {
  it.each(boundCases(LEVEL_LIMITS))('%s at the boundary passes and one step beyond fails naming the field', (_name, l, bound, beyond) => {
    // Arrange
    const atBound = baseTuning();
    levels(atBound)[0][l.key] = bound;
    const past = baseTuning();
    levels(past)[0][l.key] = beyond;
    // Act
    const ok = validateTuning(atBound).errors;
    const bad = validateTuning(past).errors;
    // Assert
    expect(ok).toEqual([]);
    expect(bad).toEqual([expect.objectContaining({ section: 'engine', key: `levels[0].${l.key}`, check: 'range' })]);
  });
});

/**
 * Per constraint: put the config exactly on the boundary, then one step past
 * it. Values are derived from the base config, so every other key stays in range.
 */
const CONSTRAINT_CASES: Record<string, { atBound: (c: Config) => void; beyond: (c: Config) => void }> = {
  'view-le-ply': {
    atBound: (c) => (c.board.view_anim_ms = num(c, 'replay', 'ply_delay_ms')),
    beyond: (c) => (c.board.view_anim_ms = num(c, 'replay', 'ply_delay_ms') + 1),
  },
  'animmax-le-ply': {
    atBound: (c) => (c.board.anim_max_ms = num(c, 'replay', 'ply_delay_ms')),
    beyond: (c) => (c.board.anim_max_ms = num(c, 'replay', 'ply_delay_ms') + 1),
  },
  'return-le-animmax': {
    atBound: (c) => (c.board.return_anim_ms = num(c, 'board', 'anim_max_ms')),
    beyond: (c) => (c.board.return_anim_ms = num(c, 'board', 'anim_max_ms') + 1),
  },
  'replay-auto-gate': {
    atBound: (c) => (c.replay.auto_play_max_ms = autoPlay(c)),
    beyond: (c) => (c.replay.auto_play_max_ms = autoPlay(c) - 1),
  },
  'loss-vs-material': {
    // hang = loss / 100 puts loss exactly on 100 × min(hang, gain); then one cp more.
    atBound: (c) => (c.mistakeDetection.hang_material_min = num(c, 'mistakeDetection', 'mistake_loss_min_cp') / 100),
    beyond: (c) => {
      c.mistakeDetection.hang_material_min = num(c, 'mistakeDetection', 'mistake_loss_min_cp') / 100;
      c.mistakeDetection.mistake_loss_min_cp = num(c, 'mistakeDetection', 'mistake_loss_min_cp') + 1;
    },
  },
  'verdict-le-depth': {
    atBound: (c) => (c.engine.analysis_depth = num(c, 'mistakeDetection', 'verdict_min_depth')),
    beyond: (c) => (c.engine.analysis_depth = num(c, 'mistakeDetection', 'verdict_min_depth') - 1),
  },
  'pivot-lt-continue': {
    atBound: (c) => (c.mistakeLog.pivot_pct = num(c, 'mistakeLog', 'continue_pct') - 1),
    beyond: (c) => (c.mistakeLog.pivot_pct = num(c, 'mistakeLog', 'continue_pct')),
  },
  'lock-lt-open': {
    atBound: (c) => (c.storage.lock_wait_ms = num(c, 'storage', 'open_timeout_ms') - 1),
    beyond: (c) => (c.storage.lock_wait_ms = num(c, 'storage', 'open_timeout_ms')),
  },
};

function autoPlay(c: Config): number {
  return num(c, 'replay', 'replay_max_plies') * num(c, 'replay', 'ply_delay_ms') + num(c, 'replay', 'start_pause_ms');
}

describe('validateTuning: CONSTRAINTS', () => {
  it('every constraint has a boundary case and the eight ids are the declared ones', () => {
    // Arrange
    const ids = CONSTRAINTS.map((c) => c.id);
    // Act
    const cased = Object.keys(CONSTRAINT_CASES);
    // Assert
    expect([...ids].sort()).toEqual([...cased].sort());
    expect(ids).toHaveLength(8);
  });

  it.each(CONSTRAINTS.map((c) => [c.id, c] as const))('%s at the boundary passes and one step beyond fails naming its keys', (id, c) => {
    // Arrange
    const atBound = baseTuning();
    CONSTRAINT_CASES[id].atBound(atBound);
    const past = baseTuning();
    CONSTRAINT_CASES[id].beyond(past);
    // Act
    const ok = validateTuning(atBound).errors;
    const bad = validateTuning(past).errors;
    // Assert
    expect(ok).toEqual([]);
    expect(bad).toEqual([expect.objectContaining({ section: c.keys[0].section, key: c.keys[0].key, check: id })]);
    for (const k of c.keys) expect(bad[0].message).toContain(`${k.section}.${k.key}`);
  });
});

describe('validateTuning: structure', () => {
  const structureCases: [string, (c: Config) => void, Partial<Finding>][] = [
    ['a missing key', (c) => delete c.board.drag_ratio, { section: 'board', key: 'drag_ratio', check: 'missing' }],
    ['an unknown key', (c) => (c.board.anim_speed = 1), { section: 'board', key: 'anim_speed', check: 'unknown' }],
    ['a missing section', (c) => delete c.storage, { section: 'storage', key: '', check: 'missing' }],
    ['an unknown section', (c) => (c.audio = {}), { section: 'audio', key: '', check: 'unknown' }],
    ['a string where a number is expected', (c) => (c.mastery.pass_pct = '80'), { section: 'mastery', key: 'pass_pct', check: 'type' }],
    ['a float where an int is expected', (c) => (c.mastery.pass_pct = 80.5), { section: 'mastery', key: 'pass_pct', check: 'int' }],
    ['NaN', (c) => (c.mastery.pass_pct = Number.NaN), { section: 'mastery', key: 'pass_pct', check: 'finite' }],
    ['Infinity', (c) => (c.board.drag_ratio = Number.POSITIVE_INFINITY), { section: 'board', key: 'drag_ratio', check: 'finite' }],
    ['zero levels', (c) => (c.engine.levels = []), { section: 'engine', key: 'levels', check: 'empty' }],
    ['levels that are not an array', (c) => (c.engine.levels = {}), { section: 'engine', key: 'levels', check: 'type' }],
    [
      'a duplicate level name',
      (c) => (levels(c)[1].name = levels(c)[0].name),
      { section: 'engine', key: 'levels[1].name', check: 'duplicate-name' },
    ],
    ['an empty level name', (c) => (levels(c)[0].name = ''), { section: 'engine', key: 'levels[0].name', check: 'type' }],
    ['a level without depth', (c) => delete levels(c)[2].depth, { section: 'engine', key: 'levels[2].depth', check: 'missing' }],
    ['a level with an unknown field', (c) => (levels(c)[0].skill = 20), { section: 'engine', key: 'levels[0].skill', check: 'unknown' }],
    ['a float level depth', (c) => (levels(c)[0].depth = 4.5), { section: 'engine', key: 'levels[0].depth', check: 'int' }],
  ];

  it.each(structureCases)('%s fails with one finding naming it', (_name, mutate, expected) => {
    // Arrange
    const config = baseTuning();
    mutate(config);
    // Act
    const { errors } = validateTuning(config);
    // Assert
    expect(errors).toEqual([expect.objectContaining(expected)]);
  });

  it('a non-object config fails without throwing', () => {
    // Arrange
    const inputs: unknown[] = [null, 42, 'tuning', []];
    // Act
    const results = inputs.map((x) => validateTuning(x));
    // Assert
    for (const r of results) expect(r.errors).toEqual([expect.objectContaining({ section: '', check: 'type' })]);
  });

  it('a constraint over a broken key is skipped so only the structural finding is reported', () => {
    // Arrange
    const config = baseTuning();
    config.replay.ply_delay_ms = 'slow';
    // Act
    const { errors } = validateTuning(config);
    // Assert
    expect(errors).toEqual([expect.objectContaining({ section: 'replay', key: 'ply_delay_ms', check: 'type' })]);
  });
});
