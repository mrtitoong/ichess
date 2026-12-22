// Public API of the rules module (foundation layer). The only importer of
// chess.js (ADR-0001 §2, ADR-0004). Systems exchange FEN and UCI only.
export { createRules, START_FEN } from './rules';
export type {
  AppliedMove,
  ClaimEvent,
  ClaimReason,
  CreateOptions,
  DrawMode,
  EngineExport,
  ExternalEvent,
  Game,
  GameResult,
  GameState,
  GameStatus,
  PgnHeaders,
  PieceOnSquare,
  PieceType,
  R,
  RejectCode,
  ResultReason,
  Rules,
  RulesDeps,
  RulesError,
  Side,
} from './types';
