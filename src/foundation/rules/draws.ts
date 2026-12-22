// Repetition and move-count draws, and the `fide` draw claim (GDD Core Rules
// 6-7; ADR-0004 §2 and §4; story 006). The library's `isDraw`,
// `isThreefoldRepetition` and `isDrawByFiftyMoves` are never read: the
// wrapper counts positions and half-moves itself.
import type { Chess } from 'chess.js';
import type { ClaimEvent, ClaimReason, GameData, GameResult, R } from './types';

/** Occurrences of a position that end an `auto` game (threefold) or make a `fide` claim possible. */
const THREEFOLD = 3;
/** Occurrences of a position that end a `fide` game with no claim (fivefold). */
const FIVEFOLD = 5;
/** Half-moves without a pawn move or capture that end an `auto` game or make a `fide` claim possible. */
const FIFTY_MOVE = 100;
/** Half-moves without a pawn move or capture that end a `fide` game with no claim. */
const SEVENTY_FIVE_MOVE = 150;

/**
 * Repetition key of the library's current position (GDD Core Rule 6): FEN
 * fields 1-4. chess.js 1.4.0 prints the en passant square only when a legal
 * en passant capture exists (probed 2026-12-21), which is the FIDE 9.2 rule.
 *
 * @example
 * repetitionKey(new Chess()); // 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -'
 */
export function repetitionKey(chess: Chess): string {
  return chess.fen().split(' ').slice(0, 4).join(' ');
}

/** How many times the current position has occurred in this game. */
function occurrences(data: GameData): number {
  return data.repetitions.get(repetitionKey(data.chess)) ?? 0;
}

const draw = (reason: GameResult['reason']): GameResult => ({ winner: 'draw', reason, external: false });

/**
 * The draw that ends the game on its own in the current position, or
 * `undefined`. `auto`: threefold, then fifty-move. `fide`: fivefold, then
 * seventy-five-move. Checkmate, stalemate and insufficient material are
 * checked before this (`detectBoardEnd`).
 *
 * @example
 * detectDrawEnd(data); // { winner: 'draw', reason: 'threefold', external: false } in `auto` on the 3rd occurrence
 */
export function detectDrawEnd(data: GameData): GameResult | undefined {
  const count = occurrences(data);
  if (data.drawMode === 'auto') {
    if (count >= THREEFOLD) return draw('threefold');
    if (data.halfMoveClock >= FIFTY_MOVE) return draw('fifty-move');
    return undefined;
  }
  if (count >= FIVEFOLD) return draw('fivefold');
  if (data.halfMoveClock >= SEVENTY_FIVE_MOVE) return draw('seventy-five-move');
  return undefined;
}

/**
 * The draw the side to move may claim in the current position (`fide` only),
 * or `undefined`. Threefold wins when both conditions hold; a claim is still
 * checked against its own stated reason.
 *
 * @example
 * claimableDraw(data); // 'threefold' in `fide` on the 3rd and 4th occurrence
 */
export function claimableDraw(data: GameData): ClaimReason | undefined {
  if (data.drawMode !== 'fide' || data.state !== 'playing') return undefined;
  if (occurrences(data) >= THREEFOLD) return 'threefold';
  if (data.halfMoveClock >= FIFTY_MOVE) return 'fifty-move';
  return undefined;
}

/** The claim reasons `rules.external` accepts; checked at run time for untyped callers (stored or replayed events). */
const CLAIM_REASONS: readonly string[] = ['threefold', 'fifty-move'] satisfies ClaimReason[];

/** Whether the stated claim condition holds in the current position. */
function conditionHolds(data: GameData, reason: ClaimReason): boolean {
  return reason === 'threefold' ? occurrences(data) >= THREEFOLD : data.halfMoveClock >= FIFTY_MOVE;
}

/**
 * Records an accepted external result: the game ends and cannot be undone.
 *
 * @example
 * endExternally(data, { winner: 'draw', reason: 'agreement', external: true }); // { ok: true, value: <that result> }
 */
export function endExternally(data: GameData, result: GameResult): R<GameResult> {
  data.state = 'ended';
  data.result = result;
  data.resultSource = 'external';
  return { ok: true, value: result };
}

/**
 * Handles an external claim. It is accepted only in `fide`, while the game is
 * `playing`, from the side to move, and when the stated condition is true;
 * otherwise `draw-not-claimable` (also for a reason outside `ClaimReason`).
 * A game that is not `playing` refuses with `event-not-allowed`. An accepted claim ends the game as an external draw.
 *
 * @example
 * claimDraw(data, { kind: 'claim', side: 'w', reason: 'threefold' }); // { ok: true, value: { winner: 'draw', reason: 'threefold', external: true, by: 'w' } }
 */
export function claimDraw(data: GameData, ev: ClaimEvent): R<GameResult> {
  if (data.state !== 'playing') return { ok: false, error: { code: 'event-not-allowed', detail: 'claim sent when the game is not playing' } };
  const claimable =
    CLAIM_REASONS.includes(ev.reason) && data.drawMode === 'fide' && ev.side === data.chess.turn() && conditionHolds(data, ev.reason);
  if (!claimable) return { ok: false, error: { code: 'draw-not-claimable', detail: `"${ev.reason}" cannot be claimed here` } };
  return endExternally(data, { winner: 'draw', reason: ev.reason, external: true, by: ev.side });
}
