// The one definition of every bus event and its payload (ADR-0001 §4).
// Keys are flat kebab-case; every payload is deeply read-only. Keys whose
// payloads need a type owned by a later epic are added by the first story
// that emits them, here in this interface.
import type { Square } from './square';
import type { StorageStatus } from './storage-status';

/**
 * Maps each event name to its payload. `EventBus.emit` and `EventBus.on` are
 * typed from it, so an unknown key or a wrong payload is a compile error.
 *
 * @example
 * // adding an event (in this file only):
 * //   'hint-shown': { readonly lessonId: string };
 * bus.emit('square-tapped', { square: 'e4' });
 */
export interface EventMap {
  /** The player tapped a board square. */
  readonly 'square-tapped': { readonly square: Square };
  /** A lesson's practice phase finished. */
  readonly 'practice-complete': { readonly lessonId: string };
  /** The player asked to retry the session. */
  readonly 'retry-requested': { readonly sessionId: string };
  /** The player dismissed the session's overlay. */
  readonly dismissed: { readonly sessionId: string };
  /** The session was cancelled. */
  readonly cancelled: { readonly sessionId: string };
  /** The player opened the lesson linked from a game. */
  readonly 'lesson-link-opened': { readonly gameId: string };
  /** The player opened a game's replay. */
  readonly 'replay-opened': { readonly gameId: string };
  /** The local store changed state; `status` is the new one. */
  readonly 'storage-status': { readonly status: StorageStatus };
}
