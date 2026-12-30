// The dependencies of createStorage for unit tests: a real bus, a clock and a
// timer the test moves by hand.
import { vi } from 'vitest';
import { createEventBus } from '../../../src/foundation/events';
import type { StorageStatus } from '../../../src/foundation/shared-types';
import type { StorageBackend, StorageDeps } from '../../../src/foundation/storage';
import { makeTuning } from '../../fixtures/tuning';

/** Creates fresh dependencies around `backend`; each store gets its own. */
export function makeDeps(backend: StorageBackend, now: () => number = () => 1_000) {
  const log = vi.fn();
  const bus = createEventBus({ log });
  /** Every status announced on the bus, in order. */
  const announced: StorageStatus[] = [];
  bus.on('storage-status', ({ status }) => announced.push(status));
  /** The timers started and not cancelled. */
  const timers = new Set<{ readonly fn: () => void; readonly ms: number }>();
  const deps: StorageDeps = {
    backend,
    bus,
    log,
    now,
    tuning: makeTuning().storage,
    startTimer(fn, ms) {
      const timer = { fn, ms };
      timers.add(timer);
      return () => timers.delete(timer);
    },
  };
  return { deps, log, announced, timers };
}
