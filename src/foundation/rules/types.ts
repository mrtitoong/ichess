// Types of the rules module (ADR-0004 Key Interfaces). The public ones are
// re-exported from index.ts; GAME_STATE and GameState stay inside the module.
import type { Chess } from 'chess.js';
import type { Fen, Square, UciMove } from '../shared-types';

/**
 * Every reason rules can refuse an input: the GDD "Mã lý do từ chối" table,
 * in full. The code is the contract with callers; `detail` is free text.
 */
export type RejectCode =
  | 'fen-fields'
  | 'fen-bad-placement'
  | 'fen-king-count'
  | 'fen-pawn-on-back-rank'
  | 'fen-side-not-to-move-in-check'
  | 'fen-castling-mismatch'
  | 'fen-ep-mismatch'
  | 'fen-bad-counters'
  | 'free-opponent-king'
  | 'free-castling-or-ep'
  | 'free-king-attacked'
  | 'move-bad-syntax'
  | 'move-illegal'
  | 'move-promotion-missing'
  | 'game-over'
  | 'event-not-allowed'
  | 'draw-not-claimable'
  | 'draw-mode-locked'
  | 'undo-nothing'
  | 'undo-not-allowed'
  | 'export-not-standard';

/**
 * A refusal: a fixed code plus optional text for authors and logs (never
 * shown to the learner).
 *
 * @example
 * const e: RulesError = { code: 'fen-king-count', detail: 'white kings: 0' };
 */
export interface RulesError {
  readonly code: RejectCode;
  readonly detail?: string;
}

/**
 * The result of every rules call that can refuse. Rules never throws for an
 * expected outcome.
 *
 * @example
 * const r = rules.create(fen);
 * if (!r.ok) console.warn(r.error.code);
 * else use(r.value);
 */
export type R<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: RulesError };

/** A side: `w` (White) or `b` (Black), as in FEN. */
export type Side = 'w' | 'b';

/** How repetition and move-count draws work (GDD Core Rule 6). Fixed at creation. */
export type DrawMode = 'auto' | 'fide';

/** Life-cycle of a game (GDD States and Transitions). */
export type GameState = 'playing' | 'ended' | 'exercise';

/** Draw and win reasons (GDD Core Rule 7). */
export type ResultReason =
  | 'checkmate'
  | 'resign'
  | 'timeout'
  | 'stalemate'
  | 'insufficient-material'
  | 'threefold'
  | 'fifty-move'
  | 'fivefold'
  | 'seventy-five-move'
  | 'agreement'
  | 'timeout-vs-insufficient';

/** A finished game's outcome: the winner, or `draw`, and why. */
export interface GameResult {
  readonly winner: Side | 'draw';
  readonly reason: ResultReason;
}

/**
 * Options for `Rules.create`.
 *
 * @example
 * rules.create(undefined, { drawMode: 'fide' });
 */
export interface CreateOptions {
  /** Draw mode for the whole game. Default `auto` (the GDD's MVP default). */
  readonly drawMode: DrawMode;
  /**
   * Free-move exercise mode (GDD Core Rules 10-12). Not implemented yet: the
   * free-move story adds it. Until then the option is ignored.
   */
  readonly freeMove?: boolean;
}

/**
 * What `Rules.status` reports. `result` and `drawClaimable` are filled by the
 * stories that add game end and draw claims.
 */
export interface GameStatus {
  readonly state: GameState;
  readonly turn: Side;
  readonly check: boolean;
  readonly result?: GameResult;
  readonly drawClaimable?: boolean;
}

/** Key of a game's wrapper-owned state. Not exported from the module. */
export const GAME_STATE: unique symbol = Symbol('game-state');

/** A move the wrapper applied, with the flags Board and Audio use (story 003). */
export interface AppliedMove {
  readonly uci: UciMove;
  readonly san: string;
  readonly captured: boolean;
  readonly check: boolean;
  readonly castle: boolean;
  readonly promotion: boolean;
}

/**
 * Wrapper-owned state of one game (ADR-0004 §2). Fields not used yet are
 * filled by later stories (moves, game end, draw claims, external events).
 */
export interface GameData {
  readonly startFen: Fen;
  readonly drawMode: DrawMode;
  readonly chess: Chess;
  readonly moves: AppliedMove[];
  /** FEN after each half-move, starting with the start position. */
  readonly positions: Fen[];
  /** Repetition key (FEN fields 1-4 as the library prints them) to count. */
  readonly repetitions: Map<string, number>;
  halfMoveClock: number;
  state: GameState;
  result: GameResult | undefined;
  resultSource: 'board' | 'external' | undefined;
}

/**
 * An opaque game handle. Only rules reads or changes what is inside; callers
 * pass it back to rules methods.
 *
 * @example
 * const r = rules.create();
 * if (r.ok) rules.legalMoves(r.value, 'e2'); // ['e2e3', 'e2e4']
 */
export interface Game {
  readonly [GAME_STATE]: GameData;
}

/**
 * The rules module: the only owner of chess legality (TR-chess-rules-001).
 * Systems exchange FEN and UCI only.
 *
 * @example
 * const rules = createRules({ log: console.error });
 * const r = rules.create('4k3/8/8/8/8/8/8/4K3 w - - 0 1');
 * if (r.ok) rules.status(r.value); // { state: 'playing', turn: 'w', check: false }
 */
export interface Rules {
  /**
   * Starts a game from the standard position, or from `fen` after every
   * wrapper FEN check passes. A refused FEN creates no game.
   */
  create(fen?: Fen, opts?: CreateOptions): R<Game>;
  /** Runs the same FEN checks as `create` without creating a game. */
  validateFen(fen: Fen): R<true>;
  /** Legal moves in UCI, for the whole board or from one square. */
  legalMoves(game: Game, from?: Square): UciMove[];
  /** The game's state, side to move and whether that side is in check. */
  status(game: Game): GameStatus;
  /** The current position as FEN. */
  fen(game: Game): Fen;
}

/** What `createRules` needs from the composition root. */
export interface RulesDeps {
  /** Receives internal errors: library exceptions no wrapper check explains. */
  readonly log: (msg: string, err: unknown) => void;
}
