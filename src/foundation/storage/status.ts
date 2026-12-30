// The store's status and its announcement (local-storage States and Transitions).
import type { StorageDeps, StorageStatus } from './types';

/** Holds the status and emits `storage-status` once per change. */
export interface StatusTracker {
  /** The status now. */
  current(): StorageStatus;
  /** Opening ended; a store that did not open stays `unavailable`. */
  openEnded(opened: boolean): void;
  /** The last write of `id` ended; any failed one keeps the store `degraded`. */
  writeEnded(id: string, ok: boolean): void;
}

/** Creates a tracker in `opening`, which is not announced. */
export function createStatusTracker(bus: StorageDeps['bus']): StatusTracker {
  const failedIds = new Set<string>();
  let phase: 'opening' | 'open' | 'unavailable' = 'opening';
  let announced: StorageStatus = 'opening';

  const current = (): StorageStatus => {
    if (phase !== 'open') return phase;
    return failedIds.size > 0 ? 'degraded' : 'ready';
  };

  const announce = (): void => {
    const status = current();
    if (status === announced) return;
    announced = status;
    bus.emit('storage-status', { status });
  };

  return {
    current,
    openEnded(opened) {
      phase = opened ? 'open' : 'unavailable';
      announce();
    },
    writeEnded(id, ok) {
      if (ok) failedIds.delete(id);
      else failedIds.add(id);
      announce();
    },
  };
}
