// Shape of data/tuning/tuning.json (ADR-0008 §2-3). Types only: the values
// live in the data file, are type-checked where src/app/main.ts assigns the
// JSON to TuningConfig, and are range-checked at build time by the `tuning`
// Vitest project. Keys are snake_case on purpose, matching the data file.
// A new key goes here, in tuning.json and in tests/tuning/limits.ts together.

/**
 * Interactive board animation and drag thresholds (interactive-board F2, F3).
 *
 * @example
 * const ms = Math.min(t.anim_base_ms + t.anim_per_square_ms * d, t.anim_max_ms);
 */
export interface BoardTuning {
  readonly anim_base_ms: number;
  readonly anim_per_square_ms: number;
  readonly anim_max_ms: number;
  readonly view_anim_ms: number;
  readonly return_anim_ms: number;
  readonly drag_threshold_min_px: number;
  readonly drag_ratio: number;
}

/**
 * Consequence replay pacing (consequence-replay Hằng số và ràng buộc).
 *
 * @example
 * const total = t.replay_max_plies * t.ply_delay_ms + t.start_pause_ms; // <= t.auto_play_max_ms
 */
export interface ReplayTuning {
  readonly replay_max_plies: number;
  readonly consequence_material_min: number;
  readonly start_pause_ms: number;
  readonly ply_delay_ms: number;
  readonly auto_play_max_ms: number;
}

/**
 * Mistake detection thresholds (mistake-detection Hằng số).
 *
 * @example
 * const isMistake = loss >= t.mistake_loss_min_cp;
 */
export interface MistakeDetectionTuning {
  readonly mistake_loss_min_cp: number;
  readonly hang_material_min: number;
  readonly capture_gain_min: number;
  readonly verdict_min_depth: number;
}

/**
 * Mastery check pass threshold, in whole percent (mastery-check Formulas 1).
 *
 * @example
 * const pass = correct * 100 >= t.pass_pct * gradable;
 */
export interface MasteryTuning {
  readonly pass_pct: number;
}

/**
 * AI opponent pacing and coach stops (ai-opponent Hằng số).
 *
 * @example
 * const wait = Math.max(0, t.bot_min_think_ms - elapsedMs);
 */
export interface AiOpponentTuning {
  readonly bot_min_think_ms: number;
  readonly coach_max_stops_per_game: number;
}

/**
 * Mistake log windows and metric thresholds (mistake-log Hằng số).
 *
 * @example
 * const enough = games.length >= t.window_games;
 */
export interface MistakeLogTuning {
  readonly window_games: number;
  readonly min_learner_moves: number;
  readonly max_games: number;
  readonly continue_pct: number;
  readonly pivot_pct: number;
  readonly min_learners: number;
}

/**
 * One bot strength level (stockfish-integration F3). Field names follow the
 * GDD's variables, not snake_case.
 *
 * @example
 * const level: EngineLevel = { name: 'beginner-1', N: 12, maxLossCp: 200, blunderChance: 0.5, depth: 4 };
 */
export interface EngineLevel {
  readonly name: string;
  readonly N: number;
  readonly maxLossCp: number;
  readonly blunderChance: number;
  readonly depth: number;
}

/**
 * Stockfish analysis, lifecycle and bot levels (stockfish-integration
 * Hằng số phân tích và vòng đời; Bảng mức sức mạnh MVP).
 *
 * @example
 * const level = t.levels.find((l) => l.name === 'beginner-2');
 */
export interface EngineTuning {
  readonly analysis_depth: number;
  readonly analysis_time_cap_ms: number;
  readonly play_time_cap_ms: number;
  readonly engine_load_timeout_ms: number;
  readonly engine_restart_max: number;
  readonly levels: ReadonlyArray<EngineLevel>;
}

/**
 * Local storage open and lock timings (local-storage Core Rules 7-8; ADR-0005).
 *
 * @example
 * setTimeout(onTimeout, t.open_timeout_ms);
 */
export interface StorageTuning {
  readonly open_timeout_ms: number;
  readonly lock_wait_ms: number;
}

/**
 * The whole tuning file: one section per module. The composition root hands
 * each factory its own section; no module reads the file.
 *
 * @example
 * // src/app/main.ts
 * import tuningJson from '../../data/tuning/tuning.json';
 * const tuning: TuningConfig = tuningJson; // an annotation, never a cast
 * // later: createBoard({ tuning: tuning.board, ... })
 */
export interface TuningConfig {
  readonly board: BoardTuning;
  readonly replay: ReplayTuning;
  readonly mistakeDetection: MistakeDetectionTuning;
  readonly mastery: MasteryTuning;
  readonly aiOpponent: AiOpponentTuning;
  readonly mistakeLog: MistakeLogTuning;
  readonly engine: EngineTuning;
  readonly storage: StorageTuning;
}
