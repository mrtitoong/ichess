// FI-006 Tuning fixture (story-006, ADR-0008 §5). Unit-test input for any
// factory that takes a tuning section. Holds its own literal values and never
// reads data/tuning/tuning.json, so a tuner's edit to the data file can never
// break a unit test.
import type { TuningConfig } from '../../src/foundation/shared-types';

/** Per-section partial overrides for {@link makeTuning}; each key given replaces that one key. */
export type TuningOverrides = { readonly [S in keyof TuningConfig]?: Partial<TuningConfig[S]> };

/**
 * Returns a complete, valid `TuningConfig` (it passes `validateTuning`), a new
 * object on every call. `overrides` replaces single keys of single sections;
 * every other key keeps the fixture value. `engine.levels`, when given,
 * replaces the whole array. Overrides are not validated: a test may set a
 * value the data file would reject (e.g. `bot_min_think_ms: 0`).
 *
 * @example
 * const fast = makeTuning({ aiOpponent: { bot_min_think_ms: 0 } });
 * const ai = createAiOpponent({ tuning: fast.aiOpponent, ... });
 */
export function makeTuning(overrides: TuningOverrides = {}): TuningConfig {
  return {
    board: {
      anim_base_ms: 150,
      anim_per_square_ms: 40,
      anim_max_ms: 400,
      view_anim_ms: 600,
      return_anim_ms: 150,
      drag_threshold_min_px: 4,
      drag_ratio: 0.15,
      ...overrides.board,
    },
    replay: {
      replay_max_plies: 4,
      consequence_material_min: 1,
      start_pause_ms: 600,
      ply_delay_ms: 1000,
      auto_play_max_ms: 6000,
      ...overrides.replay,
    },
    mistakeDetection: {
      mistake_loss_min_cp: 200,
      hang_material_min: 3,
      capture_gain_min: 3,
      verdict_min_depth: 8,
      ...overrides.mistakeDetection,
    },
    mastery: { pass_pct: 80, ...overrides.mastery },
    aiOpponent: { bot_min_think_ms: 800, coach_max_stops_per_game: 3, ...overrides.aiOpponent },
    mistakeLog: {
      window_games: 5,
      min_learner_moves: 5,
      max_games: 200,
      continue_pct: 30,
      pivot_pct: 1,
      min_learners: 5,
      ...overrides.mistakeLog,
    },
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
      ...overrides.engine,
    },
    storage: { open_timeout_ms: 5000, lock_wait_ms: 1500, ...overrides.storage },
  };
}
