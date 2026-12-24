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
  /** True when an outside event (resign, timeout, agreement) ended the game; false for a board result. */
  readonly external: boolean;
  /** The side that sent the external event (resigned, ran out of time, claimed). Absent for board results and agreement. */
  readonly by?: Side;
}

/** The two draws a `fide` player may claim (GDD Core Rule 7). */
export type ClaimReason = 'threefold' | 'fifty-move';

/** A `fide` draw claim: the side to move states which condition holds. */
export interface ClaimEvent {
  readonly kind: 'claim';
  readonly side: Side;
  readonly reason: ClaimReason;
}

/**
 * An event sent to a game from outside the board (GDD Core Rule 7). `side` is
 * the side that resigns, ran out of time or claims.
 *
 * @example
 * const ev: ExternalEvent = { kind: 'resign', side: 'b' }; // White wins by resign
 */
export type ExternalEvent =
  | { readonly kind: 'resign'; readonly side: Side }
  | { readonly kind: 'timeout'; readonly side: Side }
  | { readonly kind: 'agreement' }
  | ClaimEvent;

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
   * Free-move exercise mode (GDD Core Rules 10-12), for a position with no
   * opponent king. The side to move in the FEN is the learner, who moves again
   * after every move; the game never ends and its state is `exercise`.
   * Default `false`.
   *
   * @example
   * rules.create('8/8/8/p7/8/2p5/7p/R7 w - - 0 1', { drawMode: 'auto', freeMove: true });
   */
  readonly freeMove?: boolean;
}

/**
 * What `Rules.status` reports. `result` is present once the game has ended;
 * `drawClaimable` names the draw the side to move may claim (`fide` only).
 */
export interface GameStatus {
  readonly state: GameState;
  readonly turn: Side;
  readonly check: boolean;
  readonly result?: GameResult;
  readonly drawClaimable?: ClaimReason;
}

/**
 * The PGN headers the caller supplies; rules writes `Result` itself.
 *
 * @example
 * const headers: PgnHeaders = { event: 'Club night', date: '2026.12.22', white: 'An', black: 'Binh' };
 */
export interface PgnHeaders {
  readonly event: string;
  /** PGN date form, `YYYY.MM.DD`; written as given. */
  readonly date: string;
  readonly white: string;
  readonly black: string;
}

/**
 * A game as the engine receives it: a base position and the moves since.
 *
 * @example
 * // after e2e4 e7e5 g1f3
 * // { fen: 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', moves: ['g1f3'] }
 */
export interface EngineExport {
  readonly fen: Fen;
  readonly moves: UciMove[];
}

/** Key of a game's wrapper-owned state. Not exported from the module. */
export const GAME_STATE: unique symbol = Symbol('game-state');

/** A piece kind, lowercase as in FEN and chess.js: pawn, knight, bishop, rook, queen, king. */
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';

/**
 * A piece on a square, as `Rules.pieceAt` reports it.
 *
 * @example
 * // d5 in 4k3/8/8/3n4/8/2N2B2/8/4K3 w - - 0 1:
 * // { color: 'b', type: 'n' }  (a black knight)
 */
export interface PieceOnSquare {
  readonly color: Side;
  readonly type: PieceType;
}

/**
 * A move the wrapper applied, with the flags Board and Audio use (GDD Core
 * Rule 2). `uci` is the library's canonical `lan`, never the caller's string.
 *
 * @example
 * // after e5d6 en passant in 4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 2:
 * // { uci: 'e5d6', san: 'exd6', captured: 'p', check: false, castle: false, promotion: undefined }
 */
export interface AppliedMove {
  readonly uci: UciMove;
  readonly san: string;
  /** The captured piece, or `undefined` when the move captures nothing. */
  readonly captured: PieceType | undefined;
  /** Whether the move gives check. */
  readonly check: boolean;
  /** Whether the move is castling, either side. */
  readonly castle: boolean;
  /** The piece promoted to, or `undefined` when the move is not a promotion. */
  readonly promotion: PieceType | undefined;
}

