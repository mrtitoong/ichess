// External events: resign, timeout, agreement and the `fide` draw claim (GDD
// Core Rule 7; ADR-0004 §3, §4 and Key Interfaces; story 008). The clock and
// the buttons belong to the game mode; rules only judges and records the result.
import type { Chess } from 'chess.js';
import { claimDraw, endExternally } from './draws';
import type { ExternalEvent, GameData, GameResult, R, Side } from './types';

const other = (side: Side): Side => (side === 'w' ? 'b' : 'w');

const refuse = (detail: string): R<GameResult> => ({ ok: false, error: { code: 'event-not-allowed', detail } });

/** Whether a side is `w` or `b`; checked at run time for untyped callers (stored or replayed events). */
const isSide = (side: unknown): side is Side => side === 'w' || side === 'b';

/** The non-king piece types one side still has. */
function piecesOf(chess: Chess, colour: Side): string[] {
  const found: string[] = [];
  for (const row of chess.board()) {
    for (const cell of row) {
      if (cell !== null && cell.color === colour && cell.type !== 'k') found.push(cell.type);
    }
  }
  return found;
}

/**
 * Whether the side still on the clock cannot mate by any legal sequence, by
 * the GDD's reduced set: (a) it has only a king; or (b) it has a king plus one
 * knight or bishop and the side out of time has only a king. Other positions
 * the FIDE rule would call a draw (such as bishop against bishop) count as a
 * loss for the side out of time, an accepted trade-off of Core Rule 7.
 *
 * @example
 * // 4k3/8/8/8/8/8/8/R3K3: White out of time, Black has only a king
 * cannotMate(chess, 'b', 'w'); // true
 */
function cannotMate(chess: Chess, onClock: Side, outOfTime: Side): boolean {
  const mine = piecesOf(chess, onClock);
  if (mine.length === 0) return true;
  const isMinor = mine.length === 1 && (mine[0] === 'n' || mine[0] === 'b');
  return isMinor && piecesOf(chess, outOfTime).length === 0;
}

/**
 * Handles one external event. Any event sent to a game that is not `playing`
 * (ended, or an exercise) is refused with `event-not-allowed`, and so is an
 * event kind this module does not know, or a resign or timeout whose side is
 * not `w` or `b` (a stored or replayed event from an untyped caller); the game
 * is left unchanged.
 *
 * @example
 * handleExternal(data, { kind: 'timeout', side: 'b' }); // { ok: true, value: { winner: 'w', reason: 'timeout', external: true, by: 'b' } }
 */
export function handleExternal(data: GameData, ev: ExternalEvent): R<GameResult> {
  if (data.state !== 'playing') return refuse(`"${ev.kind}" sent when the game is not playing`);
  switch (ev.kind) {
    case 'claim':
      return claimDraw(data, ev);
    case 'resign':
      if (!isSide(ev.side)) return refuse('resign without a valid side');
      return endExternally(data, { winner: other(ev.side), reason: 'resign', external: true, by: ev.side });
    case 'agreement':
      return endExternally(data, { winner: 'draw', reason: 'agreement', external: true });
    case 'timeout':
      if (!isSide(ev.side)) return refuse('timeout without a valid side');
      return endExternally(
        data,
        cannotMate(data.chess, other(ev.side), ev.side)
          ? { winner: 'draw', reason: 'timeout-vs-insufficient', external: true, by: ev.side }
          : { winner: other(ev.side), reason: 'timeout', external: true, by: ev.side },
      );
    default:
      // `satisfies never`: a new event kind without a case is a compile error.
      return refuse(`unknown event kind "${String((ev satisfies never as { kind?: unknown }).kind)}"`);
  }
}
