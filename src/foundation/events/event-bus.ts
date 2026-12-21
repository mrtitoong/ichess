// The app's one synchronous event bus (ADR-0001 §4). No module-level state:
// every bus lives in the closure createEventBus returns, and `app` creates
// the only instance and injects it.
import type { EventMap } from '../shared-types';

/**
 * Typed synchronous publish/subscribe over `EventMap`.
 *
 * Not thread-safe; the bus is used from the main thread only.
 *
 * @example
 * const off = bus.on('square-tapped', onSquareTapped);
 * bus.emit('square-tapped', { square: 'e4' }); // onSquareTapped ran before this returns
 * off();
 */
export interface EventBus {
  /**
   * Delivers `payload` to every listener of `type`, in registration order,
   * and returns after all of them ran. Never throws.
   */
  emit<K extends keyof EventMap>(type: K, payload: EventMap[K]): void;
  /**
   * Registers `fn` for `type` and returns its unsubscribe. Registering the
   * same function twice for one type registers it once.
   */
  on<K extends keyof EventMap>(type: K, fn: (payload: EventMap[K]) => void): () => void;
}

/** What `createEventBus` needs from the app. */
export interface EventBusDeps {
  /** Receives listener errors and dropped emits. A throw from it is swallowed. */
  readonly log: (msg: string, err: unknown) => void;
  /** Deepest nested emit still delivered. Default `DEFAULT_MAX_DEPTH`. */
  readonly maxDepth?: number;
}

/** Default nesting limit: an emit at this depth delivers, one deeper is dropped. */
export const DEFAULT_MAX_DEPTH = 16;

type Listener = (payload: unknown) => unknown;

/** One registration; `active` turns false on unsubscribe so a running emit skips it. */
interface Registration {
  readonly fn: Listener;
  active: boolean;
}

/**
 * Creates an event bus.
 *
 * - Delivery is synchronous, in registration order, over a snapshot taken when
 *   `emit` starts: a listener added during the emit is not called by it; one
 *   removed during the emit is skipped if it has not run yet.
 * - A nested emit is delivered at once (depth-first). An emit deeper than
 *   `maxDepth` is passed to `log` and dropped.
 * - Each listener runs in its own try/catch; a throw, or the rejection of a
 *   thenable it returns, is passed to `log` with the event name.
 *
 * @example
 * // in app/main.ts, the composition root:
 * const bus = createEventBus({ log: (msg, err) => console.error(msg, err) });
 * board.init({ bus });
 */
export function createEventBus(deps: EventBusDeps): EventBus {
  const maxDepth = deps.maxDepth ?? DEFAULT_MAX_DEPTH;
  const listeners = new Map<keyof EventMap, Map<Listener, Registration>>();
  let depth = 0;

  const log = (msg: string, err: unknown): void => {
    try {
      deps.log(msg, err);
    } catch {
      // emit never throws, not even when the logger does.
    }
  };

  return {
    emit(type, payload) {
      if (depth + 1 > maxDepth) {
        log(`event-bus: emit of "${type}" dropped, depth ${depth + 1} exceeds maxDepth ${maxDepth}`, undefined);
        return;
      }
      const registrations = listeners.get(type);
      if (registrations === undefined) return;
      const snapshot = [...registrations.values()];
      depth++;
      try {
        for (const registration of snapshot) {
          if (!registration.active) continue;
          try {
            const result = registration.fn(payload);
            if (typeof (result as PromiseLike<unknown> | undefined)?.then === 'function') {
              (result as PromiseLike<unknown>).then(undefined, (err: unknown) =>
                log(`event-bus: listener for "${type}" rejected`, err),
              );
            }
          } catch (err) {
            log(`event-bus: listener for "${type}" threw`, err);
          }
        }
      } finally {
        depth--;
      }
    },

    on(type, fn) {
      let registrations = listeners.get(type);
      if (registrations === undefined) {
        registrations = new Map();
        listeners.set(type, registrations);
      }
      const key = fn as Listener;
      let registration = registrations.get(key);
      if (registration === undefined) {
        registration = { fn: key, active: true };
        registrations.set(key, registration);
      }
      const own = registration;
      const owner = registrations;
      return () => {
        own.active = false;
        if (owner.get(key) === own) owner.delete(key);
      };
    },
  };
}