/**
 * Wrapper-owned state of one game (ADR-0004 §2). `resultSource` is `board`
 * for an automatic end and `external` for any accepted external event (claim,
 * resign, timeout, agreement); such a result cannot be undone.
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
   * wrapper FEN check passes. With `freeMove` the exercise checks replace the
   * standard ones. A refused FEN creates no game.
   */
  create(fen?: Fen, opts?: CreateOptions): R<Game>;
  /** Runs the FEN checks of a standard (not `free-move`) `create` without creating a game. */
  validateFen(fen: Fen): R<true>;
  /** Legal moves in UCI, for the whole board or from one square. */
  legalMoves(game: Game, from?: Square): UciMove[];
  /** The game's state, side to move and whether that side is in check. */
  status(game: Game): GameStatus;
  /** The current position as FEN. */
  fen(game: Game): Fen;
  /**
   * Applies a UCI move to `game` and reports it. Checks, in GDD order:
   * `game-over`, `move-bad-syntax`, then an exact match with a legal move
   * (`move-promotion-missing` or `move-illegal`). A refusal changes nothing.
   * In an exercise the learner is to move again and no game end is checked.
   *
   * @example
   * const r = rules.apply(game, 'e2e4'); // { ok: true, value: { uci: 'e2e4', san: 'e4', ... } }
   * rules.apply(game, 'E2E4'); // { ok: false, error: { code: 'move-bad-syntax', ... } }
   */
  apply(game: Game, uci: UciMove): R<AppliedMove>;
  /**
   * An independent copy of `game`: rebuilt from its start FEN, draw mode and
   * move list, sharing no object with the original. Story 004 owns the full
   * copy criteria.
   *
   * @example
   * const trial = rules.copy(game);
   * rules.apply(trial, 'a7a8n'); // the original game is unchanged
   */
  copy(game: Game): Game;
  /**
   * The piece on `sq`, or `null` for an empty square.
   *
   * @example
   * rules.pieceAt(game, 'd5'); // { color: 'b', type: 'n' } in 4k3/8/8/3n4/8/2N2B2/8/4K3 w - - 0 1
   * rules.pieceAt(game, 'a4'); // null
   */
  pieceAt(game: Game, sq: Square): PieceOnSquare | null;
  /**
   * Takes back the last move: restores the previous position, position stack,
   * repetition counts and half-move clock. With no move to take back it
   * refuses with `undo-nothing` and changes nothing. After an external result
   * (resign, timeout, agreement or claim) it refuses with `undo-not-allowed`.
   * In an exercise it takes back the learner's last move, from wrapper state,
   * and the game stays `exercise`. A library failure is logged and refused with
   * `undo-nothing`, leaving the wrapper state unchanged.
   *
   * @example
   * rules.apply(game, 'e2e4');
   * rules.undo(game); // { ok: true, value: true }; rules.fen(game) is the start FEN
   * rules.undo(game); // { ok: false, error: { code: 'undo-nothing' } }
   */
  undo(game: Game): R<true>;
  /**
   * The SAN the library prints for a legal UCI move (disambiguation, check
   * marks included). Refusals: `move-bad-syntax`, `move-promotion-missing`,
   * `move-illegal`, and `game-over` for an ended game (checked first, as in
   * `apply`). Never changes the game.
   *
   * @example
   * rules.toSan(game, 'b1c3'); // { ok: true, value: 'Nbc3' } in 4k3/8/8/8/8/8/8/1N1NK3 w - - 0 1
   */
  toSan(game: Game, uci: UciMove): R<string>;
  /**
   * The UCI of the legal move `san` names. Trailing `+ # ! ?` are ignored;
   * the rest must match the library's SAN exactly (so an ambiguous `Nc3`
   * is refused). Refusals: `game-over`, `move-bad-syntax` (empty), `move-illegal`.
   * An ended game refuses with `game-over`. Never changes the game.
   *
   * @example
   * rules.uciFromSan(game, 'Ndc3'); // { ok: true, value: 'd1c3' } in 4k3/8/8/8/8/8/8/1N1NK3 w - - 0 1
   */
  uciFromSan(game: Game, san: string): R<UciMove>;
  /**
   * Sends an external event (GDD Core Rule 7). A game that is not `playing`
   * refuses every event with `event-not-allowed`. `resign`: the other side
   * wins. `timeout`: the other side wins, unless it cannot mate (a lone king,
   * or king plus one knight or bishop against a lone king), then a
   * `timeout-vs-insufficient` draw. `agreement`: a draw. `claim` (`fide`):
   * accepted from the side to move while its stated reason is true, else
   * `draw-not-claimable`. An accepted event ends the game (`external: true`,
   * `by` the sender, absent for agreement) and cannot be undone.
   *
   * @example
   * rules.external(game, { kind: 'resign', side: 'b' }); // { ok: true, value: { winner: 'w', reason: 'resign', external: true, by: 'b' } }
   */
  external(game: Game, ev: ExternalEvent): R<GameResult>;
  /**
   * The game as PGN with the caller's headers and the game's own result (`*`
   * while unfinished). A non-standard start adds `SetUp "1"` and `FEN`. An
   * exercise game is refused with `export-not-standard`; so is a game the
   * library fails to write, which is also logged (`detail` tells them apart).
   * Never changes the game.
   *
   * @example
   * const r = rules.pgn(game, { event: 'Club night', date: '2026.12.22', white: 'An', black: 'Binh' });
   * if (r.ok) r.value; // '[Event "Club night"]\n...\n\n1. f3 e5 2. g4 Qh4# 0-1'
   */
  pgn(game: Game, headers: PgnHeaders): R<string>;
  /**
   * The position right after the last capture or pawn move (or the start) and
   * the UCI moves since, for the engine. An exercise game is refused with
   * `export-not-standard`. Never changes the game.
   *
   * @example
   * // after e2e4 e7e5 g1f3
   * rules.engineExport(game); // { ok: true, value: { fen: '<position after e7e5>', moves: ['g1f3'] } }
   */
  engineExport(game: Game): R<EngineExport>;
}

/** What `createRules` needs from the composition root. */
export interface RulesDeps {
  /** Receives internal errors: library exceptions no wrapper check explains. */
  readonly log: (msg: string, err: unknown) => void;
}
