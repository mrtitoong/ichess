// Opening the store (ADR-0005 §3-4; local-storage Core Rules 7 and 9).
import { PERSISTENCE_KEY } from './constants';
import type { Storage, StorageDeps } from './types';

/** What `askPersistence` needs from the store. */
export interface PersistenceRecord {
  readonly loadAll: Storage['loadAll'];
  /** Writes `meta/persistence` without counting a failure towards `degraded`. */
  readonly save: (data: unknown) => Promise<void>;
}

/** Becomes the primary tab, then opens the database: only the primary tab may. */
async function connect({ backend, tuning }: StorageDeps): Promise<void> {
  await backend.acquirePrimaryLock(tuning.lock_wait_ms);
  await backend.open();
}

/**
 * Whether the backend opened within `open_timeout_ms`. Never rejects; an open
 * that ends after the timeout is not cancelled, but its result is ignored.
 */
export async function openBackend(deps: StorageDeps): Promise<boolean> {
  const limit = deps.tuning.open_timeout_ms;
  let cancelTimer = (): void => {};
  const timeout = new Promise<never>((_resolve, reject) => {
    cancelTimer = deps.startTimer(() => reject(new Error(`no answer in ${limit} ms`)), limit);
  });
  try {
    await Promise.race([connect(deps), timeout]);
    return true;
  } catch (err) {
    deps.log('storage: open failed, nothing is saved until reload', err);
    return false;
  } finally {
    cancelTimer();
  }
}

/**
 * Asks once per device for persistent storage and records the answer in
 * `meta`. Never rejects. The browser may show a prompt that nobody answers, so
 * nothing may wait for this. A record that cannot be written is only logged,
 * so the next launch asks again (local-storage Core Rule 4, exception).
 */
export async function askPersistence(deps: StorageDeps, record: PersistenceRecord): Promise<void> {
  try {
    const { records, state } = await record.loadAll('meta');
    // A newer `meta` hides its records and must not be written over.
    if (state === 'newer-version' || records.has(PERSISTENCE_KEY)) return;
    const persisted = await deps.backend.requestPersist();
    await record.save({ persistAsked: true, persisted });
  } catch (err) {
    deps.log('storage: asking for persistent storage failed', err);
  }
}
