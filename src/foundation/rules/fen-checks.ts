// The wrapper's † FEN checks (GDD Edge Cases; ADR-0004 §3): what chess.js
// 1.4.0 accepts but the GDD refuses. They run before the library sees the
// input, in the GDD table's order; the first failing check names the code.
// Story 002 appends `fen-ep-mismatch` and `fen-bad-counters` to FEN_CHECKS.
import { Chess } from 'chess.js';
import type { RejectCode, RulesError } from './types';

/** A FEN split into its six fields. Only built after `fen-fields` passes. */
export interface FenFields {
  readonly placement: string;
  readonly side: string;
  readonly castling: string;
  readonly ep: string;
  readonly halfMove: string;
  readonly fullMove: string;
  /** The placement field as 8 rows of 8 squares, rank 8 first; `''` is empty. */
  readonly board: ReadonlyArray<ReadonlyArray<string>>;
}

/** One check: returns a detail text when the FEN fails it, else `undefined`. */
export interface FenCheck {
  readonly code: RejectCode;
  readonly run: (f: FenFields) => string | undefined;
}

const PIECE_CHARS = 'pnbrqkPNBRQK';
const CASTLING_FIELD = /^(-|K?Q?k?q?)$/;

/** Castling right letter -> the king and rook it needs on their home squares. */
/** Rows and columns index `FenFields.board`: row 0 is rank 8, column 0 is file a. */
const CASTLING_HOMES: Readonly<Record<string, { king: string; kingAt: [number, number]; rook: string; rookAt: [number, number] }>> = {
  K: { king: 'K', kingAt: [7, 4], rook: 'R', rookAt: [7, 7] },
  Q: { king: 'K', kingAt: [7, 4], rook: 'R', rookAt: [7, 0] },
  k: { king: 'k', kingAt: [0, 4], rook: 'r', rookAt: [0, 7] },
  q: { king: 'k', kingAt: [0, 4], rook: 'r', rookAt: [0, 0] },
};

/**
 * Splits a FEN into fields, or returns the `fen-fields` refusal: not exactly
 * six fields separated by single spaces, or a side field other than `w`/`b`.
 *
 * @example
 * splitFen('4k3/8/8/8/8/8/8/4K3 w - -'); // { ok: false, error: { code: 'fen-fields', ... } }
 */
export function splitFen(fen: string): { ok: true; fields: string[] } | { ok: false; error: RulesError } {
  const fields = fen.split(' ');
  if (fields.length !== 6 || fields.some((x) => x === '')) {
    return { ok: false, error: { code: 'fen-fields', detail: `expected 6 non-empty fields, got "${fen}"` } };
  }
  if (fields[1] !== 'w' && fields[1] !== 'b') {
    return { ok: false, error: { code: 'fen-fields', detail: `side field must be w or b, got "${fields[1]}"` } };
  }
  return { ok: true, fields };
}

/**
 * Parses the placement field into an 8x8 board, or returns `fen-bad-placement`:
 * not 8 ranks, a rank that is not exactly 8 squares, an unknown character, or
 * two digits in a row.
 *
 * @example
 * parsePlacement('8/8/8/8/8/8/8/4K3'); // ok, board[7][4] === 'K'
 */
export function parsePlacement(placement: string): { ok: true; board: string[][] } | { ok: false; error: RulesError } {
  const fail = (detail: string) => ({ ok: false as const, error: { code: 'fen-bad-placement' as const, detail } });
  const ranks = placement.split('/');
  if (ranks.length !== 8) return fail(`expected 8 ranks, got ${ranks.length}`);
  const board: string[][] = [];
  for (const rank of ranks) {
    const row: string[] = [];
    let prevDigit = false;
    for (const ch of rank) {
      if (ch >= '1' && ch <= '8') {
        if (prevDigit) return fail(`two digits in a row in rank "${rank}"`);
        for (let i = 0; i < Number(ch); i++) row.push('');
        prevDigit = true;
      } else if (PIECE_CHARS.includes(ch)) {
        row.push(ch);
        prevDigit = false;
      } else {
        return fail(`bad character "${ch}" in rank "${rank}"`);
      }
    }
    if (row.length !== 8) return fail(`rank "${rank}" has ${row.length} squares`);
    board.push(row);
  }
  return { ok: true, board };
}

function count(board: FenFields['board'], piece: string): number {
  let n = 0;
  for (const row of board) for (const sq of row) if (sq === piece) n++;
  return n;
}

/**
 * Whether the side NOT to move is in check. Asks the library's `inCheck` on a
 * copy with the turn flipped and castling, en passant and counters cleared, so
 * the library only sees a placement the wrapper has already validated.
 */
function sideNotToMoveInCheck(f: FenFields): boolean {
  const other = f.side === 'w' ? 'b' : 'w';
  return new Chess(`${f.placement} ${other} - - 0 1`, { skipValidation: true }).inCheck();
}

/**
 * The † checks after `fen-fields` and `fen-bad-placement`, in GDD order.
 * Append new checks in their table position; the first failure wins.
 *
 * @example
 * for (const c of FEN_CHECKS) { const d = c.run(fields); if (d) return { code: c.code, detail: d }; }
 */
export const FEN_CHECKS: ReadonlyArray<FenCheck> = [
  {
    code: 'fen-king-count',
    run: (f) => {
      const white = count(f.board, 'K');
      const black = count(f.board, 'k');
      return white === 1 && black === 1 ? undefined : `white kings: ${white}, black kings: ${black}`;
    },
  },
  {
    code: 'fen-pawn-on-back-rank',
    run: (f) => {
      const backRanks = [...f.board[0]!, ...f.board[7]!];
      return backRanks.some((sq) => sq === 'p' || sq === 'P') ? 'pawn on rank 1 or 8' : undefined;
    },
  },
  {
    code: 'fen-side-not-to-move-in-check',
    run: (f) => (sideNotToMoveInCheck(f) ? `${f.side === 'w' ? 'black' : 'white'} is in check but not to move` : undefined),
  },
  {
    code: 'fen-castling-mismatch',
    run: (f) => {
      if (!CASTLING_FIELD.test(f.castling)) return `castling field "${f.castling}" is not - or a subset of KQkq in order`;
      if (f.castling === '-') return undefined;
      for (const right of f.castling) {
        const home = CASTLING_HOMES[right]!;
        if (f.board[home.kingAt[0]]![home.kingAt[1]] !== home.king) return `right ${right}: king not on its home square`;
        if (f.board[home.rookAt[0]]![home.rookAt[1]] !== home.rook) return `right ${right}: rook not on its home square`;
      }
      return undefined;
    },
  },
];

/**
 * Runs every wrapper FEN check in GDD order and returns the first failure,
 * or `undefined` when the FEN passes them all. Library exceptions are left to
 * the caller, which logs and maps them.
 *
 * @example
 * runFenChecks('4k3/8/8/8/8/8/8/4R1K1 w - - 0 1'); // { code: 'fen-side-not-to-move-in-check', ... }
 */
export function runFenChecks(fen: string): RulesError | undefined {
  const split = splitFen(fen);
  if (!split.ok) return split.error;
  const [placement, side, castling, ep, halfMove, fullMove] = split.fields as [string, string, string, string, string, string];
  const parsed = parsePlacement(placement);
  if (!parsed.ok) return parsed.error;
  const fields: FenFields = { placement, side, castling, ep, halfMove, fullMove, board: parsed.board };
  for (const check of FEN_CHECKS) {
    const detail = check.run(fields);
    if (detail !== undefined) return { code: check.code, detail };
  }
  return undefined;
}
